import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Trash2, RotateCcw } from 'lucide-react'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { motion } from 'framer-motion'
import { useJars } from '../hooks/useJars'
import { useThoughts } from '../hooks/useThoughts'
import { useTheme } from '../hooks/useTheme'
import AppHeader from '../components/AppHeader'
import AudioPlayer from '../components/AudioPlayer'

dayjs.extend(relativeTime)

export default function Archive() {
  const navigate = useNavigate()
  const { jars } = useJars()
  const { archive, restoreFromArchive, deleteFromArchive } = useThoughts()
  const c = useTheme()

  function getJar(jarId) { return jars.find(j => j.id === jarId) }

  const groups = []
  ;[...archive].reverse().forEach(thought => {
    let group = groups.find(item => item.jarId === thought.jarId)
    if (!group) {
      group = { jarId: thought.jarId, jar: getJar(thought.jarId), items: [] }
      groups.push(group)
    }
    group.items.push(thought)
  })

  return (
    <div className="subpage" style={{ background: c.bg, color: c.text }}>
      <AppHeader />
      <div className="subpage-inner">
        <div className="subpage-header">
          <button className="subpage-back" style={{ color: c.muted }} onClick={() => navigate('/')} aria-label="Go back">
            <ArrowLeft size={22} />
          </button>
          <div>
            <h2 style={{ color: c.text }}>Archive</h2>
            <div className="subpage-sub" style={{ color: c.muted }}>
              {archive.length} thought{archive.length !== 1 ? 's' : ''} stored
            </div>
          </div>
        </div>

        {archive.length === 0 ? (
          <div className="subpage-empty" style={{ color: c.muted }}>
            📦<br /><br />
            Your archive is empty.<br />
            <span style={{ fontSize: '13px', opacity: 0.7 }}>Archived thoughts appear here.</span>
          </div>
        ) : (
          <div className="archive-list">
            {groups.map(group => (
              <div key={group.jarId} style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '0 0 10px 2px', fontSize: '13px', fontWeight: 600, color: c.text }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: group.jar?.color || c.border, flexShrink: 0 }} />
                  {group.jar ? `${group.jar.emoji} ${group.jar.name}` : 'Deleted jar'}
                  <span style={{ fontSize: '11px', fontWeight: 400, color: c.muted }}>({group.items.length})</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {group.items.map((thought, i) => (
                    <motion.div
                      key={thought.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="subpage-card"
                      style={{ background: c.surface, border: `1px solid ${c.border}`, marginBottom: 0 }}
                    >
                      <div style={{ fontSize: '14px', color: c.text, lineHeight: '1.65', marginBottom: '14px', wordBreak: 'break-word' }}>
                        {thought.text || '🎤 Voice note'}
                      </div>
                      {thought.images?.length > 0 && (
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
                          {thought.images.map((src, index) => (
                            <img key={index} src={src} alt="" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }} />
                          ))}
                        </div>
                      )}
                      {thought.audioId && (
                        <div style={{ marginBottom: '14px' }}>
                          <AudioPlayer audioId={thought.audioId} />
                        </div>
                      )}
                      <div className="archive-card-footer" style={{ borderTop: `1px solid ${c.border}` }}>
                        <div style={{ fontSize: '11px', color: c.muted }}>
                          {dayjs(thought.createdAt).format('MMM D, YYYY')} · {dayjs(thought.createdAt).fromNow()}
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            style={{ background: 'none', border: `1px solid ${c.border}`, borderRadius: '10px', padding: '6px 12px', cursor: 'pointer', color: c.muted, display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontFamily: 'Inter,sans-serif' }}
                            onClick={() => restoreFromArchive(thought.id)}
                          >
                            <RotateCcw size={12} /> Restore
                          </button>
                          <button
                            style={{ background: 'none', border: '1px solid rgba(220,50,50,0.3)', borderRadius: '10px', padding: '6px 12px', cursor: 'pointer', color: '#e05555', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontFamily: 'Inter,sans-serif' }}
                            onClick={() => deleteFromArchive(thought.id)}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}