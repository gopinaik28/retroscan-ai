import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'

const LEGEND = [
  { color: '#00DCDC', label: 'Lane markings' },
  { color: '#00C800', label: 'Road signs' },
  { color: '#FF8C00', label: 'Road studs' },
]

export default function FrameGallery({ jobId }) {
  const [frames, setFrames]   = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!jobId) { setLoading(false); return }
    axios.get(`/api/frames/${jobId}`)
      .then(r => setFrames(r.data.frames || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [jobId])

  if (!jobId || (!loading && frames.length === 0)) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
      style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)', padding: 24 }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 20, color: '#1A1A1A' }}>
          🔬 AI Detection — Annotated Frames
        </h3>
        <div style={{ display: 'flex', gap: 14 }}>
          {LEGEND.map(({ color, label }) => (
            <span key={label} style={{ display: 'flex', alignItems: 'center', gap: 5,
              fontSize: 12, color: '#555555' }}>
              <span style={{ width: 11, height: 11, borderRadius: '50%',
                background: color, display: 'inline-block', flexShrink: 0 }} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 32, color: '#888888', fontSize: 14 }}>
          Loading annotated frames…
        </div>
      ) : (
        <div style={{ display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {frames.map((url, i) => (
            <div key={i} onClick={() => setSelected(url)}
              style={{ cursor: 'pointer', borderRadius: 8, overflow: 'hidden',
                border: '2px solid #E0E0E0', position: 'relative',
                transition: 'border-color 0.18s, transform 0.18s',
              }}
              onMouseOver={e => {
                e.currentTarget.style.borderColor = '#E8500A'
                e.currentTarget.style.transform = 'scale(1.02)'
              }}
              onMouseOut={e => {
                e.currentTarget.style.borderColor = '#E0E0E0'
                e.currentTarget.style.transform = 'scale(1)'
              }}
            >
              <img src={url} alt={`Frame ${i + 1}`}
                style={{ width: '100%', height: 140, objectFit: 'cover', display: 'block' }} />
              <div style={{ position: 'absolute', bottom: 6, left: 6,
                background: 'rgba(0,0,0,0.65)', color: '#FFF',
                borderRadius: 4, padding: '2px 8px', fontSize: 11 }}>
                Frame {i + 1}
              </div>
              <div style={{ position: 'absolute', top: 6, right: 6,
                background: 'rgba(232,80,10,0.85)', color: '#FFF',
                borderRadius: 4, padding: '2px 6px', fontSize: 10 }}>
                AI ✓
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {selected && (
        <div onClick={() => setSelected(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.88)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 9999, cursor: 'pointer' }}>
          <img src={selected} alt="Annotated frame"
            style={{ maxWidth: '90vw', maxHeight: '86vh', borderRadius: 8,
              boxShadow: '0 8px 48px rgba(0,0,0,0.6)' }} />
          <div style={{ position: 'absolute', top: 18, right: 24, color: '#FFF',
            fontSize: 30, fontWeight: 700, lineHeight: 1 }}>✕</div>
        </div>
      )}
    </motion.div>
  )
}
