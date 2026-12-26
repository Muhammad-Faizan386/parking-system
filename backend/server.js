require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const Slot = require("./models/Slot");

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

const PORT = 5001;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
