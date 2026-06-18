const cron = require('node-cron');
const Appointment = require('../models/Appointment');
const Slot = require('../models/Slot');
const Settings = require('../models/Settings');
const { notify } = require('../utils/notify');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const formatWhen = (date) =>
  new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

// --- 1. Send 24h / 1h / 15m reminders ---------------------------------------
// Each flag is checked independently and fires the first time the remaining
// gap drops below its threshold, so a single cron tick handles all three
// regardless of how close together they fall.
const sendDueReminders = async () => {
  const now = new Date();

  const appointments = await Appointment.find({
    status: 'confirmed',
    appointmentTime: { $gt: now },
    $or: [{ 'reminders.sent24h': false }, { 'reminders.sent1h': false }, { 'reminders.sent15m': false }],
  })
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name' } })
    .populate('patient', 'name');

  for (const appt of appointments) {
    const diff = appt.appointmentTime.getTime() - now.getTime();
    const when = formatWhen(appt.appointmentTime);
    const doctorName = appt.doctor?.user?.name || 'your doctor';
    let changed = false;

    if (!appt.reminders.sent24h && diff <= 24 * HOUR) {
      await notify({
        recipientId: appt.patient._id,
        type: 'reminder_24h',
        title: 'Appointment reminder - 24 hours to go',
        message: `Reminder: your appointment with Dr. ${doctorName} is on ${when} (about 24 hours from now).`,
        relatedAppointment: appt._id,
      });
      appt.reminders.sent24h = true;
      changed = true;
    }
    if (!appt.reminders.sent1h && diff <= 1 * HOUR) {
      await notify({
        recipientId: appt.patient._id,
        type: 'reminder_1h',
        title: 'Appointment reminder - 1 hour to go',
        message: `Reminder: your appointment with Dr. ${doctorName} is on ${when} (about 1 hour from now).`,
        relatedAppointment: appt._id,
      });
      appt.reminders.sent1h = true;
      changed = true;
    }
    if (!appt.reminders.sent15m && diff <= 15 * MINUTE) {
      await notify({
        recipientId: appt.patient._id,
        type: 'reminder_15m',
        title: 'Appointment starting soon - 15 minutes',
        message: `Your appointment with Dr. ${doctorName} starts in about 15 minutes (${when}).`,
        relatedAppointment: appt._id,
      });
      appt.reminders.sent15m = true;
      changed = true;
    }

    if (changed) await appt.save();
  }
};

// --- 2. Auto-complete appointments nobody manually marked complete ---------
// Fallback safety net: if a confirmed appointment's slot ended more than
// `autoCompleteGraceMinutes` ago and the doctor never explicitly hit
// "complete", mark it completed so reports/history stay accurate.
const autoCompletePastAppointments = async () => {
  const now = new Date();
  const settings = await Settings.getSettings();
  const graceMs = (settings.autoCompleteGraceMinutes ?? 30) * MINUTE;

  const candidates = await Appointment.find({ status: 'confirmed', appointmentTime: { $lte: now } })
    .populate('slot')
    .select('slot patient status completedAt appointmentTime');

  for (const appt of candidates) {
    if (!appt.slot) continue;
    if (now.getTime() < appt.slot.endTime.getTime() + graceMs) continue;

    appt.status = 'completed';
    appt.completedAt = now;
    await appt.save();

    await notify({
      recipientId: appt.patient,
      type: 'completion',
      title: 'Appointment completed',
      message:
        'Your scheduled consultation time has passed, so this appointment has been marked complete automatically. Check back for a prescription if your doctor adds one.',
      relatedAppointment: appt._id,
    });
  }
};

// --- 3. Release abandoned checkout holds ------------------------------------
// A "pending_payment" appointment whose 10-minute hold has long expired and
// was never paid for is dead weight - mark it failed so it stops cluttering
// the patient's appointment list (the slot itself is already re-bookable the
// moment holdExpiresAt passes, this just keeps the Appointment record tidy).
const cleanupAbandonedHolds = async () => {
  const staleThreshold = new Date(Date.now() - 15 * MINUTE);

  const stale = await Appointment.find({ status: 'pending_payment', createdAt: { $lt: staleThreshold } });

  for (const appt of stale) {
    appt.status = 'payment_failed';
    appt.paymentStatus = 'failed';
    await appt.save();

    // Only clear the slot's pointer if it still references this abandoned
    // appointment (a later successful booking may have already taken it over).
    await Slot.updateOne(
      { _id: appt.slot, appointment: appt._id },
      { $set: { isBooked: false, holdExpiresAt: null, appointment: null } }
    );
  }
};

const runAllJobs = async () => {
  try {
    await sendDueReminders();
    await autoCompletePastAppointments();
    await cleanupAbandonedHolds();
  } catch (err) {
    console.error('[reminderScheduler] Job run failed:', err.message);
  }
};

const startReminderScheduler = () => {
  // Every minute - cheap queries, and keeps reminder timing reasonably tight.
  cron.schedule('* * * * *', runAllJobs);
  console.log('[reminderScheduler] Started (runs every minute)');
};

module.exports = { startReminderScheduler, runAllJobs };
