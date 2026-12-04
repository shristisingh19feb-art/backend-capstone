const Notification = require('../models/Notification');
module.exports = async (userIds, message) => {
  if (!userIds.length) return;
  await Notification.insertMany(userIds.map((u) => ({ user: u, message })));
};
