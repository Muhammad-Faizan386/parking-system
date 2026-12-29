import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'

const COLORS = {
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  text: '#e2e8f0',
  muted: '#94a3b8',
  accent: '#38bdf8',
}

const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]

const formatLabel = (id, period) => {
  const [y, m, d] = id.split('-')
  if (period === 'year') return y
  if (period === 'month') return `${MONTHS[parseInt(m, 10) - 1]} ${y}`
  return `${MONTHS[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

const formatDuration = (minutes) =>
  `${Math.floor(minutes / 60)}h ${minutes % 60}m`

const cellStyle = { padding: 14, textAlign: 'left' }

function Summary() {
  const [period, setPeriod] = useState('day')
  const [rows, setRows] = useState([])

  useEffect(() => {
    fetch(`http://localhost:5001/api/summary/${period}`)
      .then((res) => res.json())
      .then((data) => setRows(Array.isArray(data) ? data : []))
  }, [period])

  const grandTotal = rows.reduce((sum, r) => sum + r.totalFees, 0)

  const tabStyle = (active) => ({
    padding: '10px 24px',
    fontSize: 16,
    fontWeight: 'bold',
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
    marginRight: 10,
    background: active ? COLORS.accent : COLORS.card,
    color: active ? '#0f172a' : COLORS.text,
  })

  return (
    <div
      style={{
        minHeight: '100vh',
        background: COLORS.bg,
        color: COLORS.text,
        padding: 30,
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 25,
        }}
      >
        <h1 style={{ margin: 0, color: COLORS.accent }}>Earnings Summary</h1>
        <Link
          to="/"
          style={{ color: COLORS.accent, fontSize: 18, fontWeight: 'bold' }}
        >
          Back to dashboard
        </Link>
      </div>

      <div style={{ marginBottom: 20 }}>
        <button style={tabStyle(period === 'day')} onClick={() => setPeriod('day')}>
          Daily
        </button>
        <button style={tabStyle(period === 'month')} onClick={() => setPeriod('month')}>
          Monthly
        </button>
        <button style={tabStyle(period === 'year')} onClick={() => setPeriod('year')}>
          Yearly
        </button>
      </div>

      <div
        style={{
          background: COLORS.card,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 12,
          padding: 20,
          marginBottom: 20,
          fontSize: 20,
        }}
      >
        Total earned: <b style={{ color: COLORS.accent }}>${grandTotal.toFixed(2)}</b>
      </div>

      <table
        style={{
          width: '100%',
          tableLayout: 'fixed',
          borderCollapse: 'collapse',
          background: COLORS.card,
          borderRadius: 12,
          overflow: 'hidden',
        }}
      >
        <thead>
          <tr style={{ background: COLORS.border }}>
            <th style={{ ...cellStyle, width: '25%' }}>Date</th>
            <th style={{ ...cellStyle, width: '15%' }}>Cars</th>
            <th style={{ ...cellStyle, width: '30%' }}>Total parked time</th>
            <th style={{ ...cellStyle, width: '30%' }}>Fees collected</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td style={cellStyle} colSpan={4}>
                No data yet.
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={row._id} style={{ borderTop: `1px solid ${COLORS.border}` }}>
              <td style={cellStyle}>{formatLabel(row._id, period)}</td>
              <td style={cellStyle}>{row.cars}</td>
              <td style={cellStyle}>{formatDuration(row.totalMinutes)}</td>
              <td style={cellStyle}>
                <b>${row.totalFees.toFixed(2)}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default Summary
