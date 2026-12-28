import { useState, useEffect } from 'react'

const API = 'http://localhost:5001/api/slots'

function App() {
  const [slots, setSlots] = useState([])
  const [removeInput, setRemoveInput] = useState('')

  const loadSlots = () => {
    fetch(API)
      .then((res) => res.json())
      .then((data) => setSlots(data))
  }

  useEffect(() => {
    loadSlots()
  }, [])

  const addSlot = () => {
    const highest = slots.length > 0 ? Math.max(...slots.map((s) => s.number)) : 0
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ number: highest + 1 }),
    }).then(() => loadSlots())
  }

  const toggleSlot = (id) => {
    fetch(`${API}/${id}/toggle`, { method: 'PATCH' }).then(() => loadSlots())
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
    <div style={{ padding: 30, textAlign: 'center' }}>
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
            onClick={() => toggleSlot(slot._id)}
            style={{
              width: 110,
              height: 110,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: 28,
              fontWeight: 'bold',
              borderRadius: 10,
              cursor: 'pointer',
              background: slot.isOccupied ? 'red' : 'green',
            }}
          >
            {slot.number}
          </div>
        ))}
      </div>
    </div>
  )
}

export default App
