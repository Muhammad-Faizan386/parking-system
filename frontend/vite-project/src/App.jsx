import { useState, useEffect } from 'react'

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

function App() {
  const [slots, setSlots] = useState([])
  const [logs, setLogs] = useState([])
  const [removeInput, setRemoveInput] = useState('')
  const [message, setMessage] = useState(null)
  const [plateSlot, setPlateSlot] = useState(null)
  const [plateInput, setPlateInput] = useState('')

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

  const removeSlots = () => {
    const numbers = removeInput
      .split(/[\s,]+/)
      .map((n) => parseInt(n, 10))
      .filter((n) => !isNaN(n))

    if (numbers.length === 0) return

    fetch(`${API}/remove`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numbers }),
    }).then(() => {
      setRemoveInput('')
      loadSlots()
    })
  }

  return (
    <div style={{ padding: 30, display: 'flex', gap: 40 }}>
      <div style={{ flex: 1, textAlign: 'center' }}>
        <h1>Parking Slots</h1>

        <div style={{ marginBottom: 20 }}>
          <button
            onClick={addSlot}
            style={{ padding: '10px 20px', fontSize: 16, marginRight: 30 }}
          >
            Add slot
          </button>
          <input
            value={removeInput}
            onChange={(e) => setRemoveInput(e.target.value)}
            placeholder="Slot numbers, e.g. 10, 11, 16"
            style={{ padding: 10, fontSize: 16, width: 250 }}
          />
          <button
            onClick={removeSlots}
            style={{ padding: '10px 20px', fontSize: 16, marginLeft: 10 }}
          >
            Remove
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
            gridTemplateColumns: 'repeat(4, 110px)',
            gap: 15,
            justifyContent: 'center',
          }}
        >
          {slots.map((slot) => (
            <div
              key={slot._id}
              onClick={() => handleSlotClick(slot)}
              style={{
                width: 110,
                height: 110,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                borderRadius: 10,
                cursor: 'pointer',
                background: slot.isOccupied ? 'red' : 'green',
              }}
            >
              <div style={{ fontSize: 28, fontWeight: 'bold' }}>{slot.number}</div>
              {slot.isOccupied && (
                <div style={{ fontSize: 14 }}>{slot.plateNumber}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div style={{ width: 400 }}>
        <h2>Payment Log</h2>
        {logs.length === 0 && <p>No departures yet.</p>}
        {logs.map((log) => (
          <div
            key={log._id}
            style={{
              border: '1px solid #888',
              borderRadius: 8,
              padding: 10,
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

      {plateSlot && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.6)',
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

export default App
