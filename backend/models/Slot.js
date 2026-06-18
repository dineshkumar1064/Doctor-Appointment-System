const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },

    // Stored as a real Date for startTime/endTime so we can query/sort
    // reliably and compare against "now" for the 24-hour cancellation rule,
    // reminder scheduling, etc. `date` is kept too for simple calendar
    // queries ("doctor's slots on 2026-06-20").
    date: { type: String, required: true }, // 'YYYY-MM-DD' for fast calendar lookups
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },

    isBooked: { type: Boolean, default: false },

    // Set while a booking is mid-checkout so the slot can't be grabbed twice,
    // even before payment is confirmed. Cleared automatically by the
    // payment-hold cleanup job if checkout is abandoned.
    holdExpiresAt: { type: Date, default: null },

    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
  },
  { timestamps: true }
);

slotSchema.index({ doctor: 1, startTime: 1 });
slotSchema.index({ doctor: 1, date: 1 });
// A doctor cannot create two slots with the exact same start time
slotSchema.index({ doctor: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model('Slot', slotSchema);
