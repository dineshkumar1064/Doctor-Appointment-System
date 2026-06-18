const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    slot: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },

    appointmentTime: { type: Date, required: true }, // snapshot of slot.startTime for fast queries

    // --- Auditable fee breakdown, snapshotted at booking time so later
    // changes to the doctor's fee or the platform commission % never alter
    // a historical record. ---
    doctorFee: { type: Number, required: true },
    commissionPercentage: { type: Number, required: true },
    commissionAmount: { type: Number, required: true },
    totalAmount: { type: Number, required: true },

    status: {
      type: String,
      enum: [
        'pending_payment', // slot held, checkout not yet completed
        'confirmed', // paid and booked
        'completed', // consultation happened
        'cancelled', // cancelled by patient or doctor
        'rescheduled', // moved to a different slot (history kept via rescheduledFrom chain)
        'payment_failed', // checkout abandoned / hold expired
      ],
      default: 'pending_payment',
    },

    // --- Payment (Razorpay test mode) ---
    razorpayOrderId: { type: String },
    razorpayPaymentId: { type: String },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid', 'refunded', 'partially_refunded', 'failed'],
      default: 'unpaid',
    },

    // --- Cancellation / refund ---
    cancelledAt: { type: Date },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancellationReason: { type: String, default: '' },
    refundPercentageApplied: { type: Number },
    refundAmount: { type: Number },
    razorpayRefundId: { type: String },

    // --- Rescheduling (always requires explicit patient confirmation) ---
    rescheduledFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },
    rescheduledTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', default: null },

    // --- Reminder de-duplication flags, consumed by the cron job ---
    reminders: {
      sent24h: { type: Boolean, default: false },
      sent1h: { type: Boolean, default: false },
      sent15m: { type: Boolean, default: false },
    },

    completedAt: { type: Date },
    prescription: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription', default: null },

    notes: { type: String, default: '' }, // patient's note when booking (symptoms etc.)
  },
  { timestamps: true }
);

appointmentSchema.index({ patient: 1, status: 1 });
appointmentSchema.index({ doctor: 1, status: 1 });
appointmentSchema.index({ appointmentTime: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
