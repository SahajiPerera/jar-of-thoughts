import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../hooks/useAuth'
import { DataContext } from './data-context'
import { deleteAudio } from '../utils/audioStore'

const DOCUMENT_LIMIT_BYTES = 900_000
const BATCH_SIZE = 400
const LEGACY_MIGRATION_KEY = 'jot_legacy_migration_owner'
const accountInitializations = new Map()

const DEFAULT_JARS = [
  { id: 'love', name: 'Love', emoji: '❤️', color: '#f4b8cb' },
  { id: 'life', name: 'Life', emoji: '🌿', color: '#a8d5a2' },
  { id: 'sadness', name: 'Sadness', emoji: '🌧', color: '#9ec5e8' },
  { id: 'neutral', name: 'Neutral Thoughts', emoji: '☁️', color: '#c8c8c8' },
  { id: 'dreams', name: 'Dreams', emoji: '✨', color: '#c5b8f0' },
  { id: 'gratitude', name: 'Gratitude', emoji: '🌻', color: '#f5cc7a' },
  { id: 'unsent', name: 'Unsent Words', emoji: '🔥', color: '#f0a890' },
]

function normalizePositions(jars) {
  const usedPositions = new Set()
  const normalized = jars.map(jar => ({ ...jar }))
  const missing = []

  normalized.forEach(jar => {
    if (Number.isInteger(jar.shelfPosition) && jar.shelfPosition >= 0 && !usedPositions.has(jar.shelfPosition)) {
      usedPositions.add(jar.shelfPosition)
    } else {
      missing.push(jar)
    }
  })

  let position = 0
  missing.forEach(jar => {
    while (usedPositions.has(position)) position += 1
    jar.shelfPosition = position
    usedPositions.add(position)
  })

  return normalized
}

function readLocal(key, fallback) {
  const stored = localStorage.getItem(key)
  if (stored === null) return fallback
  const value = JSON.parse(stored)
  if (!Array.isArray(value)) throw new Error(`Local ${key} data is not a list`)
  return value
}

function documentSize(data) {
  return new TextEncoder().encode(JSON.stringify(data)).length
}

function fitDocument(data) {
  if (documentSize(data) <= DOCUMENT_LIMIT_BYTES) return data
  if (!Array.isArray(data.images) || data.images.length === 0) return data
  const withoutImages = { ...data, images: [] }
  return documentSize(withoutImages) <= DOCUMENT_LIMIT_BYTES ? withoutImages : data
}

function validateList(items, name) {
  if (!Array.isArray(items)) throw new Error(`Backup ${name} must be a list`)
  items.forEach(item => {
    if (!item || typeof item.id !== 'string' || !item.id || item.id.includes('/')) {
      throw new Error(`Backup contains an invalid ${name} record`)
    }
  })
  return items
}

function reportError(message, error) {
  console.error(message, error)
  window.alert(`${message}${error?.message ? ` ${error.message}` : ''}`)
}

async function removeUnreferencedAudio(audioIds, remainingThoughts) {
  const referencedIds = new Set(remainingThoughts.map(thought => thought.audioId).filter(Boolean))
  const unusedIds = [...new Set(audioIds.filter(Boolean))].filter(id => !referencedIds.has(id))
  await Promise.all(unusedIds.map(deleteAudio))
}

async function commitOperations(operations) {
  for (let index = 0; index < operations.length; index += BATCH_SIZE) {
    const batch = writeBatch(db)
    operations.slice(index, index + BATCH_SIZE).forEach(operation => operation(batch))
    await batch.commit()
  }
}

async function initializeAccount(uid) {
  const metadataRef = doc(db, 'users', uid, 'meta', 'account')
  const metadata = await getDoc(metadataRef)
  const migrationOwner = localStorage.getItem(LEGACY_MIGRATION_KEY)
  if (metadata.exists() && metadata.data().initialized) {
    if (!migrationOwner) localStorage.setItem(LEGACY_MIGRATION_KEY, uid)
    return
  }

  const hasLocalData = ['jot_jars', 'jot_thoughts', 'jot_archive']
    .some(key => localStorage.getItem(key) !== null)
  let migrateLocal = migrationOwner === uid

  if (!migrationOwner) {
    migrateLocal = hasLocalData && window.confirm(
      'Upload this device’s existing jars and thoughts to this account? This device’s legacy data can only be assigned to one account. Voice recordings stay on this device.',
    )
    localStorage.setItem(LEGACY_MIGRATION_KEY, migrateLocal ? uid : `skipped:${uid}`)
  }

  const jars = migrateLocal
    ? normalizePositions(readLocal('jot_jars', DEFAULT_JARS))
    : DEFAULT_JARS
  const thoughts = migrateLocal ? readLocal('jot_thoughts', []) : []
  const archive = migrateLocal ? readLocal('jot_archive', []) : []
  const operations = []

  for (const [name, items] of [['jars', jars], ['thoughts', thoughts], ['archive', archive]]) {
    items.forEach((item, index) => {
      const data = name === 'jars' && !Number.isInteger(item.shelfPosition)
        ? { ...item, shelfPosition: index }
        : fitDocument(item)
      if (documentSize(data) > DOCUMENT_LIMIT_BYTES) {
        throw new Error(`A ${name.slice(0, -1)} is too large to upload. Remove some text or images and try again.`)
      }
      operations.push(batch => batch.set(doc(db, 'users', uid, name, item.id), data))
    })
  }

  operations.push(batch => batch.set(metadataRef, {
    initialized: true,
    initializedAt: new Date().toISOString(),
  }))
  await commitOperations(operations)
}

function initializeAccountOnce(uid) {
  let initialization = accountInitializations.get(uid)
  if (!initialization) {
    initialization = initializeAccount(uid)
    accountInitializations.set(uid, initialization)
    const removeInitialization = () => {
      if (accountInitializations.get(uid) === initialization) accountInitializations.delete(uid)
    }
    initialization.then(removeInitialization, removeInitialization)
  }
  return initialization
}

function UserDataProvider({ uid, children }) {
  const [jars, setJars] = useState([])
  const [thoughts, setThoughts] = useState([])
  const [archive, setArchive] = useState([])
  const [loaded, setLoaded] = useState({ jars: false, thoughts: false, archive: false })
  const [initialized, setInitialized] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!uid) return undefined

    let active = true
    const unsubscribe = [
      ['jars', setJars],
      ['thoughts', setThoughts],
      ['archive', setArchive],
    ].map(([name, setItems]) => onSnapshot(
      collection(db, 'users', uid, name),
      snapshot => {
        if (!active) return
        let items = snapshot.docs.map(item => ({ ...item.data(), id: item.id }))
        if (name === 'jars') {
          items = normalizePositions(items).sort((a, b) => a.shelfPosition - b.shelfPosition)
        }
        setItems(items)
        setLoaded(previous => ({ ...previous, [name]: true }))
      },
      snapshotError => {
        if (!active) return
        console.error(`Could not load ${name}:`, snapshotError)
        setError(snapshotError)
        setLoaded(previous => ({ ...previous, [name]: true }))
      },
    ))

    initializeAccountOnce(uid).then(
      () => {
        if (active) setInitialized(true)
      },
      initializationError => {
        if (!active) return
        console.error('Could not initialize the account data:', initializationError)
        setError(initializationError)
      },
    )

    return () => {
      active = false
      unsubscribe.forEach(stop => stop())
    }
  }, [uid])

  function runWrite(promise, message, { onFailure, onSuccess } = {}) {
    promise.then(
      async () => {
        if (!onSuccess) return
        try {
          await onSuccess()
        } catch (cleanupError) {
          reportError('Your cloud data was saved, but local voice-note cleanup failed.', cleanupError)
        }
      },
      async writeError => {
        let cleanupFailed = false
        if (onFailure) {
          try {
            await onFailure()
          } catch (cleanupError) {
            console.error('Could not clean up a staged voice note:', cleanupError)
            cleanupFailed = true
          }
        }
        reportError(
          cleanupFailed ? `${message} The staged voice note could not be removed from this device.` : message,
          writeError,
        )
      },
    )
  }

  function addJar(jar) {
    const occupiedPositions = new Set(jars.map(item => item.shelfPosition))
    let shelfPosition = 0
    while (occupiedPositions.has(shelfPosition)) shelfPosition += 1
    const item = { ...jar, id: crypto.randomUUID(), shelfPosition }
    if (documentSize(item) > DOCUMENT_LIMIT_BYTES) {
      reportError('This jar is too large to save.', null)
      return false
    }
    runWrite(setDoc(doc(db, 'users', uid, 'jars', item.id), item), 'Could not save the jar.')
    return item
  }

  function deleteJar(id) {
    const deletedThoughts = thoughts.filter(thought => thought.jarId === id)
    const operations = [
      ...deletedThoughts.map(thought => batch => batch.delete(doc(db, 'users', uid, 'thoughts', thought.id))),
      batch => batch.delete(doc(db, 'users', uid, 'jars', id)),
    ]
    runWrite(
      commitOperations(operations),
      'Could not delete the jar.',
      { onSuccess: async () => {
        await removeUnreferencedAudio(
          deletedThoughts.map(thought => thought.audioId),
          [...thoughts.filter(thought => thought.jarId !== id), ...archive],
        )
      } },
    )
  }

  function updateJar(id, changes) {
    const previous = jars.find(jar => jar.id === id)
    if (!previous) return false
    const updated = { ...previous, ...changes }
    if (documentSize(updated) > DOCUMENT_LIMIT_BYTES) {
      reportError('This jar is too large to save.', null)
      return false
    }
    runWrite(updateDoc(doc(db, 'users', uid, 'jars', id), changes), 'Could not update the jar.')
    return true
  }

  function reorderJars(id, targetPosition) {
    if (!Number.isInteger(targetPosition) || targetPosition < 0) return false
    const moved = jars.find(jar => jar.id === id)
    if (!moved || moved.shelfPosition === targetPosition) return false
    const displaced = jars.find(jar => jar.shelfPosition === targetPosition)
    const operations = [
      batch => batch.update(doc(db, 'users', uid, 'jars', id), { shelfPosition: targetPosition }),
    ]
    if (displaced) {
      operations.push(batch => batch.update(
        doc(db, 'users', uid, 'jars', displaced.id),
        { shelfPosition: moved.shelfPosition },
      ))
    }
    runWrite(commitOperations(operations), 'Could not reorder the jars.')
    return true
  }

  function addThought({
    text,
    jarId,
    isLocked = false,
    unlockAt = null,
    images = [],
    audioId = null,
    audioDuration = null,
  }) {
    const thought = {
      id: crypto.randomUUID(),
      text,
      jarId,
      createdAt: new Date().toISOString(),
      isLocked,
      unlockAt,
      images,
      audioId,
      audioDuration,
    }
    const data = fitDocument(thought)
    if (documentSize(data) > DOCUMENT_LIMIT_BYTES) {
      reportError('This thought is too large to save. Remove some text or pictures and try again.', null)
      return false
    }
    runWrite(
      setDoc(doc(db, 'users', uid, 'thoughts', thought.id), data),
      'Could not save the thought.',
      { onFailure: async () => {
        if (audioId) await deleteAudio(audioId)
      } },
    )
    return thought
  }

  function deleteThought(id) {
    const deleted = thoughts.find(thought => thought.id === id)
    if (!deleted) return false
    runWrite(
      deleteDoc(doc(db, 'users', uid, 'thoughts', id)),
      'Could not delete the thought.',
      { onSuccess: async () => {
        await removeUnreferencedAudio(
          [deleted.audioId],
          [...thoughts.filter(thought => thought.id !== id), ...archive],
        )
      } },
    )
    return true
  }

  function archiveThought(id) {
    const thought = thoughts.find(item => item.id === id)
    if (!thought) return false
    const operations = [
      batch => batch.set(doc(db, 'users', uid, 'archive', id), thought),
      batch => batch.delete(doc(db, 'users', uid, 'thoughts', id)),
    ]
    runWrite(commitOperations(operations), 'Could not archive the thought.')
    return true
  }

  function moveThought(id, newJarId) {
    const thought = thoughts.find(item => item.id === id)
    if (!thought || !jars.some(jar => jar.id === newJarId)) return false
    runWrite(
      updateDoc(doc(db, 'users', uid, 'thoughts', id), { jarId: newJarId }),
      'Could not move the thought.',
    )
    return true
  }

  function updateThought(id, changes) {
    const previous = thoughts.find(thought => thought.id === id)
    if (!previous) return false
    const updated = fitDocument({ ...previous, ...changes })
    if (documentSize(updated) > DOCUMENT_LIMIT_BYTES) {
      reportError('This thought is too large to save. Remove some text or pictures and try again.', null)
      return false
    }
    runWrite(
      updateDoc(doc(db, 'users', uid, 'thoughts', id), updated),
      'Could not update the thought.',
      { onFailure: async () => {
        if (changes.audioId && changes.audioId !== previous.audioId) await deleteAudio(changes.audioId)
      }, onSuccess: async () => {
        if (previous.audioId && changes.audioId !== undefined && changes.audioId !== previous.audioId) {
          await removeUnreferencedAudio(
            [previous.audioId],
            [
              ...thoughts.map(thought => thought.id === id ? updated : thought),
              ...archive,
            ],
          )
        }
      } },
    )
    return true
  }

  function unlockDueThoughts() {
    const due = thoughts.filter(thought => (
      thought.isLocked && thought.unlockAt && new Date(thought.unlockAt) <= new Date()
    ))
    if (due.length) {
      const operations = due.map(thought => batch => batch.update(
        doc(db, 'users', uid, 'thoughts', thought.id),
        { isLocked: false },
      ))
      runWrite(commitOperations(operations), 'Could not unlock the time capsules.')
    }
    return due.map(thought => ({ ...thought, isLocked: false }))
  }

  function restoreFromArchive(id) {
    const thought = archive.find(item => item.id === id)
    if (!thought) return false
    const operations = [
      batch => batch.set(doc(db, 'users', uid, 'thoughts', id), thought),
      batch => batch.delete(doc(db, 'users', uid, 'archive', id)),
    ]
    runWrite(commitOperations(operations), 'Could not restore the thought.')
    return true
  }

  function deleteFromArchive(id) {
    const deleted = archive.find(thought => thought.id === id)
    if (!deleted) return false
    runWrite(
      deleteDoc(doc(db, 'users', uid, 'archive', id)),
      'Could not delete the archived thought.',
      { onSuccess: async () => {
        await removeUnreferencedAudio(
          [deleted.audioId],
          [...thoughts, ...archive.filter(thought => thought.id !== id)],
        )
      } },
    )
    return true
  }

  async function importAll(data) {
    const importedJars = normalizePositions(validateList(data?.jars, 'jars'))
    const importedThoughts = validateList(data?.thoughts, 'thoughts')
    const importedArchive = validateList(data?.archive, 'archive')
    const existing = [...jars, ...thoughts, ...archive]
    const imported = [...importedThoughts, ...importedArchive]
    const operations = []
    for (const [name, current, next] of [
      ['jars', jars, importedJars],
      ['thoughts', thoughts, importedThoughts],
      ['archive', archive, importedArchive],
    ]) {
      const importedIds = new Set()
      next.forEach(item => {
        if (importedIds.has(item.id)) throw new Error(`Duplicate ${name} record ID: ${item.id}`)
        importedIds.add(item.id)
      })
      next.forEach(item => {
        const data = fitDocument(item)
        if (documentSize(data) > DOCUMENT_LIMIT_BYTES) {
          throw new Error(`A backup ${name.slice(0, -1)} is too large to restore.`)
        }
        operations.push(batch => batch.set(doc(db, 'users', uid, name, item.id), data))
      })
      current
        .filter(item => !importedIds.has(item.id))
        .forEach(item => operations.push(batch => batch.delete(doc(db, 'users', uid, name, item.id))))
    }

    await commitOperations(operations)
    const referencedAudio = new Set(imported.map(item => item.audioId).filter(Boolean))
    const removedAudio = existing
      .filter(item => item.audioId && !referencedAudio.has(item.audioId))
      .map(item => item.audioId)
    try {
      await Promise.all([...new Set(removedAudio)].map(deleteAudio))
    } catch (cleanupError) {
      reportError('The backup was restored, but local voice-note cleanup failed.', cleanupError)
    }
  }

  const ready = Boolean(uid && initialized && loaded.jars && loaded.thoughts && loaded.archive && !error)
  const value = {
    jars,
    thoughts,
    archive,
    ready,
    error,
    addJar,
    deleteJar,
    updateJar,
    reorderJars,
    addThought,
    deleteThought,
    archiveThought,
    moveThought,
    updateThought,
    unlockDueThoughts,
    restoreFromArchive,
    deleteFromArchive,
    importAll,
  }

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function DataProvider({ children }) {
  const { user } = useAuth()
  const uid = user?.uid
  return <UserDataProvider key={uid || 'signed-out'} uid={uid}>{children}</UserDataProvider>
}
