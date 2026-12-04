const router = require('express').Router();
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { asyncH } = require('../utils/http');

router.get('/', protect, asyncH(async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort('-createdAt').limit(50));
}));

router.put('/read-all', protect, asyncH(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All marked as read' });
}));

module.exports = router;
