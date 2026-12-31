import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { App as CapacitorApp } from '@capacitor/app'
import { closeTopOverlay } from './utils/backStack'
import { AuthProvider } from './contexts/AuthProvider.jsx'
import { useAuth } from './hooks/useAuth'
import { DataProvider } from './contexts/DataProvider.jsx'
import { useData } from './hooks/useData'
import Footer from './components/Footer'
import Onboarding from './components/Onboarding'
import Home from './screens/Home'
import JarView from './screens/JarView'
import ChitView from './screens/ChitView'
import Write from './screens/Write'
import Stats from './screens/Stats'
import Search from './screens/Search'
import Archive from './screens/Archive'
import Login from './screens/Login'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const { ready, error } = useData()

  if (loading) return <main className="auth-page">Checking your account…</main>
  if (!user) return <Navigate to="/login" replace />
  if (error) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <h1>Could not sync your journal</h1>
          <p role="alert">{error.message || 'Check your connection and Firestore security rules.'}</p>
          <button type="button" onClick={() => window.location.reload()}>Try again</button>
        </section>
      </main>
    )
  }
  if (!ready) return <main className="auth-page">Loading your journal…</main>
  return children
}

function SignedInOnboarding() {
  const { user, loading } = useAuth()
  const { ready } = useData()
  const { pathname } = useLocation()

  if (!user || loading || !ready || pathname === '/login') return null
  return <Onboarding />
}

// Handles Android's hardware/gesture back action.
// Without this, the WebView has no idea your React Router routes
// exist, so pressing back from any screen other than Home just
// exits the app instead of going back one step.
function AndroidBackButton() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let listener
    let cancelled = false
    CapacitorApp.addListener('backButton', () => {
      if (closeTopOverlay()) return
      if (location.pathname === '/' || location.pathname === '/login') {
        CapacitorApp.exitApp()
      } else if (window.history.length > 1) {
        navigate(-1)
      } else {
        navigate('/')
      }
    }).then(handle => {
      if (cancelled) handle.remove()
      else listener = handle
    }).catch(error => {
      console.error('Could not register Android back button listener:', error)
    })

    return () => {
      cancelled = true
      listener?.remove()
    }
  }, [location, navigate])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DataProvider>
          <div style={{ backgroundColor: 'var(--bg)', minHeight: '100vh', color: 'var(--text)' }}>
            <AndroidBackButton />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
              <Route path="/jar/:jarId" element={<ProtectedRoute><JarView /></ProtectedRoute>} />
              <Route path="/chit/:thoughtId" element={<ProtectedRoute><ChitView /></ProtectedRoute>} />
              <Route path="/write" element={<ProtectedRoute><Write /></ProtectedRoute>} />
              <Route path="/stats" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
              <Route path="/search" element={<ProtectedRoute><Search /></ProtectedRoute>} />
              <Route path="/archive" element={<ProtectedRoute><Archive /></ProtectedRoute>} />
              <Route path="*" element={<ProtectedRoute><Navigate to="/" replace /></ProtectedRoute>} />
            </Routes>
            <SignedInOnboarding />
            <Footer />
          </div>
        </DataProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}