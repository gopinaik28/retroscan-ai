/* NHAI branded top navigation bar */

/* Full NHAI official banner logo.
   Primary: local file saved to /public/nhai-logo.png (always works offline).
   Fallback: text badge if the file hasn't been saved yet. */
function NHAILogo() {
  function handleError(e) {
    // Local file not found — show the text fallback instead
    e.target.style.display = 'none'
    e.target.nextSibling.style.display = 'flex'
  }

  return (
    <div style={{ flexShrink: 0 }}>
      {/* /nhai-logo.png → save the official NHAI banner to frontend/public/nhai-logo.png */}
      <img
        src="/nhai-logo.png"
        alt="National Highways Authority of India"
        onError={handleError}
        style={{ height: 52, width: 'auto', display: 'block' }}
      />
      {/* Text fallback — shown only if image file is missing */}
      <div style={{
        display: 'none', flexDirection: 'column', justifyContent: 'center',
        gap: 1,
      }}>
        <div style={{ fontWeight: 800, fontSize: 13, color: '#1A1A1A', letterSpacing: 0.3 }}>
          National Highways Authority of India
        </div>
        <div style={{ fontSize: 10, color: '#555555' }}>
          Ministry of Road Transport &amp; Highways · Government of India
        </div>
      </div>
    </div>
  )
}

export default function Navbar({ onHistoryClick, onLogoClick }) {
  return (
    <header style={{ background: '#FFFFFF', borderBottom: '1px solid #E0E0E0' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Left: NHAI official logo + divider + RetroScan AI product logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>

          <div onClick={onLogoClick} style={{ cursor: onLogoClick ? 'pointer' : 'default' }}>
            <NHAILogo />
          </div>

          <div style={{ width: 1, height: 40, background: '#E0E0E0', flexShrink: 0 }} />

          <div onClick={onLogoClick}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: onLogoClick ? 'pointer' : 'default' }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#E8500A',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg viewBox="0 0 24 24" fill="none" width={20} height={20} stroke="white" strokeWidth={2.2}>
                <path d="M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: 'Rajdhani, sans-serif', fontWeight: 700, fontSize: 22,
                color: '#1A1A1A', lineHeight: 1.1 }}>
                Retro<span style={{ color: '#E8500A' }}>Scan</span> AI
              </div>
              <div style={{ fontSize: 11, color: '#888888', lineHeight: 1 }}>Road Safety Intelligence</div>
            </div>
          </div>
        </div>

        {/* Right: nav links + hackathon badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>

          {/* All Roads link */}
          {onHistoryClick && (
            <button onClick={onHistoryClick} style={{
              background: 'transparent', border: '1px solid #E0E0E0', borderRadius: 8,
              padding: '6px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              fontFamily: 'Rajdhani, sans-serif', fontWeight: 600, fontSize: 14, color: '#555555',
              transition: 'all 0.18s',
            }}
              onMouseOver={e => { e.currentTarget.style.background = '#FFF3E0'; e.currentTarget.style.borderColor = '#E8500A'; e.currentTarget.style.color = '#E8500A' }}
              onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = '#E0E0E0'; e.currentTarget.style.color = '#555555' }}
            >
              🗺️ All Roads
            </button>
          )}

          <div style={{ background: '#FFF3E0', border: '1px solid #FFCCBC', borderRadius: 20,
            padding: '5px 14px', fontSize: 12, fontFamily: 'Rajdhani, sans-serif',
            fontWeight: 600, color: '#E8500A', whiteSpace: 'nowrap' }}>
            NHAI Innovation Hackathon 2026
          </div>
        </div>
      </div>
    </header>
  )
}
