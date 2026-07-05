import { useState, useCallback } from 'react'
import { Upload, TrendingUp, Shield, Brain } from 'lucide-react'
import { uploadCSV } from '../services/api'

export default function UploadPage({ onUploaded }) {
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handle = useCallback(async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please upload a .csv file.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await uploadCSV(file)
      onUploaded(file, result)
    } catch (e) {
      setError(e.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [onUploaded])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    handle(e.dataTransfer.files[0])
  }, [handle])

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>Folio<span style={styles.logoAccent}>Lens</span></div>
          <p style={styles.tagline}>Upload your portfolio CSV. Get an instant health report.</p>
        </div>

        {/* Features row */}
        <div style={styles.features}>
          {[
            { icon: <TrendingUp size={18} />, label: 'Live prices' },
            { icon: <Shield size={18} />, label: 'Risk analysis' },
            { icon: <Brain size={18} />, label: 'AI insights' },
          ].map(f => (
            <div key={f.label} style={styles.feature}>
              <span style={styles.featureIcon}>{f.icon}</span>
              <span style={styles.featureLabel}>{f.label}</span>
            </div>
          ))}
        </div>

        {/* Drop zone */}
        <div
          style={{ ...styles.dropzone, ...(dragging ? styles.dropzoneActive : {}) }}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          {loading ? (
            <div style={styles.loadingWrap}>
              <div style={styles.spinner} />
              <p style={styles.loadingText}>Reading your portfolio…</p>
            </div>
          ) : (
            <>
              <Upload size={36} color="#4ade80" style={{ marginBottom: 16 }} />
              <p style={styles.dropTitle}>Drop your portfolio CSV here</p>
              <p style={styles.dropSub}>or</p>
              <label style={styles.browseBtn}>
                Browse file
                <input type="file" accept=".csv" style={{ display: 'none' }}
                  onChange={e => handle(e.target.files[0])} />
              </label>
              <p style={styles.dropHint}>Supports Zerodha, Groww, Upstox exports and custom CSVs</p>
            </>
          )}
        </div>

        {error && <div style={styles.error}>{error}</div>}

        {/* Sample CSV hint */}
        <p style={styles.hint}>
          Need a sample? Your CSV needs at least 3 columns: stock symbol, quantity, and average buy price.
        </p>
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
  container: { width: '100%', maxWidth: 520 },
  header: { textAlign: 'center', marginBottom: 32 },
  logo: { fontSize: 32, fontWeight: 700, color: '#f1f5f9', marginBottom: 8 },
  logoAccent: { color: '#4ade80' },
  tagline: { color: '#94a3b8', fontSize: 16 },
  features: { display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 28 },
  feature: { display: 'flex', alignItems: 'center', gap: 6 },
  featureIcon: { color: '#4ade80' },
  featureLabel: { color: '#94a3b8', fontSize: 14 },
  dropzone: {
    border: '2px dashed #334155', borderRadius: 16, padding: '48px 32px',
    textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s, background 0.2s',
    background: '#1a1d27',
  },
  dropzoneActive: { borderColor: '#4ade80', background: '#1a2a1a' },
  dropTitle: { fontSize: 18, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 },
  dropSub: { color: '#64748b', marginBottom: 12 },
  browseBtn: {
    display: 'inline-block', background: '#4ade80', color: '#0f1117',
    fontWeight: 600, padding: '10px 24px', borderRadius: 8, cursor: 'pointer',
    fontSize: 14, marginBottom: 16,
  },
  dropHint: { color: '#475569', fontSize: 13 },
  loadingWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
  spinner: {
    width: 36, height: 36, border: '3px solid #334155',
    borderTop: '3px solid #4ade80', borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: { color: '#94a3b8', fontSize: 15 },
  error: { marginTop: 16, padding: '12px 16px', background: '#2d1a1a', border: '1px solid #ef4444', borderRadius: 8, color: '#fca5a5', fontSize: 14 },
  hint: { marginTop: 20, textAlign: 'center', color: '#475569', fontSize: 13 },
}
