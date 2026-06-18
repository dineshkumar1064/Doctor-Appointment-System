const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    // Enforced singleton via a fixed key
    singletonKey: { type: String, default: 'GLOBAL_SETTINGS', unique: true },

    appName: { type: String, default: 'MediBook' },
    appLogoUrl: { type: String, default: '' },

    // Platform commission added on top of the doctor's fee to get the patient-facing price
    commissionPercentage: { type: Number, default: 10, min: 0, max: 100 },

    // Cancellation / reschedule policy
    cancellationWindowHours: { type: Number, default: 24, min: 0 },

    // Refund % applied when a patient cancels OUTSIDE the cancellation window.
    // Cancellations INSIDE the window are not permitted at all (see appointment controller).
    refundPercentageOutsideWindow: { type: Number, default: 100, min: 0, max: 100 },

    // Grace period after a slot's end time before the reminder cron auto-marks
    // an unattended confirmed appointment as completed.
    autoCompleteGraceMinutes: { type: Number, default: 30, min: 0 },

    // Default radius (km) for "near me" GPS-based doctor search.
    defaultSearchRadiusKm: { type: Number, default: 25, min: 1 },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// Convenience static to fetch (and lazily create) the one settings document
settingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne({ singletonKey: 'GLOBAL_SETTINGS' });
  if (!settings) {
    settings = await this.create({ singletonKey: 'GLOBAL_SETTINGS' });
  }
  return settings;
};

module.exports = mongoose.model('Settings', settingsSchema);
