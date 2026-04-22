import { motion } from 'framer-motion'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer, Legend,
} from 'recharts'

/* Build 6-month forecast data from starting scores + conditions */
function buildData(laneScore, signScore, studScore, traffic, weather) {
  const tMult = { low: 0.5, medium: 1.0, high: 1.8 }[traffic] || 1.0
  const wMult = { day: 0.8, night: 1.0, rain: 1.5, fog: 1.2 }[weather] || 1.0

  const lDecay = 4.5 * tMult * wMult
  const sDecay = 3.0 * tMult * wMult
  const stDecay = 5.5 * tMult * wMult

  return ['Now', 'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'].map((m, i) => ({
    month: m,
    lane: Math.max(0, Math.round(laneScore  - lDecay  * i)),
    sign: Math.max(0, Math.round(signScore  - sDecay  * i)),
    stud: Math.max(0, Math.round(studScore  - stDecay * i)),
  }))
}

/* Custom tooltip on hover */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#FFFFFF', border: '1px solid #E0E0E0',
      borderRadius: 8, padding: '10px 14px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      fontSize: 13 }}>
      <p style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
        color: '#1A1A1A', marginBottom: 6 }}>{label}</p>
      {payload.map(e => (
        <div key={e.name} style={{ display: 'flex', justifyContent: 'space-between',
          gap: 20, marginBottom: 3 }}>
          <span style={{ color: e.color }}>{e.name}</span>
          <span style={{ fontWeight: 600, color: '#1A1A1A' }}>{e.value}%</span>
        </div>
      ))}
    </div>
  )
}

/* How many months until a score crosses below 40% */
function monthsUntil(score, decay) {
  if (score <= 40) return 0
  return Math.max(0, Math.ceil((score - 40) / decay))
}

export default function PredictionChart({ results }) {
  const data = buildData(
    results.laneVisibility, results.signVisibility, results.studVisibility,
    results.traffic, results.weather,
  )

  const tMult = { low: 0.5, medium: 1.0, high: 1.8 }[results.traffic] || 1.0
  const wMult = { day: 0.8, night: 1.0, rain: 1.5, fog: 1.2 }[results.weather] || 1.0

  const laneUnsafe = monthsUntil(results.laneVisibility, 4.5 * tMult * wMult)
  const studUnsafe = monthsUntil(results.studVisibility, 5.5 * tMult * wMult)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
      style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
        padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start',
        justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div>
          <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            fontSize: 20, color: '#1A1A1A', marginBottom: 4 }}>
            6-Month Degradation Forecast
          </h3>
          <p style={{ fontSize: 13, color: '#555555' }}>
            Predicted visibility decline based on traffic volume and weather exposure
          </p>
        </div>

        {/* Warning pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {laneUnsafe <= 6 && (
            <span style={{ background: '#FFEBEE', color: '#C62828', border: '1px solid #FFCDD2',
              borderRadius: 20, padding: '4px 12px', fontSize: 12,
              fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>
              ⚠️ Lane unsafe {laneUnsafe === 0 ? 'NOW' : `in ${laneUnsafe} month${laneUnsafe !== 1 ? 's' : ''}`}
            </span>
          )}
          {studUnsafe <= 6 && (
            <span style={{ background: '#FBE9E7', color: '#E65100', border: '1px solid #FFCCBC',
              borderRadius: 20, padding: '4px 12px', fontSize: 12,
              fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>
              ⚠️ Studs unsafe {studUnsafe === 0 ? 'NOW' : `in ${studUnsafe} month${studUnsafe !== 1 ? 's' : ''}`}
            </span>
          )}
        </div>
      </div>

      {/* Recharts area chart */}
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={data} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="gLane" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#E8500A" stopOpacity={0.25}/>
              <stop offset="95%" stopColor="#E8500A" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="gSign" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#2E7D32" stopOpacity={0.20}/>
              <stop offset="95%" stopColor="#2E7D32" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="gStud" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#C62828" stopOpacity={0.20}/>
              <stop offset="95%" stopColor="#C62828" stopOpacity={0}/>
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
          <XAxis dataKey="month" tick={{ fill: '#888888', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={{ fill: '#888888', fontSize: 12 }} axisLine={false} tickLine={false}
            tickFormatter={v => `${v}%`} />

          {/* Red dashed line at the 40% safety threshold */}
          <ReferenceLine y={40} stroke="#C62828" strokeDasharray="6 3"
            label={{ value: 'Unsafe threshold (40%)', fill: '#C62828', fontSize: 11, position: 'insideRight' }} />

          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 12 }}
            formatter={(v) => <span style={{ fontSize: 12, color: '#555555' }}>{v}</span>} />

          <Area type="monotone" dataKey="lane" name="Lane Markings"
            stroke="#E8500A" fill="url(#gLane)" strokeWidth={2.5}
            dot={{ fill: '#E8500A', r: 4, strokeWidth: 0 }} />
          <Area type="monotone" dataKey="sign" name="Road Signs"
            stroke="#2E7D32" fill="url(#gSign)" strokeWidth={2.5}
            dot={{ fill: '#2E7D32', r: 4, strokeWidth: 0 }} />
          <Area type="monotone" dataKey="stud" name="Road Studs"
            stroke="#C62828" fill="url(#gStud)" strokeWidth={2.5}
            dot={{ fill: '#C62828', r: 4, strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>

      <div style={{ marginTop: 12, padding: '10px 14px', background: '#FFF8F0',
        borderRadius: 8, fontSize: 12, color: '#555555' }}>
        <strong style={{ color: '#1A1A1A' }}>How it's calculated:</strong>{' '}
        Base monthly decay × traffic factor ({tMult}×) × weather factor ({wMult}×).
        Scores below 40% indicate unsafe road conditions requiring immediate intervention.
      </div>
    </motion.div>
  )
}
