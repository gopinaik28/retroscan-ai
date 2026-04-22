/* Footer shown at the bottom of every page */
export default function Footer() {
  return (
    <footer style={{
      background: '#F5F5F5',
      borderTop: '1px solid #E0E0E0',
      padding: '16px 24px',
      textAlign: 'center',
      marginTop: 48,
    }}>
      <p style={{ fontSize: 12, color: '#888888', lineHeight: 1.7 }}>
        RetroScan AI — Built for NHAI 6th Innovation Hackathon 2026.
        Analysis powered by computer vision and degradation modeling.
        <br />
        For official use, validate results with field retroreflectometer inspection per IRC:35 standards.
      </p>
    </footer>
  )
}
