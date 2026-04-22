import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

/* Decide color + label based on the score */
function getStatus(score) {
  if (score <= 40) return { label: 'Critical', color: '#C62828', bg: '#FFF5F5', border: '#C62828', leftBorder: '4px solid #C62828' }
  if (score <= 65) return { label: 'Fading',   color: '#E65100', bg: '#FFF8F5', border: '#E65100', leftBorder: '4px solid #E65100' }
  return              { label: 'Good',     color: '#2E7D32', bg: '#F5FFF5', border: '#2E7D32', leftBorder: '4px solid #2E7D32' }
}

/* SVG donut chart — animated arc from 0 to score */
function DonutChart({ score, color, size = 110 }) {
  const [display, setDisplay] = useState(0)

  /* Count up from 0 to score over 1.5s */
  useEffect(() => {
    let cur = 0
    const step = score / (1500 / 16)
    const t = setInterval(() => {
      cur += step
      if (cur >= score) { setDisplay(score); clearInterval(t) }
      else setDisplay(Math.floor(cur))
    }, 16)
    return () => clearInterval(t)
  }, [score])

  const r = 42
  const circ = 2 * Math.PI * r
  const offset = circ - (score / 100) * circ

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg viewBox="0 0 100 100" width={size} height={size}>
        {/* Background ring */}
        <circle cx="50" cy="50" r={r} fill="none" stroke="#F0F0F0" strokeWidth="10" />
        {/* Animated score ring */}
        <motion.circle
          cx="50" cy="50" r={r}
          fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          transform="rotate(-90 50 50)"
        />
      </svg>
      {/* Score number in the center */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
          fontSize: 20, color, lineHeight: 1 }}>{display}%</span>
      </div>
    </div>
  )
}

/* Icons for each feature type */
const ICONS = {
  lane: (c) => (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke={c} strokeWidth={2}>
      <path d="M3 12h18M3 7l3 5-3 5M21 7l-3 5 3 5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  sign: (c) => (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke={c} strokeWidth={2}>
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  stud: (c) => (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke={c} strokeWidth={2}>
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeLinecap="round"/>
    </svg>
  ),
}

export default function ScoreCard({ type, label, score, description }) {
  const s = getStatus(score)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: s.bg,
        border: `1px solid #E0E0E0`,
        borderLeft: s.leftBorder,
        borderRadius: 12,
        padding: 20,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {ICONS[type]?.(s.color)}
          <span style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            fontSize: 15, color: '#1A1A1A' }}>{label}</span>
        </div>
        <span style={{
          background: `${s.color}18`,
          color: s.color,
          border: `1px solid ${s.color}40`,
          borderRadius: 20, padding: '2px 10px',
          fontSize: 11, fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
          letterSpacing: 0.4,
        }}>
          {s.label.toUpperCase()}
        </span>
      </div>

      {/* Donut + bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 14 }}>
        <DonutChart score={score} color={s.color} size={100} />

        <div style={{ flex: 1 }}>
          {/* Horizontal progress bar — visual redundancy */}
          <div style={{ height: 10, background: '#F0F0F0', borderRadius: 999, overflow: 'hidden', marginBottom: 8 }}>
            <motion.div
              style={{ height: '100%', background: s.color, borderRadius: 999 }}
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
            />
          </div>
          <p style={{ fontSize: 12, color: '#555555', lineHeight: 1.5 }}>{description}</p>
        </div>
      </div>

      {/* Threshold legend */}
      <div style={{ display: 'flex', gap: 12, paddingTop: 10,
        borderTop: '1px solid #F0F0F0', fontSize: 11, color: '#888888' }}>
        <span style={{ color: '#C62828' }}>🔴 0–40%</span>
        <span style={{ color: '#E65100' }}>🟠 41–65%</span>
        <span style={{ color: '#2E7D32' }}>🟢 66–100%</span>
      </div>
    </motion.div>
  )
}
