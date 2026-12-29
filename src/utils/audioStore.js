const DATABASE = 'jot_audio'
const STORE = 'clips'

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open audio storage.'))
    request.onblocked = () => reject(new Error('Audio storage is blocked by another tab.'))
  })
}

export async function saveAudio(blob) {
  const id = crypto.randomUUID()
  const db = await openDatabase()

  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite')
      transaction.objectStore(STORE).put(blob, id)
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(transaction.error || new Error('Could not save the voice note.'))
      transaction.onabort = () => reject(transaction.error || new Error('Saving the voice note was cancelled.'))
    })
    return id
  } finally {
    db.close()
  }
}

export async function getAudio(id) {
  const db = await openDatabase()

  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(request.error || new Error('Could not load the voice note.'))
    })
  } finally {
    db.close()
  }
}

export async function deleteAudio(id) {
  const db = await openDatabase()

  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite')
      transaction.objectStore(STORE).delete(id)
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(transaction.error || new Error('Could not delete the voice note.'))
      transaction.onabort = () => reject(transaction.error || new Error('Deleting the voice note was cancelled.'))
    })
  } finally {
    db.close()
  }
}
