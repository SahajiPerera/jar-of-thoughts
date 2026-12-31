import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import JarSVG from '../components/JarSVG'

function messageForAuthError(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists for this email.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a little and try again.',
    'auth/network-request-failed': 'Could not connect. Check your internet connection and try again.',
    'auth/user-not-found': 'No account was found for this email.',
    'auth/operation-not-allowed': 'Email/password sign-in is not enabled for this Firebase project.',
    'auth/unauthorized-domain': 'This website is not listed as an authorized Firebase domain.',
  }
  return messages[error?.code] || 'Authentication failed. Please try again.'
}


// Animated hero: paper chits drift down into a softly floating jar
function JarHero({ c }) {
  const calm = useReducedMotion()
  const chits = [{ x: -30, d: 0, r: -14 }, { x: 4, d: 1.1, r: 8 }, { x: 34, d: 2.2, r: -6 }]
  return (
    <div style={{ position: 'relative', height: '130px', width: '120px', margin: '0 auto 6px' }} aria-hidden="true">
      {!calm && chits.map((ch, i) => (
        <motion.div
          key={i}
          initial={{ y: -10, opacity: 0, rotate: ch.r }}
          animate={{ y: [-10, 52], opacity: [0, 1, 1, 0], rotate: [ch.r, -ch.r] }}
          transition={{ duration: 3.4, delay: ch.d, repeat: Infinity, ease: 'easeIn', times: [0, 0.2, 0.8, 1] }}
          style={{ position: 'absolute', top: 0, left: `calc(50% + ${ch.x}px - 9px)`, width: 18, height: 22, borderRadius: 3,
            background: '#FEFCF4', border: '1px solid rgba(0,0,0,0.15)', boxShadow: '0 2px 4px rgba(0,0,0,.12)',
            backgroundImage: 'repeating-linear-gradient(transparent,transparent 4px,rgba(0,0,0,.12) 4px,rgba(0,0,0,.12) 5px)' }}
        />
      ))}
      <motion.div
        animate={calm ? {} : { y: [0, -5, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ position: 'absolute', bottom: 0, left: '50%', marginLeft: '-32px', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.18))' }}
      >
        <JarSVG color={c.accent} count={3} isOpen={false} width={64} height={94} />
      </motion.div>
    </div>
  )
}

// Static backdrop: soft themed gradient + faint jar/chit doodle pattern + paper grain
function AuthBackground({ c }) {
  const ink = encodeURIComponent(c.accent || '#B5804A')
  const doodles = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160' fill='none' stroke='${ink}' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>`
    + `<g transform='translate(18 20)'><rect x='4' y='8' width='22' height='26' rx='6'/><rect x='7' y='3' width='16' height='5' rx='2'/><path d='M9 20h12'/></g>`
    + `<g transform='translate(98 14) rotate(12)'><rect x='0' y='0' width='20' height='26' rx='2'/><path d='M4 8h12M4 13h12M4 18h8'/></g>`
    + `<g transform='translate(104 92)'><path d='M12 2l3 7 7 .8-5.4 4.8 1.7 7.4L12 18l-6.3 4 1.7-7.4L2 9.8 9 9z'/></g>`
    + `<g transform='translate(24 96)'><path d='M14 24S2 16 2 9a6 6 0 0 1 12-1 6 6 0 0 1 12 1c0 7-12 15-12 15z'/></g>`
    + `<g transform='translate(70 66)'><circle cx='6' cy='6' r='2'/></g></svg>`
  const grain = `<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0,
      background: `radial-gradient(circle at 15% 10%, color-mix(in srgb, ${c.accent} 20%, transparent), transparent 55%), radial-gradient(circle at 88% 92%, color-mix(in srgb, ${c.accent} 16%, transparent), transparent 52%)` }}>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.1, backgroundImage: `url("data:image/svg+xml,${doodles.replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`, backgroundSize: '160px 160px' }} />
      <div style={{ position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'multiply', backgroundImage: `url("data:image/svg+xml,${grain.replace(/</g, '%3C').replace(/>/g, '%3E')}")` }} />
    </div>
  )
}

export default function Login() {
  const { user, loading, error: authStateError, signUp, logIn, resetPassword } = useAuth()
  const c = useTheme()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  if (loading) {
    return <main className="auth-page" style={{ background: c.bg, color: c.text }}>Checking your account…</main>
  }
  if (user) return <Navigate to="/" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      if (mode === 'reset') {
        await resetPassword(email.trim())
        setNotice('Password reset email sent. Check your inbox.')
      } else if (mode === 'signup') {
        await signUp(email.trim(), password)
      } else {
        await logIn(email.trim(), password)
      }
    } catch (authError) {
      console.error('Authentication request failed:', authError)
      setError(messageForAuthError(authError))
    } finally {
      setBusy(false)
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
  }

  const buttonStyle = {
    width: '100%',
    border: 'none',
    borderRadius: '12px',
    padding: '12px 16px',
    background: c.accent,
    color: '#fff',
    fontSize: '14px',
    fontWeight: 600,
    cursor: busy ? 'wait' : 'pointer',
    opacity: busy ? 0.7 : 1,
  }

  return (
    <main className="auth-page" style={{ background: c.bg, color: c.text, position: 'relative', overflow: 'hidden' }}>
      <AuthBackground c={c} />
      <motion.section
        className="auth-card"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
        style={{ background: c.surface, border: `1px solid ${c.border}`, color: c.text, position: 'relative', zIndex: 1, boxShadow: '0 20px 50px rgba(0,0,0,0.12)' }}
      >
        <JarHero c={c} />
        <h1 style={{ fontFamily: 'Playfair Display,serif', fontSize: '26px', margin: 0, color: c.text }}>Jar of Thoughts</h1>
        <p style={{ color: c.muted, fontSize: '13px', margin: '8px 0 24px' }}>
          Sign in to keep your thoughts synced across devices.
        </p>

        {mode !== 'reset' && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
            {['login', 'signup'].map(option => (
              <button
                key={option}
                type="button"
                onClick={() => changeMode(option)}
                aria-pressed={mode === option}
                style={{
                  flex: 1,
                  border: `1px solid ${c.border}`,
                  borderRadius: '10px',
                  padding: '9px',
                  background: mode === option ? c.bg : 'transparent',
                  color: c.text,
                  cursor: 'pointer',
                }}
              >
                {option === 'login' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>
        )}

        <motion.form key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
          {authStateError && <p role="alert" style={{ color: '#d34f4f', fontSize: '12px', margin: 0 }}>Could not check your account. Refresh and try again.</p>}
          <label style={{ display: 'grid', gap: '6px', fontSize: '12px', color: c.muted }}>
            Email
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={event => setEmail(event.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${c.border}`, borderRadius: '10px', padding: '11px 12px', background: c.bg, color: c.text, fontSize: '14px' }}
            />
          </label>
          {mode !== 'reset' && (
            <label style={{ display: 'grid', gap: '6px', fontSize: '12px', color: c.muted }}>
              Password
              <input
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                minLength={6}
                required
                value={password}
                onChange={event => setPassword(event.target.value)}
                style={{ width: '100%', boxSizing: 'border-box', border: `1px solid ${c.border}`, borderRadius: '10px', padding: '11px 12px', background: c.bg, color: c.text, fontSize: '14px' }}
              />
            </label>
          )}
          {error && <p role="alert" style={{ color: '#d34f4f', fontSize: '12px', margin: 0 }}>{error}</p>}
          {notice && <p role="status" style={{ color: c.accent, fontSize: '12px', margin: 0 }}>{notice}</p>}
          <motion.button type="submit" disabled={busy} style={buttonStyle} whileHover={{ scale: busy ? 1 : 1.02 }} whileTap={{ scale: busy ? 1 : 0.97 }}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset email' : 'Sign in'}
          </motion.button>
        </motion.form>

        {mode === 'reset' ? (
          <button type="button" onClick={() => changeMode('login')} style={{ border: 0, background: 'none', color: c.accent, marginTop: '16px', cursor: 'pointer' }}>
            Back to sign in
          </button>
        ) : mode === 'login' ? (
          <button type="button" onClick={() => changeMode('reset')} style={{ border: 0, background: 'none', color: c.accent, marginTop: '16px', cursor: 'pointer' }}>
            Forgot password?
          </button>
        ) : null}
      </motion.section>
    </main>
  )
}