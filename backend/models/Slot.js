const mongoose = require("mongoose");

const slotSchema = new mongoose.Schema({
  number: { type: Number, required: true, unique: true },
  isOccupied: { type: Boolean, default: false },
  isClosed: { type: Boolean, default: false },
  plateNumber: { type: String, default: null },
  parkedAt: { type: Date, default: null },
});

module.exports = mongoose.model("Slot", slotSchema);
