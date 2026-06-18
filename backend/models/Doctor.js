const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialty: { type: String, required: true, trim: true },
    qualifications: { type: String, required: true, trim: true },
    bio: { type: String, default: '', trim: true },
    photoUrl: { type: String, default: '' },
    certificateUrl: { type: String, required: true },

    // Doctor's own asking fee (admin commission is added on top for the patient-facing price)
    consultationFee: { type: Number, required: true, min: 0 },

    yearsOfExperience: { type: Number, default: 0, min: 0 },

    // --- Location ---------------------------------------------------------
    // city/area are plain text the doctor types in (no map UI). lat/lng are
    // filled in automatically by geocoding city+area in the background
    // (see utils/geocode.js) so "near me" search can compute real distances
    // without ever showing the doctor a map. If geocoding fails (offline,
    // unrecognized address, etc.) lat/lng just stay null - the doctor still
    // works fine for city/area dropdown filtering, just not for GPS search.
    location: {
      city: { type: String, default: '', trim: true },
      area: { type: String, default: '', trim: true },
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },

    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: { type: String, default: '' },
    approvedAt: { type: Date },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Doctor can pause bookings even after approval (e.g. on leave)
    isAcceptingBookings: { type: Boolean, default: true },

    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

doctorSchema.index({ specialty: 1 });
doctorSchema.index({ approvalStatus: 1 });
doctorSchema.index({ 'location.city': 1 });

// Helper a controller can use to compute the patient-facing price from current settings
doctorSchema.methods.computePricing = function (commissionPercentage) {
  const doctorFee = this.consultationFee;
  const commissionAmount = Math.round((doctorFee * commissionPercentage) / 100);
  const totalAmount = doctorFee + commissionAmount;
  return { doctorFee, commissionAmount, totalAmount, commissionPercentage };
};

module.exports = mongoose.model('Doctor', doctorSchema);
