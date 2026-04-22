import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion } from 'framer-motion'

const WEATHER_OPTIONS = [
  { value: 'day',   label: '☀️  Day — Clear' },
  { value: 'night', label: '🌙  Night — No streetlight' },
  { value: 'rain',  label: '🌧️  Rainy — Low visibility' },
  { value: 'fog',   label: '🌫️  Foggy — Reduced visibility' },
]

const TRAFFIC_OPTIONS = [
  { value: 'low',    label: 'Low  (< 5,000 vehicles/day)' },
  { value: 'medium', label: 'Medium  (5,000–20,000 vehicles/day)' },
  { value: 'high',   label: 'High  (> 20,000 vehicles/day)' },
]

/* Reusable label + input wrapper */
function Field({ label, error, hint, children }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 13, color: '#555555', marginBottom: 6, fontWeight: 500 }}>
        {label}
      </label>
      {children}
      {error && <p style={{ color: '#C62828', fontSize: 12, marginTop: 4 }}>{error}</p>}
      {hint && !error && <p style={{ color: '#888888', fontSize: 11, marginTop: 3 }}>{hint}</p>}
    </div>
  )
}

export default function UploadPage({ onStart }) {
  const [uploadedFile, setUploadedFile] = useState(null)
  const [form, setForm] = useState({
    roadName: '', kmStart: '', kmEnd: '',
    weather: 'day', traffic: 'medium',
    ageMonths: '12', costPerSqm: '200',
  })
  const [errors, setErrors] = useState({})

  /* Auto-calculate road length from KM markers — no separate input needed */
  const kmStart = parseFloat(form.kmStart)
  const kmEnd   = parseFloat(form.kmEnd)
  const roadLengthKm = (!isNaN(kmStart) && !isNaN(kmEnd) && kmEnd > kmStart)
    ? parseFloat((kmEnd - kmStart).toFixed(2))
    : null

  /* Handle drag-and-drop video upload */
  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) setUploadedFile(accepted[0])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'video/*': ['.mp4', '.mov', '.avi', '.mkv'] },
    maxFiles: 1,
    maxSize: 500 * 1024 * 1024,
  })

  function onChange(e) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    if (errors[e.target.name]) setErrors(p => ({ ...p, [e.target.name]: '' }))
  }

  function validate() {
    const e = {}
    if (!form.roadName.trim())                        e.roadName   = 'Road name is required'
    if (!form.kmStart)                                e.kmStart    = 'Required'
    if (!form.kmEnd)                                  e.kmEnd      = 'Required'
    if (roadLengthKm === null)                        e.kmEnd      = 'KM End must be greater than KM Start'
    if (!form.ageMonths  || isNaN(form.ageMonths))    e.ageMonths  = 'Enter a valid number'
    if (!form.costPerSqm || isNaN(form.costPerSqm))   e.costPerSqm = 'Enter a valid number'
    if (!uploadedFile)                                e.video      = 'Please upload a road video to continue'
    return e
  }

  function handleSubmit(e) {
    e.preventDefault()
    const v = validate()
    if (Object.keys(v).length > 0) { setErrors(v); return }
    onStart({ ...form, roadLengthKm, uploadedFile })
  }

  const inputStyle = (err) => ({
    width: '100%', background: '#FFFFFF', fontSize: 14,
    border: `1px solid ${err ? '#C62828' : '#E0E0E0'}`,
    borderRadius: 8, padding: '10px 14px',
    color: '#1A1A1A', outline: 'none', fontFamily: 'Inter, sans-serif',
    transition: 'border-color 0.2s',
  })

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 0 64px' }}>

      {/* ── Hero ── */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: 'center', marginBottom: 40 }}>
        <h1 style={{ fontFamily: 'Rajdhani, sans-serif', fontSize: 42, fontWeight: 700,
          color: '#1A1A1A', marginBottom: 10, lineHeight: 1.15 }}>
          Road Safety <span style={{ color: '#E8500A' }}>Intelligence</span>
        </h1>
        <p style={{ color: '#555555', fontSize: 16, maxWidth: 560, margin: '0 auto 20px', lineHeight: 1.7 }}>
          Upload dashcam footage from any Indian highway. Our AI detects lane markings,
          road signs, and studs — then predicts degradation and estimates repair costs.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 28, flexWrap: 'wrap', fontSize: 14, color: '#555555' }}>
          {['Works in night / rain / fog', 'Any dashcam or phone video', 'Instant cost estimates'].map(t => (
            <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#E8500A', display: 'inline-block', flexShrink: 0 }}/>
              {t}
            </span>
          ))}
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* ── Video Upload ── */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)', padding: 24 }}>

          <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 17,
            color: '#1A1A1A', marginBottom: 14 }}>Upload Road Video</div>

          <div {...getRootProps()} style={{
            border: `2px dashed ${isDragActive ? '#E8500A' : uploadedFile ? '#2E7D32' : '#FFCCBC'}`,
            borderRadius: 10,
            background: isDragActive ? '#FFF3E0' : uploadedFile ? '#F5FFF5' : '#FFF8F0',
            padding: '40px 24px', textAlign: 'center', cursor: 'pointer',
            transition: 'all 0.2s',
          }}>
            <input {...getInputProps()} />
            {uploadedFile ? (
              <>
                <div style={{ fontSize: 40, marginBottom: 8 }}>🎬</div>
                <p style={{ fontWeight: 600, color: '#2E7D32', fontSize: 15 }}>{uploadedFile.name}</p>
                <p style={{ color: '#555555', fontSize: 13, marginTop: 4 }}>
                  {(uploadedFile.size / (1024 * 1024)).toFixed(1)} MB — Click to replace
                </p>
              </>
            ) : (
              <>
                <div style={{ fontSize: 44, marginBottom: 10 }}>📹</div>
                <p style={{ fontWeight: 600, color: '#1A1A1A', fontSize: 16 }}>
                  {isDragActive ? 'Drop the video here...' : 'Drag & drop road video here'}
                </p>
                <p style={{ color: '#555555', fontSize: 13, marginTop: 6 }}>MP4, MOV, AVI, MKV — Max 500 MB</p>
                <p style={{ color: '#888888', fontSize: 12, marginTop: 8 }}>
                  Dashcam footage, phone recording, or downloaded highway video
                </p>
              </>
            )}
          </div>
          {errors.video && <p style={{ color: '#C62828', fontSize: 13, marginTop: 8 }}>{errors.video}</p>}
        </motion.section>

        {/* ── Road Details Form ── */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)', padding: 24 }}>

          <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 17,
            color: '#1A1A1A', marginBottom: 20 }}>Road Details</div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>

            <div style={{ gridColumn: 'span 2' }}>
              <Field label="Road / National Highway Number *" error={errors.roadName}>
                <input name="roadName" value={form.roadName} onChange={onChange}
                  placeholder="e.g. NH-48, Delhi–Jaipur Expressway"
                  style={inputStyle(errors.roadName)}
                  onFocus={e => e.target.style.border = '2px solid #E8500A'}
                  onBlur={e => e.target.style.border = `1px solid ${errors.roadName ? '#C62828' : '#E0E0E0'}`} />
              </Field>
            </div>

            <Field label="Weather Condition *">
              <select name="weather" value={form.weather} onChange={onChange}
                style={{ ...inputStyle(false), cursor: 'pointer' }}>
                {WEATHER_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>

            <Field label="KM Marker — Start *" error={errors.kmStart}>
              <input type="number" name="kmStart" value={form.kmStart} onChange={onChange}
                placeholder="e.g. 20" style={inputStyle(errors.kmStart)}
                onFocus={e => e.target.style.border = '2px solid #E8500A'}
                onBlur={e => e.target.style.border = `1px solid ${errors.kmStart ? '#C62828' : '#E0E0E0'}`} />
            </Field>

            <Field label="KM Marker — End *" error={errors.kmEnd}>
              <input type="number" name="kmEnd" value={form.kmEnd} onChange={onChange}
                placeholder="e.g. 22" style={inputStyle(errors.kmEnd)}
                onFocus={e => e.target.style.border = '2px solid #E8500A'}
                onBlur={e => e.target.style.border = `1px solid ${errors.kmEnd ? '#C62828' : '#E0E0E0'}`} />
            </Field>

            <Field label="Traffic Volume *">
              <select name="traffic" value={form.traffic} onChange={onChange}
                style={{ ...inputStyle(false), cursor: 'pointer' }}>
                {TRAFFIC_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>

            <Field label="Age of Current Markings (months) *" error={errors.ageMonths}>
              <input type="number" name="ageMonths" value={form.ageMonths} onChange={onChange}
                placeholder="e.g. 12" min="0" max="120" style={inputStyle(errors.ageMonths)}
                onFocus={e => e.target.style.border = '2px solid #E8500A'}
                onBlur={e => e.target.style.border = `1px solid ${errors.ageMonths ? '#C62828' : '#E0E0E0'}`} />
            </Field>

            {/* Road length — auto-calculated, not a manual input */}
            <Field label="Road Stretch Length (km)" hint="Auto-calculated from KM markers above">
              <div style={{
                ...inputStyle(false),
                background: '#F5F5F5', cursor: 'default', userSelect: 'none',
                color: roadLengthKm !== null ? '#E8500A' : '#888888',
                fontWeight: roadLengthKm !== null ? 700 : 400,
                fontFamily: 'Rajdhani, sans-serif',
                fontSize: roadLengthKm !== null ? 16 : 14,
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                {roadLengthKm !== null
                  ? <><span>📏</span>{roadLengthKm} km &nbsp;<span style={{ fontSize: 12, color: '#888888', fontWeight: 400 }}>({form.kmEnd} − {form.kmStart})</span></>
                  : 'Enter KM Start and End above'}
              </div>
            </Field>

            <Field label="Repaint Cost per sq.m (₹) *" error={errors.costPerSqm} hint="Standard NHAI rate: ₹150–250/sq.m">
              <input type="number" name="costPerSqm" value={form.costPerSqm} onChange={onChange}
                placeholder="200" min="50" style={inputStyle(errors.costPerSqm)}
                onFocus={e => e.target.style.border = '2px solid #E8500A'}
                onBlur={e => e.target.style.border = `1px solid ${errors.costPerSqm ? '#C62828' : '#E0E0E0'}`} />
            </Field>
          </div>
        </motion.section>

        {/* ── Submit ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
          <button type="submit" style={{
            background: '#E8500A', color: '#FFFFFF',
            fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 17,
            height: 52, borderRadius: 10, border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            boxShadow: '0 2px 8px rgba(232,80,10,0.3)', transition: 'background 0.2s',
          }}
            onMouseOver={e => e.currentTarget.style.background = '#C23D05'}
            onMouseOut={e => e.currentTarget.style.background = '#E8500A'}
          >
            🔍 &nbsp;Analyze Road
          </button>
          <p style={{ textAlign: 'center', fontSize: 13, color: '#888888' }}>
            {uploadedFile
              ? `📊 Ready — analysis takes 30–60 seconds depending on video length`
              : 'Upload a road video to continue'}
          </p>
        </motion.div>
      </form>
    </div>
  )
}
