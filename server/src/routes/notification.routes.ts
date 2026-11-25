import { Router } from 'express';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
  retryNotificationEmail,
} from '../controllers/notification.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

export const notificationRouter = Router();

// Notification endpoints require authentication (available for both recruiters and applicants)
notificationRouter.use(requireAuth);

notificationRouter.get('/', getNotifications);
notificationRouter.get('/unread-count', getUnreadNotificationCount);
notificationRouter.patch('/read-all', markAllNotificationsAsRead);
notificationRouter.patch('/:notificationId/read', markNotificationAsRead);
notificationRouter.post('/:notificationId/retry-email', retryNotificationEmail);
