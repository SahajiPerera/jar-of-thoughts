import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Download, Upload, Check, CircleHelp } from 'lucide-react'
import dayjs from 'dayjs'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { Capacitor } from '@capacitor/core'
import { useJars } from '../hooks/useJars'
import { useThoughts } from '../hooks/useThoughts'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../hooks/useAuth'
import { useData } from '../hooks/useData'
import AppHeader from '../components/AppHeader'
import { openOnboarding } from '../components/Onboarding'

function SectionTitle({ children, color }) {
  return (
    <div className="stats-section-title" style={{ color }}>{children}</div>
  )
}

function DonutChart({ segments, total, centerLabel, c }) {
  if (total === 0) {
    return (
      <div className="subpage-empty" style={{ color: c.muted, padding: '24px 0' }}>
        Add thoughts to see your jar mix
      </div>
    )
  }

  let acc = 0
  const gradient = segments.map(seg => {
    const start = (acc / total) * 100
    acc += seg.value
    const end = (acc / total) * 100
    return `${seg.color} ${start}% ${end}%`
  }).join(', ')

  return (
    <div className="stats-donut-wrap">
      <div
        className="stats-donut"
        style={{ background: `conic-gradient(${gradient})` }}
        role="img"
        aria-label="Jar distribution chart"
      >
        <div className="stats-donut-hole" style={{ background: c.surface }}>
          <span style={{ fontSize: '22px', fontWeight: 600, color: c.text, fontFamily: 'Playfair Display, serif' }}>{total}</span>
          <span style={{ fontSize: '10px', color: c.muted }}>{centerLabel}</span>
        </div>
      </div>
      <div className="stats-donut-legend">
        {segments.map(seg => (
          <div key={seg.id} className="stats-legend-row">
            <span className="stats-legend-dot" style={{ background: seg.color }} />
            <span className="stats-legend-label" style={{ color: c.text }}>{seg.emoji} {seg.name}</span>
            <span style={{ color: c.muted, fontWeight: 600, flexShrink: 0 }}>{Math.round(seg.value / total * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ActivityChart({ months, c, accent }) {
  const max = Math.max(...months.map(m => m.count), 1)

  return (
    <div className="stats-activity-chart">
      {months.map(month => (
        <div key={month.key} className="stats-activity-bar-col">
          <div
            className="stats-activity-bar"
            style={{
              height: `${Math.max(4, (month.count / max) * 100)}%`,
              background: month.count > 0 ? accent : c.border,
              opacity: month.count > 0 ? 1 : 0.5,
            }}
            title={`${month.count} thought${month.count !== 1 ? 's' : ''}`}
          />
          <span className="stats-activity-label" style={{ color: c.muted }}>{month.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function Stats() {
  const navigate = useNavigate()
  const { jars } = useJars()
  const { thoughts, archive } = useThoughts()
  const { user, logOut } = useAuth()
  const { importAll } = useData()
  const c = useTheme()
  const fileInputRef = useRef(null)
  const [importDone, setImportDone] = useState(false)
  const [importing, setImporting] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [monthOffset, setMonthOffset] = useState(0)

  async function handleExport() {
    const backup = {
      jars,
      thoughts,
      archive,
      theme: localStorage.getItem('jot_theme'),
      dark: localStorage.getItem('jot_dark'),
      exportedAt: new Date().toISOString(),
    }
    const fileName = `jar-of-thoughts-backup-${dayjs().format('YYYY-MM-DD')}.json`
    const json = JSON.stringify(backup, null, 2)

    if (Capacitor.isNativePlatform()) {
      // Inside the installed Android app: write the file, then hand it
      // straight to the native share sheet (Drive, Gmail, Save to device, etc.)
      try {
        const written = await Filesystem.writeFile({
          path: fileName,
          data: json,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        })

        await Share.share({
          title: 'Jar of Thoughts backup',
          text: 'Your Jar of Thoughts backup file',
          url: written.uri,
          dialogTitle: 'Save your backup',
        })
      } catch (err) {
        alert('Could not create the backup file: ' + (err?.message || err))
      }
    } else {
      // Plain browser (e.g. npm run dev): normal download trick works fine here.
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
  }

  async function handleImportFile(e) {
    const file = e.target.files[0]
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data.jars) || !Array.isArray(data.thoughts)) {
        throw new Error('That file does not look like a Jar of Thoughts backup.')
      }
      const ok = window.confirm('This will replace all current jars, thoughts, and archive entries with this backup. Continue?')
      if (!ok) return

      setImporting(true)
      await importAll({
        jars: data.jars,
        thoughts: data.thoughts,
        archive: data.archive || [],
      })
      if (data.theme) localStorage.setItem('jot_theme', data.theme)
      if (data.dark !== undefined && data.dark !== null) localStorage.setItem('jot_dark', data.dark)
      setImportDone(true)
    } catch (error) {
      console.error('Could not restore the backup:', error)
      alert(`Could not restore the backup: ${error.message || 'Check that the file is valid and try again.'}`)
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  async function handleLogOut() {
    setLoggingOut(true)
    try {
      await logOut()
    } catch (error) {
      console.error('Could not sign out:', error)
      alert(`Could not sign out: ${error.message || 'Please try again.'}`)
      setLoggingOut(false)
    }
  }

  const total = thoughts.length
  const jarCounts = jars
    .map(j => ({ ...j, count: thoughts.filter(t => t.jarId === j.id).length }))
    .sort((a, b) => b.count - a.count)
  const mostUsed = jarCounts[0]
  const sorted = [...thoughts].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  const first = sorted[0]
  const latest = sorted[sorted.length - 1]
  const locked = thoughts.filter(t => t.isLocked && new Date(t.unlockAt) > new Date()).length

  const donutSegments = jarCounts
    .filter(j => j.count > 0)
    .map(j => ({ id: j.id, name: j.name, emoji: j.emoji, color: j.color, value: j.count }))

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = dayjs().subtract(5 - i, 'month')
    const key = d.format('YYYY-MM')
    return {
      key,
      label: d.format('MMM'),
      count: thoughts.filter(t => dayjs(t.createdAt).format('YYYY-MM') === key).length,
    }
  })

  const selectedMonth = dayjs().subtract(monthOffset, 'month')
  const selectedKey = selectedMonth.format('YYYY-MM')
  const allThoughts = [...thoughts, ...archive]
  const monthJarCounts = jars
    .map(jar => ({
      ...jar,
      count: allThoughts.filter(thought => (
        thought.jarId === jar.id && dayjs(thought.createdAt).format('YYYY-MM') === selectedKey
      )).length,
    }))
    .filter(jar => jar.count > 0)
    .sort((a, b) => b.count - a.count)
  const monthTotal = monthJarCounts.reduce((sum, jar) => sum + jar.count, 0)

  const activeDays = new Set(thoughts.map(t => dayjs(t.createdAt).format('YYYY-MM-DD'))).size
  const avgWords = total > 0
    ? Math.round(thoughts.reduce((sum, t) => sum + (t.text || '').trim().split(/\s+/).filter(Boolean).length, 0) / total)
    : 0
  const spanDays = first && latest
    ? Math.max(1, dayjs(latest.createdAt).diff(dayjs(first.createdAt), 'day') + 1)
    : 0

  return (
    <div className="subpage" style={{ background: c.bg, color: c.text }}>
      <AppHeader />
      <div className="subpage-inner">
        <div className="subpage-header">
          <button className="subpage-back" style={{ color: c.muted }} onClick={() => navigate('/')} aria-label="Go back">
            <ArrowLeft size={22} />
          </button>
          <h2 style={{ color: c.text }}>Your Stats</h2>
          <button
            type="button"
            onClick={openOnboarding}
            style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', background: 'none', color: c.muted, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '8px 10px', fontSize: '12px', cursor: 'pointer' }}
          >
            <CircleHelp size={15} /> How it works
          </button>
        </div>

        <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}`, marginBottom: '16px' }}>
          <SectionTitle color={c.muted}>Cloud account</SectionTitle>
          <p style={{ fontSize: '13px', color: c.text, margin: '0 0 12px' }}>{user?.email}</p>
          <button
            type="button"
            disabled={loggingOut}
            onClick={handleLogOut}
            style={{ background: 'none', color: c.text, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '9px 16px', fontSize: '13px', fontWeight: 600, cursor: loggingOut ? 'wait' : 'pointer' }}
          >
            {loggingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>

        <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}`, marginBottom: '16px' }}>
          <SectionTitle color={c.muted}>Backup &amp; restore</SectionTitle>
          <p style={{ fontSize: '12px', color: c.muted, marginBottom: '14px', lineHeight: 1.5 }}>
            Save your jars, thoughts, and archive to a backup file. Voice recordings stay on this device and are not included.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handleExport}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: c.accent, color: '#fff', border: 'none', borderRadius: '10px', padding: '9px 16px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              <Download size={15} /> Export backup
            </button>
            <button
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', color: c.text, border: `1px solid ${c.border}`, borderRadius: '10px', padding: '9px 16px', fontSize: '13px', fontWeight: 600, cursor: importing ? 'wait' : 'pointer' }}
            >
              {importDone ? <Check size={15} /> : <Upload size={15} />}
              {importing ? 'Restoring…' : importDone ? 'Restored!' : 'Import backup'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              style={{ display: 'none' }}
              disabled={importing}
            />
          </div>
        </div>

        <div className="stats-grid">
          {[
            { label: 'Total thoughts', value: total },
            { label: 'Jars on shelf', value: jars.length },
            { label: 'Time capsules', value: locked },
            { label: 'Most used jar', value: mostUsed?.count ? `${mostUsed.emoji} ${mostUsed.name}` : '—', small: true },
          ].map(item => (
            <div key={item.label} className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
              <div style={{
                fontSize: item.small ? 'clamp(15px, 2vw, 18px)' : 'clamp(26px, 4vw, 30px)',
                fontWeight: 600,
                color: c.text,
                fontFamily: 'Playfair Display, serif',
                marginBottom: '5px',
                lineHeight: 1.1,
                wordBreak: 'break-word',
              }}>
                {item.value}
              </div>
              <div style={{ fontSize: '12px', color: c.muted }}>{item.label}</div>
            </div>
          ))}
        </div>

        <div className="stats-body">
          <div className="stats-left">
            {first && (
              <div className="subpage-card stats-date-row" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
                <div>
                  <div style={{ fontSize: '11px', color: c.muted, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>First thought</div>
                  <div style={{ fontSize: '15px', color: c.text, fontWeight: 500 }}>{dayjs(first.createdAt).format('MMM D, YYYY')}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: c.muted, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Latest thought</div>
                  <div style={{ fontSize: '15px', color: c.text, fontWeight: 500 }}>{dayjs(latest.createdAt).format('MMM D, YYYY')}</div>
                </div>
              </div>
            )}

            <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
              <SectionTitle color={c.muted}>Jar mix</SectionTitle>
              <DonutChart segments={donutSegments} total={total} centerLabel="thoughts" c={c} />
            </div>

            <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
              <SectionTitle color={c.muted}>Writing activity</SectionTitle>
              {total === 0 ? (
                <div className="subpage-empty" style={{ color: c.muted, padding: '24px 0' }}>
                  Your monthly chart will appear here
                </div>
              ) : (
                <ActivityChart months={months} c={c} accent={c.accent} />
              )}
            </div>

            <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
              <SectionTitle color={c.muted}>Jar activity by month</SectionTitle>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                <button
                  onClick={() => setMonthOffset(offset => offset + 1)}
                  aria-label="Previous month"
                  style={{ background: 'none', border: `1px solid ${c.border}`, borderRadius: '8px', padding: '4px 10px', cursor: 'pointer', color: c.text }}
                >
                  ‹
                </button>
                <div style={{ fontSize: '14px', fontWeight: 600, color: c.text, textAlign: 'center' }}>
                  {selectedMonth.format('MMMM YYYY')} · {monthTotal} thought{monthTotal !== 1 ? 's' : ''}
                </div>
                <button
                  onClick={() => setMonthOffset(offset => Math.max(0, offset - 1))}
                  disabled={monthOffset === 0}
                  aria-label="Next month"
                  style={{ background: 'none', border: `1px solid ${c.border}`, borderRadius: '8px', padding: '4px 10px', cursor: monthOffset === 0 ? 'default' : 'pointer', color: c.text, opacity: monthOffset === 0 ? 0.4 : 1 }}
                >
                  ›
                </button>
              </div>
              {monthJarCounts.length === 0 ? (
                <div className="subpage-empty" style={{ color: c.muted, padding: '16px 0' }}>No thoughts this month</div>
              ) : (
                monthJarCounts.map(jar => (
                  <div key={jar.id} style={{ marginBottom: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', gap: '8px' }}>
                      <span style={{ fontSize: '13px', color: c.text }}>{jar.emoji} {jar.name}</span>
                      <span style={{ fontSize: '12px', color: c.muted, fontWeight: 600 }}>{jar.count}</span>
                    </div>
                    <div style={{ height: '9px', background: c.border, borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.round(jar.count / monthTotal * 100)}%`, background: jar.color, borderRadius: '5px' }} />
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
              <SectionTitle color={c.muted}>At a glance</SectionTitle>
              <div className="stats-insight-grid">
                {[
                  { label: 'Active days', value: activeDays },
                  { label: 'Avg words', value: avgWords || '—' },
                  { label: 'Journey span', value: spanDays ? `${spanDays}d` : '—' },
                  { label: 'Locked away', value: locked },
                ].map(item => (
                  <div key={item.label} className="stats-insight-item" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                    <div className="stats-insight-value" style={{ color: c.text }}>{item.value}</div>
                    <div className="stats-insight-label" style={{ color: c.muted }}>{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="subpage-card" style={{ background: c.surface, border: `1px solid ${c.border}` }}>
            <SectionTitle color={c.muted}>Thoughts per jar</SectionTitle>
            {total === 0 ? (
              <div className="subpage-empty" style={{ color: c.muted, padding: '40px 0' }}>No thoughts yet. Start writing!</div>
            ) : (
              jarCounts.map(jar => (
                <div key={jar.id} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '8px' }}>
                    <span style={{ fontSize: '13px', color: c.text, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{jar.emoji} {jar.name}</span>
                    <span style={{ fontSize: '12px', color: c.muted, fontWeight: 600, flexShrink: 0 }}>{jar.count}</span>
                  </div>
                  <div style={{ height: '9px', background: c.border, borderRadius: '5px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: total > 0 ? `${Math.round(jar.count / total * 100)}%` : '0%', background: jar.color, borderRadius: '5px', transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}