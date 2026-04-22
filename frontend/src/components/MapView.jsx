import 'leaflet/dist/leaflet.css'
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup } from 'react-leaflet'
import { motion } from 'framer-motion'

/* Lookup table for major Indian National Highways.
   Format: [base_lat, base_lng, lat_per_km, lng_per_km]
   The per-km values define the road's direction so we can
   place the exact KM start→end stretch on the map. */
const NH_ROUTES = {
  '1':  [28.704, 77.102,  0.0085, -0.0110],  // Delhi → Amritsar (NW)
  '2':  [28.613, 77.209, -0.0010,  0.0120],  // Delhi → Kolkata (E)
  '19': [28.613, 77.209, -0.0010,  0.0120],
  '8':  [28.535, 77.391, -0.0090,  0.0010],  // Delhi → Mumbai / Chennai
  '48': [28.535, 77.391, -0.0090,  0.0010],
  '44': [28.704, 77.102, -0.0090,  0.0000],  // Srinagar → Kanyakumari (S)
  '58': [28.669, 77.422,  0.0090,  0.0080],  // Delhi → Haridwar (NE)
  '24': [28.613, 77.290,  0.0000,  0.0120],  // Delhi → Lucknow (E)
  '9':  [28.613, 77.290,  0.0000,  0.0120],
  '7':  [25.317, 82.974, -0.0090,  0.0000],  // Varanasi → Kanyakumari (S)
  '3':  [27.177, 78.008, -0.0090,  0.0010],  // Agra → Mumbai
  '52': [27.177, 78.008, -0.0090,  0.0010],
  '6':  [19.076, 72.877, -0.0010,  0.0120],  // Mumbai → Kolkata (E)
  '53': [19.076, 72.877, -0.0010,  0.0120],
  '4':  [28.613, 77.209, -0.0085,  0.0040],  // Delhi → Chennai (SE)
  '5':  [20.296, 85.825,  0.0050,  0.0090],
  '10': [28.704, 77.102,  0.0090, -0.0080],  // Delhi → Fazilka (NW)
  '11': [26.917, 75.847, -0.0040, -0.0090],  // Agra → Bikaner
  '12': [26.210, 77.983, -0.0020, -0.0100],
  '16': [20.296, 85.825, -0.0010,  0.0120],  // Cuttack → Kolkata
  '27': [25.317, 82.974,  0.0050,  0.0100],  // Varanasi → Patna
  '28': [26.850, 80.949,  0.0090,  0.0050],  // Lucknow → Gorakhpur
  '30': [24.549, 81.303, -0.0050,  0.0090],
  '32': [23.344, 85.309, -0.0010, -0.0090],
  '33': [26.101, 91.736, -0.0010,  0.0090],  // Guwahati (NE India)
  '66': [14.682, 74.005, -0.0090,  0.0010],  // Panaji → Kanyakumari
  '69': [20.000, 77.000, -0.0085,  0.0010],  // Nagpur area
}

function resolveCoords(roadName, kmStart, kmEnd) {
  const match = roadName.match(/NH[\s\-]?(\d+)/i) || roadName.match(/(\d+)/)
  const nhNum  = match ? match[1] : null
  const route  = nhNum ? NH_ROUTES[nhNum] : null

  if (!route) {
    return { start: [20.5, 78.9], end: [20.5, 79.4], center: [20.5, 78.96], zoom: 5, found: false }
  }

  const [bLat, bLng, dLat, dLng] = route
  const km0 = parseFloat(kmStart) || 0
  const km1 = parseFloat(kmEnd)   || km0 + 2

  const sLat = bLat + km0 * dLat,  sLng = bLng + km0 * dLng
  const eLat = bLat + km1 * dLat,  eLng = bLng + km1 * dLng

  return {
    start:  [sLat, sLng],
    end:    [eLat, eLng],
    center: [(sLat + eLat) / 2, (sLng + eLng) / 2],
    zoom: 14,
    found: true,
  }
}

function healthColor(score) {
  if (score <= 40) return '#C62828'
  if (score <= 65) return '#E65100'
  return '#2E7D32'
}

export default function MapView({ results }) {
  const overall = Math.round(
    results.laneVisibility * 0.45 +
    results.signVisibility * 0.30 +
    results.studVisibility * 0.25
  )
  const color  = healthColor(overall)
  const coords = resolveCoords(results.roadName, results.kmStart, results.kmEnd)

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
      style={{ background: '#FFFFFF', border: '1px solid #E0E0E0', borderRadius: 12,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)', overflow: 'hidden' }}
    >
      {/* Card header */}
      <div style={{ padding: '14px 20px', borderBottom: '1px solid #F0F0F0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 20, color: '#1A1A1A' }}>
          📍 Road Location Map
        </h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 13, color: '#555555' }}>
            KM {results.kmStart}–{results.kmEnd} · {results.roadLengthKm} km stretch
          </span>
          <span style={{
            background: `${color}18`, color, border: `1px solid ${color}40`,
            borderRadius: 20, padding: '3px 12px', fontSize: 12,
            fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
          }}>
            Health {overall}%
          </span>
        </div>
      </div>

      <MapContainer
        center={coords.center}
        zoom={coords.zoom}
        style={{ height: 320, width: '100%' }}
        scrollWheelZoom={false}
      >
        {/* ESRI World Imagery — free satellite tiles, no API key needed */}
        <TileLayer
          attribution='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />
        {/* Road name overlay so streets are still labelled on satellite */}
        <TileLayer
          attribution=''
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
          opacity={0.6}
        />

        {coords.found && (
          <>
            {/* Colored polyline — health of the road stretch */}
            <Polyline positions={[coords.start, coords.end]} color={color} weight={7} opacity={0.85} />

            {/* KM Start marker */}
            <CircleMarker center={coords.start} radius={9}
              fillColor="#E8500A" color="#FFFFFF" weight={2} fillOpacity={1}>
              <Popup>
                <b>KM {results.kmStart}</b> — Start point
              </Popup>
            </CircleMarker>

            {/* KM End marker — colored by health */}
            <CircleMarker center={coords.end} radius={9}
              fillColor={color} color="#FFFFFF" weight={2} fillOpacity={1}>
              <Popup>
                <div style={{ fontSize: 13, lineHeight: 1.6 }}>
                  <b>KM {results.kmEnd}</b> — End point<br/>
                  <b style={{ color }}>Overall: {overall}%</b><br/>
                  Lane {results.laneVisibility}% · Sign {results.signVisibility}% · Stud {results.studVisibility}%
                </div>
              </Popup>
            </CircleMarker>
          </>
        )}
      </MapContainer>

      {!coords.found && (
        <div style={{ padding: '10px 20px', background: '#FFF8F0', fontSize: 13, color: '#888888' }}>
          Tip: Include "NH-48" in the road name to auto-place the stretch on the map.
        </div>
      )}
    </motion.div>
  )
}
