import BaseController from '../core/BaseController.js';
import notificationService from '../services/NotificationService.js';

/**
 * NotificationController handles notification retrieval and read-state updates.
 */
class NotificationController extends BaseController {
  getNotifications = this.handle(async (req, res) => {
    const notifications = await notificationService.getUserNotifications(req.user._id);
    this.ok(res, 'Notifications fetched successfully', { notifications });
  });

  markAsRead = this.handle(async (req, res) => {
    const notification = await notificationService.markAsRead(req.params.id, req.user._id);
    this.ok(res, 'Notification marked as read', { notification });
  });

  markAllAsRead = this.handle(async (req, res) => {
    await notificationService.markAllAsRead(req.user._id);
    this.ok(res, 'All notifications marked as read', null);
  });
}

const controller = new NotificationController();

export const { getNotifications, markAsRead, markAllAsRead } = controller;
