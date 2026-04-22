import { motion } from 'framer-motion'

/* Priority display config */
const PRIORITY = {
  Critical: { color: '#C62828', bg: '#FFEBEE', border: '#FFCDD2', label: 'CRITICAL PRIORITY' },
  High:     { color: '#E65100', bg: '#FBE9E7', border: '#FFCCBC', label: 'HIGH PRIORITY' },
  Medium:   { color: '#E8500A', bg: '#FFF3E0', border: '#FFCCBC', label: 'MEDIUM PRIORITY' },
  Low:      { color: '#2E7D32', bg: '#E8F5E9', border: '#C8E6C9', label: 'LOW PRIORITY' },
}

/* Format Indian rupee with commas — e.g. ₹1,20,000 */
function inr(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(n)
}

function Row({ label, value, highlight = false, divider = false }) {
  return (
    <>
      {divider && <div style={{ height: 1, background: '#F0F0F0', margin: '4px 0' }} />}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '8px 0' }}>
        <span style={{ fontSize: 14, color: highlight ? '#1A1A1A' : '#555555',
          fontWeight: highlight ? 600 : 400 }}>{label}</span>
        <span style={{ fontSize: highlight ? 18 : 14, fontWeight: 700,
          color: highlight ? '#E8500A' : '#1A1A1A',
          fontFamily: highlight ? 'Rajdhani, sans-serif' : 'Inter, sans-serif' }}>
          {value}
        </span>
      </div>
    </>
  )
}

export default function CostCard({ results }) {
  const p = PRIORITY[results.priority] || PRIORITY.Medium
  const worstScore = Math.min(results.laneVisibility, results.signVisibility, results.studVisibility)

  /* Plain English recommendation based on how bad things are */
  let recommendation = ''
  if (worstScore <= 40) {
    recommendation = results.recommendation ||
      'Immediate road maintenance required. Critical features are below safety threshold. Schedule emergency repainting and stud replacement within 2 weeks.'
  } else if (worstScore <= 65) {
    recommendation = results.recommendation ||
      'Preventive maintenance recommended. Lane markings and studs are fading and will deteriorate quickly in rain or high-traffic conditions. Schedule within 1 month.'
  } else {
    recommendation = results.recommendation ||
      'Road markings are in good condition. Schedule routine inspection in 3–4 months. No immediate action required.'
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── Cost Breakdown Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
        style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
          padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
      >
        {/* Card header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            fontSize: 20, color: '#1A1A1A' }}>
            Maintenance Cost Estimate
          </h3>
          <span style={{ background: p.bg, color: p.color, border: `1px solid ${p.border}`,
            borderRadius: 20, padding: '4px 14px', fontSize: 12,
            fontFamily: 'Rajdhani, sans-serif', fontWeight: 700 }}>
            {p.label}
          </span>
        </div>

        {/* Calculation rows */}
        <div style={{ background: '#FAFAFA', border: '1px solid #F0F0F0',
          borderRadius: 8, padding: '4px 16px' }}>
          <Row label="Road stretch length"            value={`${results.roadLengthKm} km`} />
          <Row label="Total marking area (both lanes)" value={`${results.area?.toFixed(0)} sq.m`} />
          <Row label="Cost per sq.m (NHAI rate)"      value={inr(results.costPerSqm)} />
          <Row label="Estimated total repaint cost"   value={inr(results.totalCost)} highlight divider />
        </div>

        {/* Priority threshold guide */}
        <p style={{ fontSize: 12, color: '#888888', marginTop: 10 }}>
          Priority thresholds:{' '}
          <span style={{ color: '#C62828' }}>Critical &gt;₹1L</span> ·{' '}
          <span style={{ color: '#E65100' }}>High &gt;₹50k</span> ·{' '}
          <span style={{ color: '#E8500A' }}>Medium &gt;₹25k</span> ·{' '}
          <span style={{ color: '#2E7D32' }}>Low otherwise</span>
        </p>
      </motion.div>

      {/* ── Recommendation Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
        style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
          padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
      >
        <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
          fontSize: 20, color: '#1A1A1A', marginBottom: 12 }}>
          💡 Recommendation
        </h3>

        {/* Recommendation text box */}
        <div style={{ background: '#FFF8F0', border: '1px solid #FFCCBC',
          borderRadius: 8, padding: '14px 16px', marginBottom: 16 }}>
          <p style={{ fontSize: 15, color: '#1A1A1A', lineHeight: 1.7 }}>{recommendation}</p>
        </div>

        {/* Stats row: frames / features / unsafe timeline */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { val: results.framesAnalyzed,    lbl: 'Frames analyzed' },
            { val: results.featuresDetected,  lbl: 'Features detected' },
            {
              val: results.predictionMonths <= 0 ? 'NOW' : `${results.predictionMonths}m`,
              lbl: 'Until unsafe',
            },
          ].map(({ val, lbl }) => (
            <div key={lbl} style={{ background: '#F5F5F5', borderRadius: 8,
              padding: '12px 8px', textAlign: 'center' }}>
              <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
                fontSize: 24, color: '#E8500A' }}>{val}</div>
              <div style={{ fontSize: 12, color: '#555555', marginTop: 2 }}>{lbl}</div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
