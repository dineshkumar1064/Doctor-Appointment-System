const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./email');

const wrapHtml = (title, bodyHtml) => `
  <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
    <h2 style="color: #0f4c5c;">${title}</h2>
    ${bodyHtml}
    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
    <p style="font-size: 12px; color: #9ca3af;">This is an automated message from MediBook. Please do not reply directly to this email.</p>
  </div>
`;

/**
 * Creates an in-app Notification document for `recipientId` and fires off
 * the matching email in parallel. Designed to never throw - a failure here
 * should never roll back the booking/appointment action that triggered it.
 *
 * @param {Object} params
 * @param {string} params.recipientId - User._id of who should receive this
 * @param {string} params.type - one of the Notification.type enum values
 * @param {string} params.title
 * @param {string} params.message - plain text, shown in the in-app feed
 * @param {string} [params.emailHtml] - if omitted, message is wrapped automatically
 * @param {string} [params.relatedAppointment] - Appointment._id
 */
const notify = async ({ recipientId, type, title, message, emailHtml, relatedAppointment }) => {
  try {
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      console.warn(`[notify] Recipient ${recipientId} not found, skipping notification`);
      return null;
    }

    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      relatedAppointment: relatedAppointment || null,
    });

    const html = emailHtml || wrapHtml(title, `<p>${message}</p>`);
    const emailResult = await sendEmail({ to: recipient.email, subject: title, html });

    notification.emailSent = emailResult.ok;
    notification.emailError = emailResult.ok ? '' : emailResult.error;
    await notification.save();

    return notification;
  } catch (error) {
    console.error('[notify] Failed to create notification:', error.message);
    return null;
  }
};

module.exports = { notify, wrapHtml };
