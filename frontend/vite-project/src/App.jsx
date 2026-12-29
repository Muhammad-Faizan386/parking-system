import { useState, useEffect } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import Summary from './Summary.jsx'

const API = 'http://localhost:5001/api/slots'
const LOGS_API = 'http://localhost:5001/api/logs'

const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]

const formatTime = (d) => {
  const date = new Date(d)
  const showYear = date.getFullYear() !== new Date().getFullYear()
  const day = `${MONTHS[date.getMonth()]} ${date.getDate()}${
    showYear ? `, ${date.getFullYear()}` : ''
  }`
  const time = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
  return `${day}, ${time}`
}

const formatPlate = (raw) => {
  const upper = raw.toUpperCase()
  const letters = upper.replace(/[^A-Z]/g, '').slice(0, 3)
  const afterLetters = upper.replace(/[^A-Z0-9]/g, '').slice(letters.length)
  const digits = afterLetters.replace(/[^0-9]/g, '').slice(0, 4)
  if (letters.length === 3) {
    return digits.length > 0 || raw.endsWith(' ') || raw.length > 3
      ? `${letters} ${digits}`
      : `${letters} `
  }
  return letters
}

const isToday = (d) => {
  const a = new Date(d)
  const b = new Date()
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  )
}

const parkedFor = (parkedAt, now) => {
  const totalSeconds = Math.max(0, Math.floor((now - new Date(parkedAt)) / 1000))
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${h}h ${m}m ${s}s`
}

const parseNumbers = (text) =>
  text
    .split(/[\s,]+/)
    .map((n) => parseInt(n, 10))
    .filter((n) => !isNaN(n))

const COLORS = {
  bg: '#0f172a',
  card: '#1e293b',
  border: '#334155',
  text: '#e2e8f0',
  muted: '#94a3b8',
  green: '#16a34a',
  red: '#dc2626',
  gray: '#475569',
  accent: '#38bdf8',
}

const BoxLabel = ({ text }) => (
  <span
    style={{
      display: 'inline-block',
      border: '3px solid black',
      borderRadius: 6,
      padding: '2px 10px',
      fontWeight: 'bold',
      fontSize: 18,
      background: 'white',
      color: 'black',
    }}
  >
    {text}
  </span>
)

const StatCard = ({ label, value, color }) => (
  <div
    style={{
      flex: 1,
      background: COLORS.card,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 12,
      padding: 20,
      textAlign: 'center',
    }}
  >
    <div style={{ color: COLORS.muted, fontSize: 14, marginBottom: 6 }}>
      {label}
    </div>
    <div style={{ fontSize: 36, fontWeight: 'bold', color }}>{value}</div>
  </div>
)

const buttonStyle = {
  padding: '10px 20px',
  fontSize: 16,
  borderRadius: 8,
  border: 'none',
  background: COLORS.accent,
  color: '#0f172a',
  fontWeight: 'bold',
  cursor: 'pointer',
}

const inputStyle = {
  padding: 10,
  fontSize: 16,
  width: 250,
  borderRadius: 8,
  border: `1px solid ${COLORS.border}`,
  background: COLORS.card,
  color: COLORS.text,
}

function Dashboard() {
  const [slots, setSlots] = useState([])
  const [logs, setLogs] = useState([])
  const [closeInput, setCloseInput] = useState('')
  const [message, setMessage] = useState(null)
  const [plateSlot, setPlateSlot] = useState(null)
  const [plateInput, setPlateInput] = useState('')
  const [now, setNow] = useState(new Date())

  const loadSlots = () => {
    fetch(API)
      .then((res) => res.json())
      .then((data) => setSlots(data))
  }

  const loadLogs = () => {
    fetch(LOGS_API)
      .then((res) => res.json())
      .then((data) => setLogs(data))
  }

  useEffect(() => {
    loadSlots()
    loadLogs()
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const addSlot = () => {
    const highest = slots.length > 0 ? Math.max(...slots.map((s) => s.number)) : 0
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number: highest + 1 }),
    }).then(() => loadSlots())
  }

  const handleSlotClick = (slot) => {
    if (slot.isClosed) return
    if (!slot.isOccupied) {
      setPlateInput('')
      setPlateSlot(slot)
    } else {
      fetch(`${API}/${slot._id}/leave`, { method: 'PATCH' })
        .then((res) => res.json())
        .then((log) => {
          setMessage(log)
          loadSlots()
          loadLogs()
        })
    }
  }

  const handlePlateChange = (e) => {
    const value = e.target.value
    const isBackspace = value.length < plateInput.length
    if (isBackspace) {
      setPlateInput(value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''))
    } else {
      setPlateInput(formatPlate(value))
    }
  }

  const plateIsValid = /^[A-Z]{3} [0-9]{1,4}$/.test(plateInput)

  const confirmPark = () => {
    if (!plateIsValid) return
    fetch(`${API}/${plateSlot._id}/park`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plateNumber: plateInput }),
    }).then(() => {
      setMessage(null)
      setPlateSlot(null)
      setPlateInput('')
      loadSlots()
    })
  }

  const setClosed = (closed) => {
    const numbers = parseNumbers(closeInput)
    if (numbers.length === 0) return

    fetch(`${API}/closed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numbers, closed }),
    }).then(() => {
      setCloseInput('')
      loadSlots()
    })
  }

  const closedCount = slots.filter((s) => s.isClosed).length
  const occupiedCount = slots.filter((s) => s.isOccupied).length
  const vacantCount = slots.length - occupiedCount - closedCount
  const todayEarnings = logs
    .filter((l) => isToday(l.departureTime))
    .reduce((sum, l) => sum + l.fee, 0)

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
        <h1 style={{ margin: 0, color: COLORS.accent }}>Smart Parking System</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
          <Link
            to="/summary"
            style={{ ...buttonStyle, textDecoration: 'none' }}
          >
            Earnings summary
          </Link>
          <div style={{ textAlign: 'right', color: COLORS.muted }}>
            <div style={{ fontSize: 24, color: COLORS.text, fontWeight: 'bold' }}>
              {now.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
                hour12: true,
              })}
            </div>
            <div>
              {MONTHS[now.getMonth()]} {now.getDate()}, {now.getFullYear()}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20, marginBottom: 30 }}>
        <StatCard label="Total slots" value={slots.length} color={COLORS.text} />
        <StatCard label="Occupied" value={occupiedCount} color={COLORS.red} />
        <StatCard label="Vacant" value={vacantCount} color={COLORS.green} />
        <StatCard label="Closed" value={closedCount} color={COLORS.muted} />
        <StatCard
          label="Today's earnings"
          value={`$${todayEarnings.toFixed(2)}`}
          color={COLORS.accent}
        />
      </div>

      <div style={{ display: 'flex', gap: 40 }}>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ marginBottom: 20 }}>
            <button
              onClick={addSlot}
              style={{ ...buttonStyle, marginRight: 30 }}
            >
              Add slot
            </button>
            <input
              value={closeInput}
              onChange={(e) => setCloseInput(e.target.value)}
              placeholder="Close or reopen slots, e.g. 3, 5"
              style={inputStyle}
            />
            <button
              onClick={() => setClosed(true)}
              style={{ ...buttonStyle, marginLeft: 10 }}
            >
              Close
            </button>
            <button
              onClick={() => setClosed(false)}
              style={{ ...buttonStyle, marginLeft: 10 }}
            >
              Reopen
            </button>
          </div>

          {message && (
            <div
              style={{
                background: '#fff3cd',
                color: '#000',
                padding: 15,
                borderRadius: 10,
                marginBottom: 20,
                fontSize: 18,
              }}
            >
              <BoxLabel text={message.plateNumber} />{' '}
              <BoxLabel text={`$${message.fee.toFixed(2)}`} />
              <div style={{ marginTop: 8 }}>
                Arrived: {formatTime(message.arrivalTime)}
                <br />
                Left: {formatTime(message.departureTime)}
                <br />
                Time: {Math.floor(message.totalMinutes / 60)}h{' '}
                {message.totalMinutes % 60}m | Hours charged:{' '}
                {message.hoursCharged}
              </div>
            </div>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 20,
            }}
          >
            {slots.map((slot) => {
              const color = slot.isClosed
                ? COLORS.gray
                : slot.isOccupied
                ? COLORS.red
                : COLORS.green
              return (
                <div
                  key={slot._id}
                  onClick={() => handleSlotClick(slot)}
                  style={{
                    minHeight: 150,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    color: 'white',
                    borderRadius: 16,
                    cursor: slot.isClosed ? 'not-allowed' : 'pointer',
                    background: color,
                    opacity: slot.isClosed ? 0.6 : 1,
                    boxShadow: slot.isClosed ? 'none' : `0 0 20px ${color}88`,
                  }}
                >
                  <div style={{ fontSize: 14, opacity: 0.85 }}>SLOT</div>
                  <div style={{ fontSize: 40, fontWeight: 'bold', lineHeight: 1 }}>
                    {slot.number}
                  </div>
                  {slot.isClosed ? (
                    <div style={{ fontSize: 15, fontWeight: 'bold' }}>
                      CLOSED
                    </div>
                  ) : slot.isOccupied ? (
                    <>
                      <div
                        style={{
                          background: 'white',
                          color: 'black',
                          fontWeight: 'bold',
                          fontSize: 16,
                          padding: '2px 10px',
                          borderRadius: 6,
                        }}
                      >
                        {slot.plateNumber}
                      </div>
                      <div style={{ fontSize: 15 }}>
                        {parkedFor(slot.parkedAt, now)}
                      </div>
                    </>
                  ) : (
                    <div style={{ fontSize: 15 }}>Vacant</div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ width: 400 }}>
          <h2 style={{ marginTop: 0 }}>Payment Log</h2>
          {logs.length === 0 && (
            <p style={{ color: COLORS.muted }}>No departures yet.</p>
          )}
          {logs.map((log) => (
            <div
              key={log._id}
              style={{
                background: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 10,
                padding: 12,
                marginBottom: 10,
                fontSize: 14,
              }}
            >
              <BoxLabel text={log.plateNumber} />{' '}
              <BoxLabel text={`$${log.fee.toFixed(2)}`} /> (slot {log.slotNumber})
              <br />
              In: {formatTime(log.arrivalTime)}
              <br />
              Out: {formatTime(log.departureTime)}
              <br />
              {Math.floor(log.totalMinutes / 60)}h {log.totalMinutes % 60}m,{' '}
              {log.hoursCharged} hr charged
            </div>
          ))}
        </div>
      </div>

      {plateSlot && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: 'white',
              color: 'black',
              padding: 30,
              borderRadius: 12,
              textAlign: 'center',
            }}
          >
            <h2>Slot {plateSlot.number}: enter plate number</h2>
            <input
              autoFocus
              value={plateInput}
              onChange={handlePlateChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmPark()
              }}
              placeholder="ABC 1234"
              style={{
                fontSize: 28,
                padding: 10,
                width: 200,
                textAlign: 'center',
                fontWeight: 'bold',
                border: '3px solid black',
                borderRadius: 6,
              }}
            />
            <div style={{ marginTop: 20 }}>
              <button
                onClick={confirmPark}
                disabled={!plateIsValid}
                style={{ padding: '10px 20px', fontSize: 16, marginRight: 10 }}
              >
                Park
              </button>
              <button
                onClick={() => setPlateSlot(null)}
                style={{ padding: '10px 20px', fontSize: 16 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/summary" element={<Summary />} />
    </Routes>
  )
}

export default App
