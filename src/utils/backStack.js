import { useEffect, useRef } from 'react'

const overlays = []

export function registerBackClose(close) {
  const overlay = { close }
  overlays.push(overlay)

  return () => {
    const index = overlays.indexOf(overlay)
    if (index !== -1) overlays.splice(index, 1)
  }
}

export function closeTopOverlay() {
  const overlay = overlays.pop()
  if (!overlay) return false
  overlay.close()
  return true
}

export function useBackClose(isOpen, onClose) {
  const closeRef = useRef(onClose)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!isOpen) return undefined
    return registerBackClose(() => closeRef.current())
  }, [isOpen])
}
