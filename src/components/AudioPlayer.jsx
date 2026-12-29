import { useEffect, useState } from 'react'
import { getAudio } from '../utils/audioStore'

export default function AudioPlayer({ audioId }) {
  const [audioState, setAudioState] = useState(null)

  useEffect(() => {
    let objectUrl
    let cancelled = false

    getAudio(audioId).then(blob => {
      if (cancelled) return
      if (!blob) {
        setAudioState({ id: audioId, missing: true })
        return
      }
      objectUrl = URL.createObjectURL(blob)
      setAudioState({ id: audioId, url: objectUrl })
    }).catch(error => {
      if (cancelled) return
      console.error('Could not load voice note:', error)
      setAudioState({ id: audioId, error: true })
    })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [audioId])

  if (audioState?.id !== audioId) return null
  if (audioState.missing) {
    return <div style={{ fontSize: '12px', opacity: 0.6 }}>Voice note not found on this device.</div>
  }
  if (audioState.error) {
    return <div style={{ fontSize: '12px', opacity: 0.6 }}>Could not load this voice note.</div>
  }
  if (!audioState.url) return null

  return <audio src={audioState.url} controls style={{ width: '100%', height: '36px' }} />
}
