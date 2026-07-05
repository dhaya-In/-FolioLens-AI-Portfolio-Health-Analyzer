import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Lightbulb, RefreshCw } from 'lucide-react'

const COLORS = ['#4ade80', '#60a5fa', '#f59e0b', '#f87171', '#a78bfa', '#34d399', '#fb923c', '#e879f9']

const insightIcon = (type) => {
  if (type === 'risk') return <AlertTriangle size={16} color="#f87171" />
  if (type === 'positive') return <CheckCircle size={16} color="#4ade80" />
  return <Lightbulb size={16} color="#f59e0b" />
}

const scoreColor = (score) => score >= 70 ? '#4ade80' : score >= 45 ? '#f59e0b' : '#f87171'

export default function DashboardPage({ report, onReset }) {
  const { holdings, sector_breakdown, metrics, insights } = report

  const sectorData = Object.entries(sector_breakdown).map(([name, value]) => ({ name, value }))

  const holdingsData = [...holdings]
    .sort((a, b) => b.gain_loss_pct - a.gain_loss_pct)
    .map(h => ({
      ticker: h.ticker,
      gain: parseFloat(h.gain_loss_pct?.toFixed(2) ?? 0),
      value: h.current_value?.toFixed(0),
    }))

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Top bar */}
        <div style={styles.topBar}>
          <div style={styles.logo}>Folio<span style={styles.logoAccent}>Lens</span></div>
          <button style={styles.resetBtn} onClick={onReset}>
            <RefreshCw size={14} /> New analysis
          </button>
        </div>

        {/* Score cards */}
        <div style={styles.scoreRow}>
          <ScoreCard
            label="Health score"
            value={`${metrics.health_score}`}
            suffix="/100"
            sub={metrics.health_score >= 70 ? 'Good shape' : metrics.health_score >= 45 ? 'Some risks' : 'Needs attention'}
            color={scoreColor(metrics.health_score)}
          />
          <ScoreCard
            label="Diversification"
            value={`${metrics.diversification_score}`}
            suffix="/100"
            sub={metrics.diversification_score >= 70 ? 'Well spread' : 'Concentrated'}
            color={scoreColor(metrics.diversification_score)}
          />
          <ScoreCard
            label="Portfolio beta"
            value={`${metrics.portfolio_beta}`}
            suffix=""
            sub={`${metrics.portfolio_beta > 1 ? '+' : ''}${((metrics.portfolio_beta - 1) * 100).toFixed(0)}% vs market`}
            color={Math.abs(metrics.portfolio_beta - 1) < 0.2 ? '#4ade80' : '#f59e0b'}
          />
          <ScoreCard
            label="Total value"
            value={`₹${(metrics.total_value / 1000).toFixed(1)}k`}
            suffix=""
            sub={`${metrics.total_gain_loss_pct >= 0 ? '+' : ''}${metrics.total_gain_loss_pct}% overall`}
            color={metrics.total_gain_loss_pct >= 0 ? '#4ade80' : '#f87171'}
          />
        </div>

        {/* Charts row */}
        <div style={styles.chartsRow}>
          {/* Sector pie */}
          <div style={styles.card}>
            <div style={styles.cardTitle}>Sector breakdown</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={sectorData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                  paddingAngle={2} dataKey="value">
                  {sectorData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1a1d27', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0' }}
                  formatter={(v) => [`${v}%`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div style={styles.legend}>
              {sectorData.map((s, i) => (
                <div key={s.name} style={styles.legendRow}>
                  <span style={{ ...styles.legendDot, background: COLORS[i % COLORS.length] }} />
                  <span style={styles.legendName}>{s.name}</span>
                  <span style={styles.legendPct}>{s.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Gain/loss bar chart */}
          <div style={styles.card}>
            <div style={styles.cardTitle}>Performance per holding</div>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={holdingsData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="ticker" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} unit="%" />
                <Tooltip
                  contentStyle={{ background: '#1a1d27', border: '1px solid #334155', borderRadius: 8, color: '#e2e8f0' }}
                  formatter={(v) => [`${v}%`, 'Gain/Loss']}
                />
                <Bar dataKey="gain" radius={[4, 4, 0, 0]}>
                  {holdingsData.map((entry, i) => (
                    <Cell key={i} fill={entry.gain >= 0 ? '#4ade80' : '#f87171'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Holdings table */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>Holdings detail</div>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Ticker', 'Company', 'Qty', 'Avg Price', 'Current', 'Value', 'Gain/Loss', 'Sector'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {holdings.map((h, i) => {
                  const gl = h.gain_loss_pct ?? 0
                  return (
                    <tr key={i} style={i % 2 === 0 ? {} : { background: '#151821' }}>
                      <td style={{ ...styles.td, fontWeight: 600, color: '#f1f5f9' }}>{h.ticker}</td>
                      <td style={styles.td}>{h.company_name || '—'}</td>
                      <td style={styles.td}>{h.quantity}</td>
                      <td style={styles.td}>₹{h.avg_buy_price?.toFixed(2)}</td>
                      <td style={styles.td}>₹{h.current_price?.toFixed(2) ?? '—'}</td>
                      <td style={styles.td}>₹{h.current_value?.toFixed(0)}</td>
                      <td style={{ ...styles.td, color: gl >= 0 ? '#4ade80' : '#f87171', fontWeight: 600 }}>
                        {gl >= 0 ? <TrendingUp size={12} style={{ marginRight: 4 }} /> : <TrendingDown size={12} style={{ marginRight: 4 }} />}
                        {gl >= 0 ? '+' : ''}{gl.toFixed(2)}%
                      </td>
                      <td style={styles.td}>{h.sector || '—'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Insights */}
        <div style={styles.card}>
          <div style={styles.insightHeader}>
            <div style={styles.aiDot} />
            <div style={styles.cardTitle}>AI health insights</div>
          </div>
          <div style={styles.insightsGrid}>
            {insights.map((ins, i) => (
              <div key={i} style={styles.insightCard(ins.insight_type)}>
                <div style={styles.insightTop}>
                  {insightIcon(ins.insight_type)}
                  <span style={styles.insightType}>{ins.insight_type.charAt(0).toUpperCase() + ins.insight_type.slice(1)}</span>
                </div>
                <p style={styles.insightText}>{ins.content}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Concentration warnings */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>Risk flags</div>
          <div style={styles.flagsGrid}>
            <Flag
              label="Top holding"
              value={`${metrics.concentration_top_holding_pct}%`}
              sub={metrics.top_holding_ticker}
              warn={metrics.concentration_top_holding_pct > 25}
            />
            <Flag
              label="Top sector"
              value={`${metrics.concentration_top_sector_pct}%`}
              sub={metrics.top_sector}
              warn={metrics.concentration_top_sector_pct > 40}
            />
            <Flag
              label="Beta"
              value={metrics.portfolio_beta}
              sub={metrics.portfolio_beta > 1.3 ? 'High volatility' : metrics.portfolio_beta < 0.7 ? 'Low volatility' : 'Moderate'}
              warn={metrics.portfolio_beta > 1.3}
            />
          </div>
        </div>

      </div>
    </div>
  )
}

function ScoreCard({ label, value, suffix, sub, color }) {
  return (
    <div style={styles.scoreCard}>
      <div style={styles.scoreLabel}>{label}</div>
      <div style={{ ...styles.scoreValue, color }}>
        {value}<span style={styles.scoreSuffix}>{suffix}</span>
      </div>
      <div style={styles.scoreSub}>{sub}</div>
    </div>
  )
}

function Flag({ label, value, sub, warn }) {
  return (
    <div style={styles.flag(warn)}>
      <div style={styles.flagLabel}>{label}</div>
      <div style={styles.flagValue(warn)}>{value}</div>
      <div style={styles.flagSub}>{sub}</div>
    </div>
  )
}

const styles = {
  page: { minHeight: '100vh', padding: '28px 20px' },
  container: { maxWidth: 1100, margin: '0 auto' },
  topBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  logo: { fontSize: 22, fontWeight: 700, color: '#f1f5f9' },
  logoAccent: { color: '#4ade80' },
  resetBtn: { display: 'flex', alignItems: 'center', gap: 6, background: '#1a1d27', border: '1px solid #334155', color: '#94a3b8', padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 13 },
  scoreRow: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 },
  scoreCard: { background: '#1a1d27', border: '1px solid #1e293b', borderRadius: 12, padding: '16px' },
  scoreLabel: { fontSize: 12, color: '#64748b', marginBottom: 6 },
  scoreValue: { fontSize: 28, fontWeight: 700, lineHeight: 1 },
  scoreSuffix: { fontSize: 14, fontWeight: 400, color: '#475569' },
  scoreSub: { fontSize: 12, color: '#475569', marginTop: 4 },
  chartsRow: { display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 12, marginBottom: 16 },
  card: { background: '#1a1d27', border: '1px solid #1e293b', borderRadius: 12, padding: '20px', marginBottom: 16 },
  cardTitle: { fontSize: 14, fontWeight: 600, color: '#cbd5e1', marginBottom: 14 },
  legend: { marginTop: 12 },
  legendRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 },
  legendDot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  legendName: { fontSize: 12, color: '#94a3b8', flex: 1 },
  legendPct: { fontSize: 12, color: '#64748b' },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: { textAlign: 'left', padding: '10px 12px', color: '#64748b', fontWeight: 500, borderBottom: '1px solid #1e293b', whiteSpace: 'nowrap' },
  td: { padding: '10px 12px', color: '#94a3b8', borderBottom: '1px solid #151821', whiteSpace: 'nowrap', verticalAlign: 'middle', display: 'initial' },
  insightHeader: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 },
  aiDot: { width: 8, height: 8, borderRadius: '50%', background: '#4ade80' },
  insightsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 },
  insightCard: (type) => ({
    padding: 14, borderRadius: 10, border: '1px solid',
    borderColor: type === 'risk' ? '#450a0a' : type === 'positive' ? '#14532d' : '#451a03',
    background: type === 'risk' ? '#1a0a0a' : type === 'positive' ? '#0a1a0e' : '#1a100a',
  }),
  insightTop: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 },
  insightType: { fontSize: 12, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  insightText: { fontSize: 13, color: '#cbd5e1', lineHeight: 1.6 },
  flagsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 },
  flag: (warn) => ({
    padding: '14px', borderRadius: 10,
    background: warn ? '#2a1a0a' : '#151821',
    border: `1px solid ${warn ? '#92400e' : '#1e293b'}`,
  }),
  flagLabel: { fontSize: 12, color: '#64748b', marginBottom: 4 },
  flagValue: (warn) => ({ fontSize: 22, fontWeight: 700, color: warn ? '#fb923c' : '#4ade80', marginBottom: 2 }),
  flagSub: { fontSize: 12, color: '#475569' },
}
