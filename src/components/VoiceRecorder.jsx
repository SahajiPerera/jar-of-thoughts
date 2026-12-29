import { useEffect, useRef, useState } from 'react'
import { Mic, Square, Trash2 } from 'lucide-react'

const MAX_SECONDS = 180

export default function VoiceRecorder({ value, onChange, t }) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const timerRef = useRef(null)
  const streamRef = useRef(null)
  const startedAtRef = useRef(0)
  const startingRef = useRef(false)
  const stoppingRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => () => {
    if (preview?.url) URL.revokeObjectURL(preview.url)
  }, [preview])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearInterval(timerRef.current)
      const recorder = recorderRef.current
      if (recorder?.state === 'recording') {
        recorder.onstop = null
        recorder.stop()
      }
      streamRef.current?.getTracks().forEach(track => track.stop())
    }
  }, [])

  async function start() {
    if (startingRef.current || stoppingRef.current) return
    startingRef.current = true
    setError('')

    let stream
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error('This browser does not support voice recording.')
      }

      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!mountedRef.current) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      streamRef.current = stream
      const mimeType = typeof MediaRecorder.isTypeSupported === 'function'
        ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
          .find(type => MediaRecorder.isTypeSupported(type))
        : undefined
      const options = { audioBitsPerSecond: 24000 }
      if (mimeType) options.mimeType = mimeType

      const recorder = new MediaRecorder(stream, options)
      chunksRef.current = []
      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }
      recorder.onstop = () => {
        stoppingRef.current = false
        setRecording(false)
        stream.getTracks().forEach(track => track.stop())
        streamRef.current = null
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        if (blob.size > 0) {
          setPreview({ blob, url: URL.createObjectURL(blob) })
          onChange({ blob, duration })
        }
        else setError('No audio was recorded. Try recording again.')
      }

      recorderRef.current = recorder
      startedAtRef.current = Date.now()
      recorder.start()
      setRecording(true)
      setSeconds(0)
      timerRef.current = setInterval(() => {
        const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000)
        setSeconds(elapsed)
        if (elapsed >= MAX_SECONDS) stop()
      }, 500)
    } catch (recordingError) {
      stream?.getTracks().forEach(track => track.stop())
      streamRef.current = null
      if (mountedRef.current) {
        setError(recordingError.message || 'Microphone not available. Check the app microphone permission.')
      }
    } finally {
      startingRef.current = false
    }
  }

  function stop() {
    clearInterval(timerRef.current)
    if (recorderRef.current?.state === 'recording') {
      stoppingRef.current = true
      recorderRef.current.stop()
    } else {
      setRecording(false)
    }
  }

  const formatTime = totalSeconds => (
    `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`
  )
  const previewUrl = preview && preview.blob === value?.blob ? preview.url : undefined

  return (
    <div style={{ marginBottom: '14px' }}>
      {value ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <audio src={previewUrl} controls style={{ flex: 1, minWidth: 0, height: '36px' }} />
          <button
            type="button"
            aria-label="Remove voice note"
            onClick={() => {
              setPreview(null)
              onChange(null)
            }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#e05555', padding: '8px' }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={recording ? stop : start}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${recording ? '#e05555' : t.panelBorder}`, background: recording ? 'rgba(224,85,85,0.1)' : t.toggleBg, color: recording ? '#e05555' : t.panelMuted, cursor: 'pointer', fontSize: '13px' }}
        >
          {recording ? <Square size={14} fill="#e05555" /> : <Mic size={15} />}
          {recording ? `Recording ${formatTime(seconds)} · tap to stop` : 'Record voice note'}
        </button>
      )}
      {error && <div style={{ fontSize: '12px', color: '#e05555', marginTop: '6px' }}>{error}</div>}
    </div>
  )
}
