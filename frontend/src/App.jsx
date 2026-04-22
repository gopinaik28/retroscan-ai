import { useState } from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import UploadPage from './components/UploadPage'
import ProcessingPage from './components/ProcessingPage'
import Dashboard from './components/Dashboard'
import HistoryPage from './components/HistoryPage'

const PAGES = { UPLOAD: 'upload', PROCESSING: 'processing', DASHBOARD: 'dashboard', HISTORY: 'history' }

export default function App() {
  const [page, setPage]         = useState(PAGES.UPLOAD)
  const [formData, setFormData] = useState(null)
  const [results, setResults]   = useState(null)

  function handleStart(data) {
    setFormData(data)
    setPage(PAGES.PROCESSING)
  }

  function handleComplete(res) {
    setResults(res)
    setPage(PAGES.DASHBOARD)
  }

  function handleReset() {
    setFormData(null)
    setResults(null)
    setPage(PAGES.UPLOAD)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FFFFFF', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        onLogoClick={handleReset}
        onHistoryClick={() => setPage(PAGES.HISTORY)}
      />

      <main style={{ flex: 1, maxWidth: 1200, width: '100%', margin: '0 auto', padding: '0 24px' }}>
        {page === PAGES.UPLOAD      && <UploadPage onStart={handleStart} />}
        {page === PAGES.PROCESSING  && <ProcessingPage formData={formData} onComplete={handleComplete} />}
        {page === PAGES.DASHBOARD   && <Dashboard results={results} onReset={handleReset} />}
        {page === PAGES.HISTORY     && <HistoryPage onAnalyzeNew={handleReset} />}
      </main>

      <Footer />
    </div>
  )
}
