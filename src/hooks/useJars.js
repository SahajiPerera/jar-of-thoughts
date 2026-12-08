import { useEffect, useState } from 'react'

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
  const jarsNeedingPositions = []

  normalized.forEach(jar => {
    const position = jar.shelfPosition
    if (Number.isInteger(position) && position >= 0 && !usedPositions.has(position)) {
      usedPositions.add(position)
    } else {
      jarsNeedingPositions.push(jar)
    }
  })

  let nextPosition = 0
  jarsNeedingPositions.forEach(jar => {
    while (usedPositions.has(nextPosition)) nextPosition += 1
    jar.shelfPosition = nextPosition
    usedPositions.add(nextPosition)
  })

  return normalized
}

function loadJars() {
  const stored = localStorage.getItem('jot_jars')
  const jars = stored ? JSON.parse(stored) : DEFAULT_JARS
  const normalized = normalizePositions(jars)

  if (!stored || normalized.some((jar, index) => jar.shelfPosition !== jars[index]?.shelfPosition)) {
    localStorage.setItem('jot_jars', JSON.stringify(normalized))
  }

  return normalized
}

export function useJars() {
  const [jars, setJars] = useState(() => loadJars())

  useEffect(() => {
    localStorage.setItem('jot_jars', JSON.stringify(jars))
  }, [jars])

  function addJar(jar) {
    setJars(previous => {
      const occupiedPositions = new Set(previous.map(j => j.shelfPosition))
      let shelfPosition = 0
      while (occupiedPositions.has(shelfPosition)) shelfPosition += 1
      return [...previous, { ...jar, id: crypto.randomUUID(), shelfPosition }]
    })
  }

  function deleteJar(id) {
    setJars(previous => previous.filter(j => j.id !== id))
  }

  function updateJar(id, changes) {
    setJars(previous => previous.map(jar => (
      jar.id === id ? { ...jar, ...changes } : jar
    )))
  }

  function reorderJars(id, targetPosition) {
    if (!Number.isInteger(targetPosition) || targetPosition < 0) return

    setJars(previous => {
      const movedJar = previous.find(j => j.id === id)
      if (!movedJar || movedJar.shelfPosition === targetPosition) return previous

      const displacedJar = previous.find(j => j.shelfPosition === targetPosition)
      return previous.map(jar => {
        if (jar.id === id) return { ...jar, shelfPosition: targetPosition }
        if (displacedJar && jar.id === displacedJar.id) {
          return { ...jar, shelfPosition: movedJar.shelfPosition }
        }
        return jar
      })
    })
  }

  return { jars, addJar, deleteJar, reorderJars, updateJar }
}