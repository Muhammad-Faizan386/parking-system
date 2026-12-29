require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Slot = require("./models/Slot");
const Log = require("./models/Log");

const RATE_PER_HOUR = 0.5;
const TIMEZONE = "Asia/Karachi";

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.log("MongoDB error:", err.message));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/slots", async (req, res) => {
  const slots = await Slot.find().sort({ number: 1 });
  res.json(slots);
});

app.post("/api/slots", async (req, res) => {
  const slot = await Slot.create({ number: req.body.number });
  res.status(201).json(slot);
});

app.patch("/api/slots/:id/toggle", async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: "Slot not found" });

    slot.isOccupied = !slot.isOccupied;
    slot.parkedAt = slot.isOccupied ? new Date() : null;
    if (!slot.isOccupied) slot.plateNumber = null;

    await slot.save();
    res.json(slot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/slots/remove", async (req, res) => {
  try {
    const { numbers } = req.body;
    const result = await Slot.deleteMany({ number: { $in: numbers } });
    res.json({ deleted: result.deletedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/slots/closed", async (req, res) => {
  try {
    const { numbers, closed } = req.body;
    const result = await Slot.updateMany(
      { number: { $in: numbers }, isOccupied: false },
      { isClosed: closed }
    );
    res.json({ updated: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/slots/:id/park", async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: "Slot not found" });
    if (slot.isOccupied) {
      return res.status(400).json({ error: "Slot already occupied" });
    }
    if (slot.isClosed) {
      return res.status(400).json({ error: "Slot is closed" });
    }

    slot.isOccupied = true;
    slot.plateNumber = req.body.plateNumber;
    slot.parkedAt = new Date();
    await slot.save();
    res.json(slot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/slots/:id/leave", async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ error: "Slot not found" });
    if (!slot.isOccupied) {
      return res.status(400).json({ error: "Slot is already vacant" });
    }

    const departure = new Date();
    const totalMinutes = Math.floor((departure - slot.parkedAt) / 60000);

    let hoursCharged = Math.floor(totalMinutes / 60);
    if (totalMinutes % 60 > 10 || hoursCharged === 0) hoursCharged += 1;
    const fee = hoursCharged * RATE_PER_HOUR;

    const log = await Log.create({
      plateNumber: slot.plateNumber,
      slotNumber: slot.number,
      arrivalTime: slot.parkedAt,
      departureTime: departure,
      totalMinutes,
      hoursCharged,
      fee,
    });

    slot.isOccupied = false;
    slot.plateNumber = null;
    slot.parkedAt = null;
    await slot.save();

    res.json(log);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/logs", async (req, res) => {
  const logs = await Log.find().sort({ departureTime: -1 });
  res.json(logs);
});

app.get("/api/summary/:period", async (req, res) => {
  try {
    const formats = { day: "%Y-%m-%d", month: "%Y-%m", year: "%Y" };
    const format = formats[req.params.period];
    if (!format) return res.status(400).json({ error: "Use day, month or year" });

    const summary = await Log.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format, date: "$departureTime", timezone: TIMEZONE },
          },
          totalFees: { $sum: "$fee" },
          cars: { $sum: 1 },
          totalMinutes: { $sum: "$totalMinutes" },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5001;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
