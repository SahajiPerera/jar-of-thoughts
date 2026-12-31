import { useTheme } from '../hooks/useTheme'

export default function Footer() {
  const c = useTheme()

  return (
    <footer style={{
      textAlign: 'center',
      fontSize: '11px',
      color: c.muted,
      opacity: 0.8,
      padding: '14px 16px calc(14px + env(safe-area-inset-bottom))',
      letterSpacing: '0.02em',
    }}>
      © 2026 Sahaji · Serhea. All rights reserved.
    </footer>
  )
}
