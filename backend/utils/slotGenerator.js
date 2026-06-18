/**
 * Generates an array of { startTime, endTime } Date pairs between dayStart
 * and dayEnd, each `durationMinutes` long. Used by the "bulk generate slots"
 * doctor endpoint so a doctor can say "9am-1pm, 30 min slots" instead of
 * typing each slot by hand.
 *
 * @param {Date} dayStart
 * @param {Date} dayEnd
 * @param {number} durationMinutes
 * @returns {{startTime: Date, endTime: Date}[]}
 */
const generateSlots = (dayStart, dayEnd, durationMinutes) => {
  if (!(dayStart instanceof Date) || !(dayEnd instanceof Date) || isNaN(dayStart) || isNaN(dayEnd)) {
    throw new Error('Invalid start/end time for slot generation');
  }
  if (dayEnd <= dayStart) {
    throw new Error('End time must be after start time');
  }
  if (!durationMinutes || durationMinutes < 5) {
    throw new Error('Slot duration must be at least 5 minutes');
  }

  const slots = [];
  let cursor = new Date(dayStart);

  while (true) {
    const slotEnd = new Date(cursor.getTime() + durationMinutes * 60000);
    if (slotEnd > dayEnd) break;
    slots.push({ startTime: new Date(cursor), endTime: slotEnd });
    cursor = slotEnd;
  }

  return slots;
};

const toDateKey = (date) => {
  const d = new Date(date);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
};

module.exports = { generateSlots, toDateKey };
