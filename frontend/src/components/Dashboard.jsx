import { motion } from 'framer-motion'
import ScoreCard from './ScoreCard'
import PredictionChart from './PredictionChart'
import CostCard from './CostCard'
import MapView from './MapView'
import FrameGallery from './FrameGallery'
import ValidationCard from './ValidationCard'
import ConditionsMatrix from './ConditionsMatrix'
import axios from 'axios'

const WEATHER_LABELS = {
  day: '☀️ Day — Clear', night: '🌙 Night — No streetlight',
  rain: '🌧️ Rainy', fog: '🌫️ Foggy',
}
const TRAFFIC_LABELS = {
  low: 'Low traffic', medium: 'Medium traffic', high: 'High traffic',
}

/* Weighted overall health — lanes matter most */
function overallScore(lane, sign, stud) {
  return Math.round(lane * 0.45 + sign * 0.3 + stud * 0.25)
}

function getOverallColor(score) {
  if (score <= 40) return '#C62828'
  if (score <= 65) return '#E65100'
  return '#2E7D32'
}

function getOverallLabel(score) {
  if (score <= 40) return 'Critical'
  if (score <= 65) return 'Needs Attention'
  return 'Good Condition'
}

export default function Dashboard({ results, onReset }) {
  const overall = overallScore(results.laneVisibility, results.signVisibility, results.studVisibility)
  const overallColor = getOverallColor(overall)

  async function handleDownloadPDF() {
    try {
      const res = await axios.post('/api/generate-report', {
        road_name:         results.roadName,
        km_start:          results.kmStart,
        km_end:            results.kmEnd,
        weather:           results.weather,
        traffic:           results.traffic,
        age_months:        results.ageMonths,
        lane_visibility:   results.laneVisibility,
        sign_visibility:   results.signVisibility,
        stud_visibility:   results.studVisibility,
        prediction_months: results.predictionMonths,
        area:              results.area,
        total_cost:        results.totalCost,
        priority:          results.priority,
        road_length_km:    results.roadLengthKm,   // ← was missing
        cost_per_sqm:      results.costPerSqm,     // ← was missing (the bug!)
        frames_analyzed:   results.framesAnalyzed,
        features_detected: results.featuresDetected,
        analysis_date:     results.analysisDate,
      }, { responseType: 'blob' })

      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `RetroScan_${results.roadName.replace(/\s+/g, '_')}_Report.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      window.print()
    }
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 0 64px' }}>

      {/* ── Location header card ── */}
      <motion.div
        initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        style={{
          background: '#FFFFFF',
          border: '1px solid #E0E0E0',
          borderLeft: `4px solid #E8500A`,
          borderRadius: 12,
          padding: '20px 24px',
          marginBottom: 20,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          display: 'flex', flexWrap: 'wrap',
          alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}
      >
        {/* Left */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
            <span style={{ fontSize: 22 }}>📍</span>
            <span style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 28, color: '#1A1A1A' }}>
              {results.roadName}
            </span>
            <span style={{
              background: `${overallColor}18`,
              color: overallColor,
              border: `1px solid ${overallColor}40`,
              borderRadius: 20, padding: '3px 12px',
              fontSize: 12, fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            }}>
              {getOverallLabel(overall)}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 14, color: '#555555' }}>
            <span>📏 KM {results.kmStart}–{results.kmEnd}</span>
            <span>📅 {results.analysisDate}</span>
            <span>{WEATHER_LABELS[results.weather] || results.weather}</span>
            <span>🚗 {TRAFFIC_LABELS[results.traffic] || results.traffic}</span>
            <span>🗓️ Marking age: {results.ageMonths} months</span>
          </div>
        </div>

        {/* Right: overall score */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
            fontSize: 52, color: overallColor, lineHeight: 1 }}>
            {overall}%
          </div>
          <div style={{ fontSize: 12, color: '#888888', marginTop: 4 }}>Overall Health</div>
        </div>
      </motion.div>

      {/* ── 3 Score Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 20 }}>
        <ScoreCard type="lane" label="Lane Markings"  score={results.laneVisibility}
          description="White/yellow painted lines dividing road lanes. Critical for night driving and wet conditions." />
        <ScoreCard type="sign" label="Road Signs"     score={results.signVisibility}
          description="Reflective warning, speed limit, and directional signs. Must be visible at 150m distance." />
        <ScoreCard type="stud" label="Road Studs"     score={results.studVisibility}
          description="Cat's eye retro-reflectors embedded in road surface. Primary night-time lane guidance." />
      </div>

      {/* ── Map ── */}
      <div style={{ marginBottom: 20 }}>
        <MapView results={results} />
      </div>

      {/* ── Annotated Frame Gallery ── */}
      <div style={{ marginBottom: 20 }}>
        <FrameGallery jobId={results.jobId} />
      </div>

      {/* ── Prediction Chart ── */}
      <div style={{ marginBottom: 20 }}>
        <PredictionChart results={results} />
      </div>

      {/* ── Cost + Recommendation ── */}
      <div style={{ marginBottom: 28 }}>
        <CostCard results={results} />
      </div>

      {/* ── Validation Matrix ── */}
      <div style={{ marginBottom: 28 }}>
        <ValidationCard />
      </div>

      {/* ── Conditions Matrix (Collapsible) ── */}
      <div style={{ marginBottom: 32 }}>
        <ConditionsMatrix />
      </div>

      {/* ── Action buttons ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
        style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <button onClick={handleDownloadPDF}
          style={{
            background: '#E8500A', color: '#FFFFFF', border: 'none', cursor: 'pointer',
            fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 16,
            height: 48, padding: '0 32px', borderRadius: 10,
            display: 'flex', alignItems: 'center', gap: 8,
            boxShadow: '0 2px 8px rgba(232,80,10,0.3)',
          }}
          onMouseOver={e => e.currentTarget.style.background = '#C23D05'}
          onMouseOut={e => e.currentTarget.style.background = '#E8500A'}
        >
          ⬇️ &nbsp;Download PDF Report
        </button>

        <button onClick={onReset}
          style={{
            background: '#FFFFFF', color: '#E8500A',
            border: '2px solid #E8500A', cursor: 'pointer',
            fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 16,
            height: 48, padding: '0 32px', borderRadius: 10,
            display: 'flex', alignItems: 'center', gap: 8,
          }}
          onMouseOver={e => e.currentTarget.style.background = '#FFF3E0'}
          onMouseOut={e => e.currentTarget.style.background = '#FFFFFF'}
        >
          🔍 &nbsp;Analyze Another Road
        </button>
      </motion.div>
    </div>
  )
}
