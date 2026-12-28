import "./App.css";

const slots = [
  { number: 1, isOccupied: false },
  { number: 2, isOccupied: true },
  { number: 3, isOccupied: false },
  { number: 4, isOccupied: true },
  { number: 5, isOccupied: false },
  { number: 6, isOccupied: false },
];

function App() {
  return (
    <div style={{ padding: 20 }}>
      <h1>Parking Slots</h1>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {slots.map((slot) => (
          <div
            key={slot.number}
            style={{
              width: 100,
              height: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 8,
              color: "white",
              fontWeight: "bold",
              background: slot.isOccupied ? "#d9534f" : "#5cb85c",
            }}
          >
            Slot {slot.number}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
