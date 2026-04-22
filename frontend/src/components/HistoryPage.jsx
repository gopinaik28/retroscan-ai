import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'

const P_STYLE = {
  Critical: { color: '#C62828', bg: '#FFEBEE' },
  High:     { color: '#E65100', bg: '#FBE9E7' },
  Medium:   { color: '#E8500A', bg: '#FFF3E0' },
  Low:      { color: '#2E7D32', bg: '#E8F5E9' },
}
const P_ORDER = { Critical: 0, High: 1, Medium: 2, Low: 3 }

function inr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n)
}

function ScorePill({ value }) {
  const color = value <= 40 ? '#C62828' : value <= 65 ? '#E65100' : '#2E7D32'
  return (
    <span style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 15, color }}>
      {value}%
    </span>
  )
}

export default function HistoryPage({ onAnalyzeNew }) {
  const [roads, setRoads]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/api/history')
      .then(r => setRoads(r.data))
      .catch(() => setRoads([]))
      .finally(() => setLoading(false))
  }, [])

  const sorted = [...roads].sort((a, b) =>
    (P_ORDER[a.priority] ?? 4) - (P_ORDER[b.priority] ?? 4)
  )

  const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 }
  roads.forEach(r => { if (counts[r.priority] !== undefined) counts[r.priority]++ })

  const totalCost = roads.reduce((s, r) => s + (r.totalCost || 0), 0)

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 0 64px' }}>

      {/* Page header */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 36, fontWeight: 700,
          color: '#1A1A1A', marginBottom: 4 }}>
          🗺️ NHAI Road Network Overview
        </h1>
        <p style={{ color: '#555555', fontSize: 15 }}>
          All analyzed road segments · sorted by maintenance priority
        </p>
      </motion.div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: 14, marginBottom: 24 }}>
        {Object.entries(counts).map(([priority, count], i) => {
          const s = P_STYLE[priority]
          return (
            <motion.div key={priority}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              style={{ background: s.bg, borderRadius: 10, padding: '16px 20px',
                border: `1px solid ${s.color}30` }}>
              <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
                fontSize: 38, color: s.color, lineHeight: 1 }}>{count}</div>
              <div style={{ fontSize: 13, color: s.color, fontWeight: 600, marginTop: 2 }}>
                {priority} Priority
              </div>
            </motion.div>
          )
        })}
        {/* Total budget card */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          style={{ background: '#F3E5F5', borderRadius: 10, padding: '16px 20px',
            border: '1px solid #CE93D830' }}>
          <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            fontSize: 22, color: '#6A1B9A', lineHeight: 1.2 }}>
            {inr(totalCost)}
          </div>
          <div style={{ fontSize: 13, color: '#6A1B9A', fontWeight: 600, marginTop: 2 }}>
            Total Budget Needed
          </div>
        </motion.div>
      </div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden', marginBottom: 20 }}>

        {loading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#888888' }}>
            Loading road history…
          </div>
        ) : sorted.length === 0 ? (
          <div style={{ padding: 56, textAlign: 'center' }}>
            <div style={{ fontSize: 52, marginBottom: 12 }}>🛣️</div>
            <p style={{ color: '#555555', fontSize: 16, marginBottom: 20 }}>
              No roads analyzed yet. Upload your first road video to get started.
            </p>
            <button onClick={onAnalyzeNew} style={{
              background: '#E8500A', color: '#FFF', border: 'none', borderRadius: 8,
              padding: '10px 28px', cursor: 'pointer',
              fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 15,
            }}>
              Analyze First Road
            </button>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#F5F5F5', borderBottom: '2px solid #E0E0E0' }}>
                {['#', 'Road', 'KM Stretch', 'Date', 'Lane', 'Sign', 'Stud',
                  'Est. Cost', 'Priority'].map(h => (
                  <th key={h} style={{ padding: '11px 14px', textAlign: 'left',
                    fontSize: 13, fontWeight: 600, color: '#555555', whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => {
                const s = P_STYLE[r.priority] || P_STYLE.Medium
                return (
                  <tr key={i} style={{ borderBottom: '1px solid #F0F0F0',
                    background: i % 2 === 0 ? '#FFFFFF' : '#FAFAFA' }}>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: '#AAAAAA' }}>
                      {i + 1}
                    </td>
                    <td style={{ padding: '11px 14px', fontWeight: 600,
                      color: '#1A1A1A', fontSize: 14 }}>
                      {r.roadName}
                    </td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: '#555555' }}>
                      KM {r.kmStart}–{r.kmEnd}
                    </td>
                    <td style={{ padding: '11px 14px', fontSize: 13, color: '#888888' }}>
                      {r.analysisDate || '—'}
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <ScorePill value={r.laneVisibility} />
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <ScorePill value={r.signVisibility} />
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <ScorePill value={r.studVisibility} />
                    </td>
                    <td style={{ padding: '11px 14px', fontWeight: 700, fontSize: 14,
                      fontFamily: 'Rajdhani, sans-serif', color: '#1A1A1A' }}>
                      {inr(r.totalCost)}
                    </td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ background: s.bg, color: s.color, borderRadius: 20,
                        padding: '3px 11px', fontSize: 12,
                        fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>
                        {r.priority}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </motion.div>

      {sorted.length > 0 && (
        <button onClick={onAnalyzeNew} style={{
          background: '#E8500A', color: '#FFF', border: 'none', borderRadius: 8,
          padding: '10px 28px', cursor: 'pointer',
          fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 15,
          boxShadow: '0 2px 8px rgba(232,80,10,0.3)',
        }}>
          🔍 Analyze Another Road
        </button>
      )}
    </div>
  )
}
