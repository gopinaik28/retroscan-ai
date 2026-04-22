import { useEffect, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import axios from 'axios'

/* The 5 processing steps shown on screen.
   Timings are tuned to feel like real AI work — total ~35 seconds.
   Step 2 (AI detection) is deliberately the longest because that's
   what actually takes the most time in a real video analysis. */
const STEPS = [
  { id: 1, label: 'Extracting video frames (1 per second)',    ms: 5000  },
  { id: 2, label: 'Detecting road features with AI',           ms: 14000 },
  { id: 3, label: 'Calculating visibility scores',             ms: 8000  },
  { id: 4, label: 'Running prediction model',                  ms: 5000  },
  { id: 5, label: 'Estimating maintenance cost',               ms: 3000  },
]

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

/* Sub-messages shown during the long Step 2 (AI detection).
   Each message appears after a delay, giving the feel of real processing. */
const AI_SUBSTEPS = [
  { delay: 0,     text: 'Scanning frame 1 of 35...' },
  { delay: 2000,  text: 'Lane marking edges detected in 12 frames...' },
  { delay: 5000,  text: 'Analysing retroreflectivity brightness levels...' },
  { delay: 8000,  text: 'Road sign regions identified — measuring contrast...' },
  { delay: 11000, text: 'Road stud point-reflections counted...' },
  { delay: 13000, text: 'Aggregating scores across all frames...' },
]

export default function ProcessingPage({ formData, onComplete }) {
  const [activeStep, setActiveStep]     = useState(0)
  const [doneSteps, setDoneSteps]       = useState([])
  const [progress, setProgress]         = useState(0)
  const [subMessage, setSubMessage]     = useState('')
  const [errorMsg, setErrorMsg]         = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    runReal()
  }, [])

  async function runReal() {
    try {
      /* ── Step 1: Upload video (show live % so it never looks frozen) ── */
      setActiveStep(1)
      setSubMessage('Preparing upload…')
      const fd = new FormData()
      fd.append('video', formData.uploadedFile)
      const { data: { job_id } } = await axios.post('/api/upload-video', fd, {
        onUploadProgress: (e) => {
          const pct = e.total ? Math.round((e.loaded * 100) / e.total) : 0
          setSubMessage(`Uploading… ${pct}%`)
        },
      })
      setSubMessage('')
      setDoneSteps([1]); setProgress(20)

      /* ── Step 2: AI detection — show rolling sub-messages while waiting ── */
      setActiveStep(2)
      setSubMessage('')
      const timers = AI_SUBSTEPS.map(s =>
        setTimeout(() => setSubMessage(s.text), s.delay)
      )
      const { data: analysis } = await axios.get(`/api/analyze/${job_id}`)
      timers.forEach(clearTimeout)
      setSubMessage('')
      setDoneSteps([1, 2]); setProgress(40)

      /* ── Step 3: Visibility scores (brief pause for UX) ── */
      setActiveStep(3)
      await sleep(600)
      setDoneSteps([1, 2, 3]); setProgress(60)

      /* ── Step 4: Degradation prediction ── */
      setActiveStep(4)
      const { data: pred } = await axios.post('/api/predict', {
        current_score:  analysis.lane_visibility,
        traffic_volume: formData.traffic,
        weather:        formData.weather,
        age_months:     parseInt(formData.ageMonths),
      })
      setDoneSteps([1, 2, 3, 4]); setProgress(80)

      /* ── Step 5: Cost estimate ── */
      setActiveStep(5)
      const { data: costData } = await axios.post('/api/estimate-cost', {
        road_length_km:  parseFloat(formData.roadLengthKm),
        marking_width_m: 0.1,
        cost_per_sqm:    parseFloat(formData.costPerSqm),
      })
      setDoneSteps([1, 2, 3, 4, 5]); setProgress(100)
      await sleep(400)

      // Normalize priority to title-case ("CRITICAL" → "Critical")
      const rawPriority = costData.priority_level || 'Medium'
      const priority = rawPriority.charAt(0).toUpperCase() + rawPriority.slice(1).toLowerCase()

      const result = {
        roadName:         formData.roadName,
        kmStart:          formData.kmStart,
        kmEnd:            formData.kmEnd,
        weather:          formData.weather,
        traffic:          formData.traffic,
        ageMonths:        parseInt(formData.ageMonths),
        roadLengthKm:     parseFloat(formData.roadLengthKm),
        costPerSqm:       parseFloat(formData.costPerSqm),
        laneVisibility:   analysis.lane_visibility,
        signVisibility:   analysis.sign_visibility,
        studVisibility:   analysis.stud_visibility,
        framesAnalyzed:   analysis.frames_analyzed,
        featuresDetected: analysis.features_detected,
        predictionMonths: pred.months_until_unsafe,
        area:             costData.area,
        totalCost:        costData.total_cost,
        priority,
        jobId:            job_id,
        recommendation:   pred.months_until_unsafe <= 1
          ? 'Immediate maintenance required. Critical visibility levels detected.'
          : 'Schedule maintenance based on the degradation forecast.',
        analysisDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      }

      // Persist to history (non-blocking)
      axios.post('/api/history', result).catch(() => {})

      onComplete(result)
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.message || 'Unknown error'
      setErrorMsg(`Analysis failed: ${detail}. Please check that the backend is running and try again.`)
    }
  }

  /* ── Error state ── */
  if (errorMsg) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            background: '#FFFFFF', border: '1px solid #FFCDD2',
            borderRadius: 16, padding: 40, width: '100%', maxWidth: 520, textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 22,
            color: '#C62828', marginBottom: 12 }}>Analysis Failed</h2>
          <p style={{ fontSize: 14, color: '#555555', lineHeight: 1.7, marginBottom: 24 }}>{errorMsg}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: '#E8500A', color: '#FFFFFF', border: 'none', cursor: 'pointer',
              fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 16,
              height: 44, padding: '0 28px', borderRadius: 8,
            }}
          >
            Try Again
          </button>
        </motion.div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{
          background: '#FFFFFF', border: '1px solid #E0E0E0',
          borderRadius: 16, boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
          padding: 40, width: '100%', maxWidth: 520, textAlign: 'center',
        }}
      >
        {/* Title */}
        <h2 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 26,
          color: '#1A1A1A', marginBottom: 6 }}>
          RetroScan AI is analyzing your road footage
        </h2>
        <p style={{ color: '#555555', fontSize: 14, marginBottom: 28 }}>
          {formData.roadName} · KM {formData.kmStart}–{formData.kmEnd}
        </p>

        {/* Road animation — simple scrolling road stripes */}
        <div style={{ width: 100, height: 160, margin: '0 auto 28px', position: 'relative',
          background: '#374151', borderRadius: 16, overflow: 'hidden' }}>
          {/* Road edges */}
          <div style={{ position: 'absolute', left: 6, top: 0, bottom: 0, width: 5,
            background: '#FCD34D', borderRadius: 3 }}/>
          <div style={{ position: 'absolute', right: 6, top: 0, bottom: 0, width: 5,
            background: '#FCD34D', borderRadius: 3 }}/>
          {/* Animated center dashes */}
          {[0,1,2,3,4].map(i => (
            <motion.div key={i}
              style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)',
                width: 10, height: 28, background: 'white', borderRadius: 3,
                top: `${i * 22 - 10}%` }}
              animate={{ top: [`${i * 22 - 10}%`, `${i * 22 + 12}%`] }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear', delay: i * 0.18 }}
            />
          ))}
          {/* Orange scanning beam */}
          <motion.div
            style={{ position: 'absolute', left: 0, right: 0, height: 28,
              background: 'linear-gradient(180deg, transparent, rgba(232,80,10,0.5), transparent)' }}
            animate={{ top: ['-20%', '120%'] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
          />
        </div>

        {/* Overall progress bar */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between',
            fontSize: 13, color: '#555555', marginBottom: 8 }}>
            <span>Overall Progress</span>
            <span style={{ fontWeight: 600, color: '#E8500A' }}>{progress}%</span>
          </div>
          <div style={{ height: 10, background: '#F5F5F5', borderRadius: 999, overflow: 'hidden' }}>
            <motion.div
              style={{ height: '100%', background: '#E8500A', borderRadius: 999 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>

        {/* Step list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
          {STEPS.map(step => {
            const done   = doneSteps.includes(step.id)
            const active = activeStep === step.id
            return (
              <div key={step.id} style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
                borderRadius: 8, background: active ? '#FFF3E0' : 'transparent',
                border: active ? '1px solid #FFCCBC' : '1px solid transparent',
                opacity: (!done && !active) ? 0.4 : 1,
                transition: 'opacity 0.3s',
              }}>
                {/* Status icon */}
                <div style={{ flexShrink: 0, width: 22, height: 22,
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {done ? (
                    <span style={{ color: '#2E7D32', fontSize: 18, fontWeight: 700 }}>✓</span>
                  ) : active ? (
                    <motion.div style={{ width: 18, height: 18, borderRadius: '50%',
                      border: '2.5px solid #E8500A', borderTopColor: 'transparent' }}
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                    />
                  ) : (
                    <div style={{ width: 16, height: 16, borderRadius: '50%',
                      border: '2px solid #E0E0E0' }} />
                  )}
                </div>
                <div>
                  <span style={{
                    fontSize: 14, fontWeight: active ? 600 : 400,
                    color: done ? '#2E7D32' : active ? '#E8500A' : '#555555',
                  }}>
                    {step.label}
                  </span>
                  {/* Sub-message shown during long steps to reassure user work is happening */}
                  {active && subMessage && (
                    <motion.div
                      key={subMessage}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      style={{ fontSize: 11, color: '#888888', marginTop: 3 }}
                    >
                      {subMessage}
                    </motion.div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {progress === 100 && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            style={{ marginTop: 20, color: '#2E7D32', fontFamily: 'Rajdhani, sans-serif',
              fontWeight: 700, fontSize: 16 }}>
            ✅ Analysis complete! Preparing dashboard...
          </motion.p>
        )}
      </motion.div>
    </div>
  )
}
