const asyncHandler = require('express-async-handler');
const Notification = require('../models/Notification');

// @desc    List the logged-in user's notifications (newest first)
// @route   GET /api/notifications?unreadOnly=true&limit=50
// @access  Private
const getMyNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly, limit } = req.query;
  const filter = { recipient: req.user._id };
  if (unreadOnly === 'true') filter.isRead = false;

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(parseInt(limit, 10) || 50, 200));

  res.json(notifications);
});

// @desc    Count of unread notifications (for a badge in the UI)
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
  res.json({ count });
});

// @desc    Mark a single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  notification.isRead = true;
  await notification.save();
  res.json(notification);
});

// @desc    Mark all of the logged-in user's notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { $set: { isRead: true } });
  res.json({ message: 'All notifications marked as read' });
});

module.exports = { getMyNotifications, getUnreadCount, markAsRead, markAllAsRead };
