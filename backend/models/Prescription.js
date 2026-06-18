const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true }, // e.g. "500mg"
    frequency: { type: String, required: true, trim: true }, // e.g. "Twice daily"
    duration: { type: String, required: true, trim: true }, // e.g. "5 days"
    instructions: { type: String, default: '', trim: true }, // e.g. "After food"
  },
  { _id: false }
);

const prescriptionSchema = new mongoose.Schema(
  {
    appointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    diagnosis: { type: String, default: '', trim: true },
    medicines: { type: [medicineSchema], default: [] },
    advice: { type: String, default: '', trim: true }, // general advice / follow-up instructions
    followUpDate: { type: Date },

    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Prescription', prescriptionSchema);
