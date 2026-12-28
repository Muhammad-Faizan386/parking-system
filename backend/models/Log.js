const mongoose = require("mongoose");

const logSchema = new mongoose.Schema({
  plateNumber: String,
  slotNumber: Number,
  arrivalTime: Date,
  departureTime: Date,
  totalMinutes: Number,
  hoursCharged: Number,
  fee: Number,
});

module.exports = mongoose.model("Log", logSchema);
