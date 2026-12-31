import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'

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
    <main className="auth-page" style={{ background: c.bg, color: c.text }}>
      <section className="auth-card" style={{ background: c.surface, color: c.text, border: `1px solid ${c.border}` }}>
        <div style={{ fontSize: '32px', marginBottom: '8px' }} aria-hidden="true">🫙</div>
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

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '12px', textAlign: 'left' }}>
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
          <button type="submit" disabled={busy} style={buttonStyle}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset email' : 'Sign in'}
          </button>
        </form>

        {mode === 'reset' ? (
          <button type="button" onClick={() => changeMode('login')} style={{ border: 0, background: 'none', color: c.accent, marginTop: '16px', cursor: 'pointer' }}>
            Back to sign in
          </button>
        ) : mode === 'login' ? (
          <button type="button" onClick={() => changeMode('reset')} style={{ border: 0, background: 'none', color: c.accent, marginTop: '16px', cursor: 'pointer' }}>
            Forgot password?
          </button>
        ) : null}
      </section>
    </main>
  )
}
