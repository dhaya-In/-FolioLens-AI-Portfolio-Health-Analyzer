import { useState } from 'react'
import { ArrowLeft, CheckCircle, AlertCircle, Loader } from 'lucide-react'
import { analyzePortfolio } from '../services/api'

const FIELDS = [
  { key: 'ticker', label: 'Stock symbol column', desc: 'e.g. RELIANCE, TCS, AAPL' },
  { key: 'quantity', label: 'Quantity column', desc: 'Number of shares held' },
  { key: 'avg_price', label: 'Average buy price column', desc: 'Price paid per share' },
]

export default function ConfirmPage({ file, uploadResult, onAnalyzed, onBack }) {
  const { mapping, preview_rows, row_count } = uploadResult
  const [confirmedMapping, setConfirmedMapping] = useState({ ...mapping })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const allMapped = FIELDS.every(f => confirmedMapping[f.key])

  const handleAnalyze = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await analyzePortfolio(file, confirmedMapping)
      onAnalyzed(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Analysis failed. Please check your column mapping.')
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <button style={styles.back} onClick={onBack}>
          <ArrowLeft size={16} /> Back
        </button>

        <div style={styles.logo}>Folio<span style={styles.logoAccent}>Lens</span></div>

        {/* Confidence badge */}
        <div style={styles.badge(mapping.confidence)}>
          {mapping.confidence === 'high'
            ? <><CheckCircle size={15} /> Columns detected automatically</>
            : <><AlertCircle size={15} /> Please verify the column mapping below</>}
        </div>

        {/* Column mapping controls */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Column mapping</h2>
          <p style={styles.cardSub}>
            We detected {row_count - 1} holdings in <strong style={{ color: '#f1f5f9' }}>{file.name}</strong>.
            Confirm which columns contain what.
          </p>

          {FIELDS.map(field => (
            <div key={field.key} style={styles.fieldRow}>
              <div>
                <div style={styles.fieldLabel}>{field.label}</div>
                <div style={styles.fieldDesc}>{field.desc}</div>
              </div>
              <select
                value={confirmedMapping[field.key] || ''}
                onChange={e => setConfirmedMapping(m => ({ ...m, [field.key]: e.target.value }))}
                style={styles.select}
              >
                <option value="">— select column —</option>
                {mapping.raw_columns.map(col => (
                  <option key={col} value={col}>{col}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Preview table */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>Preview (first 5 rows)</h2>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {mapping.raw_columns.map(col => (
                    <th key={col} style={styles.th}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview_rows.map((row, i) => (
                  <tr key={i}>
                    {mapping.raw_columns.map(col => (
                      <td key={col} style={styles.td}>{row[col] ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <button
          style={styles.analyzeBtn(allMapped && !loading)}
          onClick={handleAnalyze}
          disabled={!allMapped || loading}
        >
          {loading ? <><Loader size={16} style={{ animation: 'spin 0.8s linear infinite' }} /> Analyzing portfolio…</> : 'Analyze my portfolio →'}
        </button>

        {!allMapped && (
          <p style={styles.hint}>Please map all three columns above before continuing.</p>
        )}
      </div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', padding: '32px 24px' },
  container: { maxWidth: 640, margin: '0 auto' },
  back: { display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 14, marginBottom: 20 },
  logo: { fontSize: 24, fontWeight: 700, color: '#f1f5f9', marginBottom: 16 },
  logoAccent: { color: '#4ade80' },
  badge: (confidence) => ({
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '6px 12px', borderRadius: 20, fontSize: 13, marginBottom: 20,
    background: confidence === 'high' ? '#1a2a1a' : '#2a1f10',
    color: confidence === 'high' ? '#4ade80' : '#fb923c',
    border: `1px solid ${confidence === 'high' ? '#166534' : '#92400e'}`,
  }),
  card: { background: '#1a1d27', border: '1px solid #1e293b', borderRadius: 12, padding: '20px', marginBottom: 16 },
  cardTitle: { fontSize: 15, fontWeight: 600, color: '#f1f5f9', marginBottom: 6 },
  cardSub: { color: '#64748b', fontSize: 13, marginBottom: 16 },
  fieldRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #1e293b' },
  fieldLabel: { fontSize: 14, color: '#cbd5e1', fontWeight: 500 },
  fieldDesc: { fontSize: 12, color: '#475569', marginTop: 2 },
  select: { background: '#0f1117', border: '1px solid #334155', color: '#e2e8f0', borderRadius: 8, padding: '8px 12px', fontSize: 13, cursor: 'pointer', minWidth: 180 },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '8px 12px', color: '#64748b', fontWeight: 500, borderBottom: '1px solid #1e293b', whiteSpace: 'nowrap' },
  td: { padding: '8px 12px', color: '#cbd5e1', borderBottom: '1px solid #1e293b' },
  analyzeBtn: (enabled) => ({
    width: '100%', padding: '14px', borderRadius: 10, border: 'none',
    background: enabled ? '#4ade80' : '#1e293b',
    color: enabled ? '#0f1117' : '#475569',
    fontWeight: 700, fontSize: 15, cursor: enabled ? 'pointer' : 'not-allowed',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    transition: 'background 0.2s',
  }),
  error: { margin: '12px 0', padding: '12px 16px', background: '#2d1a1a', border: '1px solid #ef4444', borderRadius: 8, color: '#fca5a5', fontSize: 14 },
  hint: { textAlign: 'center', color: '#475569', fontSize: 13, marginTop: 10 },
}
