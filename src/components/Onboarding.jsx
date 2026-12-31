import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../hooks/useAuth'

const KEY = 'jot_onboarded'

// Full guide: opened from your "How it works" button
const FULL = [
  { icon: '🍯', title: 'Welcome to Jar of Thoughts', items: [
    'Write thoughts on paper chits and drop them into glass jars.',
    'Every thought is stamped with the date and time automatically.',
    'Reopen any jar later and read your past self.',
  ]},
  { icon: '🔐', title: 'Your account & sync', items: [
    'Sign up or sign in with email and password.',
    'Forgot your password? Request a reset email from the sign-in page.',
    'Jars, thoughts and archive sync in real time across your devices.',
    'Works offline: changes are saved and sync when you reconnect.',
    'Sign out from Home, the page header, or Stats (which shows your email).',
    'Theme and dark mode are saved per device, not synced.',
    'First account on a device may be offered a one-time import of older local data.',
  ]},
  { icon: '🏺', title: 'Your shelf of jars', items: [
    'You start with 7 jars: Love, Life, Sadness, Neutral Thoughts, Dreams, Gratitude, Unsent Words.',
    'Tap a jar to open or close it. Double-tap to write straight into it.',
    'Hold a jar (touch) or right-click (desktop) for its options.',
    'Jars show colour, open/closed state, a thought count and a handwritten label (long names are shortened).',
    'The shelf has 4 jars per row and scrolls when you have more.',
    'Home shows your jar total, thought total and locked time capsules.',
  ]},
  { icon: '➕', title: 'Create & customise jars', items: [
    'Add a jar with a name, emoji and colour from the built-in choices.',
    'Turn on to-do mode for task-style jars.',
    'Edit a jar’s name, emoji, colour or to-do mode any time.',
    'Delete a jar after confirming. Its thoughts are deleted permanently too.',
  ]},
  { icon: '↕️', title: 'Arrange & find jars', items: [
    'Drag a jar to reorder it. Dropping on another jar swaps them.',
    'Drag near the top or bottom edge to auto-scroll between rows.',
    'The layout syncs with your account.',
    'Search jars by name. Non-matching jars dim instead of disappearing.',
  ]},
  { icon: '✍️', title: 'Writing a thought', items: [
    'Write text, add pictures, record audio, or use just a voice note.',
    'Up to 4 pictures per thought. They are resized and compressed, and you can remove them before saving.',
    'Voice notes up to 3 minutes, with a live timer and a playback preview.',
    'Voice notes stay on the device that recorded them. They don’t sync and aren’t in backups.',
    'Lock a thought as a time capsule. It stays sealed until its unlock date.',
  ]},
  { icon: '🛠️', title: 'Managing thoughts', items: [
    'Edit text and pictures, or replace/remove the voice note. An edit time is saved.',
    'Pin a thought to keep it at the top of its jar.',
    'Move a thought to another jar.',
    'In to-do jars, tick tasks off. Done tasks are dimmed and crossed out, and the jar shows a completion count.',
    'Inside an open jar, search its thoughts. Locked capsules are excluded.',
    'Lists show timestamps, voice-note markers and picture counts.',
  ]},
  { icon: '📜', title: 'Reading a chit', items: [
    'Open a thought as a paper chit with text, pictures, voice player, jar name, date and time.',
    'Pull a random unlocked thought from the jar view.',
    'The thought page has Move, Delete and Archive actions.',
    'A time capsule becomes readable once its date has passed.',
  ]},
  { icon: '🔥', title: 'Fire & archive', items: [
    'Drag a chit onto the 🔥 to delete it forever.',
    'Drag it onto the 📦 to archive it safely.',
    'Let go anywhere else and it snaps back.',
    'Delete a locked time capsule early by confirming first.',
  ]},
  { icon: '📦', title: 'The archive', items: [
    'Archived thoughts are grouped by their original jar (“Deleted jar” if it was removed).',
    'Cards show text, picture thumbnails, voice playback if available on this device, plus exact and relative dates.',
    'Restore a thought back to your jars, or delete it permanently.',
  ]},
  { icon: '🔎', title: 'Search', items: [
    'Search all thoughts. Type at least 2 characters.',
    'Results are grouped by jar with relative dates. Tap one to open it.',
    'Locked capsules are never searched.',
    'Use the clear button to reset. An empty-results message appears when nothing matches.',
  ]},
  { icon: '📊', title: 'Stats', items: [
    'Totals for thoughts, jars and locked capsules, plus your most-used jar.',
    'First and latest thought dates, active writing days, average words per thought, journey span.',
    'A donut chart of your thought mix and a 6-month activity chart.',
    'Browse monthly totals per jar, and per-jar counts with progress bars.',
  ]},
  { icon: '🎨', title: 'Themes & look', items: [
    'Five themes: Amber, Sage, Rose, Slate and Lavender.',
    'Each has light and dark. Use the theme picker plus the separate light/dark toggle.',
    'Choices are remembered on this device.',
    'Smooth animations on jars, chits, panels, shelf, fire and the archive lid.',
    'Layouts adapt from phone to desktop.',
  ]},
  { icon: '💾', title: 'Backup, install & navigation', items: [
    'Export jars, thoughts, archive and theme to a JSON backup (download in browser, share sheet in the Android app).',
    'Import a backup after confirming. It replaces your current jars, thoughts and archive. Voice notes aren’t included.',
    'Install as a PWA from an HTTPS address, or as an Android app.',
    'Tap outside any panel to close it. Many sheets also close by swiping down.',
    'Android Back closes the top-most panel first, then goes back, and exits the app from Home.',
    'Tap the app name in any page header to go Home.',
  ]},
]

// Quick intro: shown once, right after a user's first login
const SHORT = [
  { icon: '🍯', title: 'Welcome to Jar of Thoughts', items: [
    'Write thoughts on paper chits and drop them into glass jars.',
    'Tap a jar to open it. Double-tap to write straight into it.',
    'Hold a jar (or right-click) for options. Drag jars to reorder them.',
    'Every thought is stamped with the date and time automatically.',
  ]},
  { icon: '✍️', title: 'Write it your way', items: [
    'Add text, up to 4 pictures, or a voice note (up to 3 minutes).',
    'Lock a thought as a time capsule. It stays sealed until its unlock date.',
    'Pin, edit or move thoughts. To-do jars let you tick tasks off.',
  ]},
  { icon: '🔥', title: 'Fire & archive', items: [
    'Open a chit and drag it onto the 🔥 to delete it forever.',
    'Drag it onto the 📦 to archive it. You can restore it later.',
    'Let go anywhere else and it snaps back.',
  ]},
  { icon: '🔎', title: 'Find & reflect', items: [
    'Search all your thoughts, or just the jar you’re in.',
    'Stats show your writing activity, most-used jar and monthly totals.',
  ]},
  { icon: '☁️', title: 'Yours everywhere', items: [
    'Your jars sync across devices when you’re signed in, and work offline.',
    'Pick from 5 themes, each with light and dark.',
    'Back up to a JSON file any time. Voice notes stay on the device that recorded them.',
    'Want every detail? Tap “How it works” any time.',
  ]},
]

export function openOnboarding() { window.dispatchEvent(new Event('open-onboarding')) }

export default function Onboarding() {
  const c = useTheme()
  const { user } = useAuth()
  const uid = user?.uid
  const [slides, setSlides] = useState(null) // null = closed
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)

  // first login of this account on this device -> short intro
  useEffect(() => {
    if (!uid) { setSlides(null); return }
    try { if (!localStorage.getItem(`${KEY}_${uid}`)) { setI(0); setSlides(SHORT) } }
    catch { /* ignore */ }
  }, [uid])

  // "How it works" button -> full guide
  useEffect(() => {
    const h = () => { setI(0); setSlides(FULL) }
    window.addEventListener('open-onboarding', h)
    return () => window.removeEventListener('open-onboarding', h)
  }, [])

  const close = () => {
    try { if (uid) localStorage.setItem(`${KEY}_${uid}`, '1') } catch { /* ignore */ }
    setSlides(null)
  }
  const open = Boolean(slides && uid)
  const list = slides || SHORT
  const go = n => { setDir(n > i ? 1 : -1); setI(n) }
  const last = i === list.length - 1
  const s = list[i] || list[0]
  const SLIDES = list

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 500, background: c.bg, color: c.text, display: 'flex', flexDirection: 'column' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px' }}>
            <span style={{ fontSize: '12px', color: c.muted }}>{i + 1} / {SLIDES.length}</span>
            <button onClick={close} style={{ border: 0, background: 'none', color: c.muted, fontSize: '13px', cursor: 'pointer' }}>Skip</button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', justifyContent: 'center', padding: '0 20px' }}>
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={i}
                custom={dir}
                initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }}
                transition={{ duration: 0.2 }}
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.3}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60 && !last) go(i + 1)
                  else if (info.offset.x > 60 && i > 0) go(i - 1)
                }}
                style={{ width: '100%', maxWidth: '460px', margin: 'auto 0', padding: '12px 0' }}
              >
                <div style={{ fontSize: '52px', textAlign: 'center' }} aria-hidden="true">{s.icon}</div>
                <h2 style={{ fontFamily: 'Playfair Display,serif', fontSize: '24px', textAlign: 'center', margin: '10px 0 18px' }}>{s.title}</h2>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
                  {s.items.map(t => (
                    <li key={t} style={{ display: 'flex', gap: '10px', fontSize: '14px', lineHeight: 1.45, background: c.surface, border: `1px solid ${c.border}`, borderRadius: '12px', padding: '10px 12px' }}>
                      <span style={{ color: c.accent }}>•</span><span>{t}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>

          <div style={{ padding: '10px 18px calc(16px + env(safe-area-inset-bottom))' }}>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '14px' }}>
              {SLIDES.map((_, n) => (
                <button key={n} aria-label={`Go to step ${n + 1}`} onClick={() => go(n)}
                  style={{ width: n === i ? 18 : 7, height: 7, borderRadius: 4, border: 0, padding: 0, cursor: 'pointer', background: n === i ? c.accent : c.border, transition: 'width .2s' }} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', maxWidth: '460px', margin: '0 auto' }}>
              {i > 0 && (
                <button onClick={() => go(i - 1)} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: `1px solid ${c.border}`, background: 'transparent', color: c.text, cursor: 'pointer' }}>Back</button>
              )}
              <button onClick={() => (last ? close() : go(i + 1))} style={{ flex: 2, padding: '12px', borderRadius: '12px', border: 0, background: c.accent, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                {last ? 'Get started' : 'Next'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}