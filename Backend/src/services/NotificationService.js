import BaseService from '../core/BaseService.js';
import Notification from '../models/Notification.js';

/**
 * NotificationService handles fetching and marking user notifications as read.
 */
class NotificationService extends BaseService {
  async getUserNotifications(userId) {
    return Notification.find({ user: userId })
      .sort('-createdAt')
      .limit(50)
      .lean();
  }

  async markAsRead(notificationId, userId) {
    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { isRead: true },
      { returnDocument: 'after' }
    ).lean();

    return this.assertFound(notification, 'Notification not found');
  }

  async markAllAsRead(userId) {
    await Notification.updateMany(
      { user: userId, isRead: false },
      { $set: { isRead: true } }
    );
  }
}

export default new NotificationService();

