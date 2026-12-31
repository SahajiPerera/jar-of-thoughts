import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue } from 'framer-motion'
import AudioPlayer from './AudioPlayer'

// Chit viewer. Drag the chit onto the fire (delete) or the box (archive).
// Dragging is handled manually with pointer capture so nothing can cancel it midway.
export function ChitPaper({ thought, jar, onDrop, onClose, t }) {
  const [dragging, setDragging] = useState(false)
  const [hover, setHover] = useState(null) // 'delete' | 'archive' | null
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const fireRef = useRef(null)
  const archiveRef = useRef(null)
  const st = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0, moved: false })

  const hit = (el, px, py, pad = 40) => {
    const r = el?.getBoundingClientRect()
    return !!r && px >= r.left - pad && px <= r.right + pad && py >= r.top - pad && py <= r.bottom + pad
  }
  const targetAt = (px, py) => (hit(fireRef.current, px, py) ? 'delete' : hit(archiveRef.current, px, py) ? 'archive' : null)

  const cardRef = useRef(null)
  const begin = (cx, cy) => { st.current = { active: true, sx: cx, sy: cy, ox: x.get(), oy: y.get(), moved: false } }
  const track = (cx, cy) => {
    const s = st.current
    if (!s.active) return
    const dx = cx - s.sx, dy = cy - s.sy
    if (!s.moved && Math.hypot(dx, dy) < 4) return
    if (!s.moved) { s.moved = true; setDragging(true) }
    x.set(s.ox + dx); y.set(s.oy + dy)
    const tg = targetAt(cx, cy)
    setHover(h => (h === tg ? h : tg))
  }
  const finish = (cx, cy) => {
    const s = st.current
    if (!s.active) return
    s.active = false
    if (!s.moved) return
    const target = targetAt(cx, cy)
    setDragging(false); setHover(null)
    if (target) onDrop({ x: cx, y: cy, target })
    else { x.set(0); y.set(0) }
  }

  // Mouse / pen via pointer events (touch is handled natively below, which is more reliable in Android WebView)
  const down = e => {
    if (e.pointerType === 'touch' || (e.button != null && e.button !== 0)) return
    if (e.target.closest('[data-nodrag]')) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    begin(e.clientX, e.clientY)
  }
  const move = e => { if (e.pointerType !== 'touch') track(e.clientX, e.clientY) }
  const up = e => {
    if (e.pointerType === 'touch') return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    finish(e.clientX, e.clientY)
  }

  // Touch: non-passive native listeners so preventDefault stops the WebView from scrolling/cancelling
  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    let id = null
    const find = list => [...list].find(tc => tc.identifier === id)
    const ts = e => {
      if (id !== null || e.target.closest('[data-nodrag]')) return
      const tc = e.changedTouches[0]
      id = tc.identifier
      begin(tc.clientX, tc.clientY)
    }
    const tm = e => {
      const tc = find(e.changedTouches)
      if (!tc) return
      e.preventDefault()
      track(tc.clientX, tc.clientY)
    }
    const te = e => {
      const tc = find(e.changedTouches)
      if (!tc) return
      id = null
      finish(tc.clientX, tc.clientY)
    }
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchmove', tm, { passive: false })
    el.addEventListener('touchend', te)
    el.addEventListener('touchcancel', te)
    return () => {
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchmove', tm)
      el.removeEventListener('touchend', te)
      el.removeEventListener('touchcancel', te)
    }
  }, [])

  const zoneBase = {
    position: 'absolute', bottom: '40px', zIndex: 10, pointerEvents: 'none',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
    transition: 'opacity .2s, transform .2s',
    opacity: dragging ? 1 : 0, transform: dragging ? 'scale(1)' : 'scale(0.8)',
  }
  const circle = (color, active) => ({
    width: '96px', height: '96px', borderRadius: '50%',
    background: active ? color.replace('A', '0.95') : color.replace('A', '0.75'),
    border: '3px dashed rgba(255,255,255,0.85)',
    boxShadow: active ? `0 0 0 6px ${color.replace('A', '0.35')}, 0 10px 30px rgba(0,0,0,.45)` : '0 8px 24px rgba(0,0,0,.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '44px',
    transform: active ? 'scale(1.15)' : 'scale(1)', transition: 'transform .15s, box-shadow .15s, background .15s',
  })
  const label = { fontSize: '13px', color: '#fff', fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,.7)' }

  return (
    <motion.div style={{ position: 'fixed', inset: 0, touchAction: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
      <style>{'.chit-drag, .chit-drag * { touch-action: none !important; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }'}</style>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)', pointerEvents: dragging ? 'none' : 'auto' }}
      />

      <div ref={fireRef} style={{ ...zoneBase, left: '32px' }}>
        <div style={circle('rgba(255,90,0,A)', hover === 'delete')}>🔥</div>
        <span style={label}>Delete forever</span>
      </div>
      <div ref={archiveRef} style={{ ...zoneBase, right: '32px' }}>
        <div style={circle('rgba(70,100,190,A)', hover === 'archive')}>📦</div>
        <span style={label}>Archive</span>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.85 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        ref={cardRef}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="chit-drag"
        style={{ x, y, position: 'relative', zIndex: 20, width: 'min(280px, calc(100vw - 40px))', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', cursor: dragging ? 'grabbing' : 'grab' }}
      >
        <div style={{ opacity: dragging ? 0 : 1, textAlign: 'center', marginBottom: '10px', fontSize: '11px', color: 'rgba(255,255,255,0.75)' }}>
          drag to delete or archive
        </div>

        <div style={{
          background: t.chitBg,
          borderRadius: '10px', padding: '20px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.25)',
          border: `1px solid ${t.chitBorder}`,
          backgroundImage: `repeating-linear-gradient(transparent, transparent 27px, ${t.chitLines} 27px, ${t.chitLines} 28px)`,
          backgroundSize: '100% 28px',
          minHeight: '160px',
          maxHeight: 'calc(100dvh - 160px)',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          touchAction: 'none',
          
        }}>
          <div style={{ fontSize: '11px', color: '#B5804A', marginBottom: '12px', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            {jar?.emoji} {jar?.name}
          </div>
          {thought.text && (
            <p style={{ fontSize: '15px', lineHeight: '28px', color: t.panelText, fontFamily: 'Inter, sans-serif', whiteSpace: 'pre-wrap' }}>
              {thought.text}
            </p>
          )}
          {thought.images?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
              {thought.images.map((src, index) => (
                <img
                  key={index}
                  src={src}
                  alt=""
                  draggable={false}
                  style={{
                    width: thought.images.length === 1 ? '100%' : 'calc(50% - 4px)',
                    borderRadius: '8px',
                    objectFit: 'cover',
                    maxHeight: '180px',
                    pointerEvents: 'none',
                  }}
                />
              ))}
            </div>
          )}
          {thought.audioId && (
            <div data-nodrag onPointerDown={event => event.stopPropagation()} style={{ marginTop: '14px' }}>
              <AudioPlayer audioId={thought.audioId} />
            </div>
          )}
          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: `1px solid ${t.panelBorder}`, fontSize: '11px', color: t.panelMuted }}>
            {new Date(thought.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            {' · '}
            {new Date(thought.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}