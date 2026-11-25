import { Request, Response } from 'express';
import { NotificationService } from '../services/notification.service.js';

/**
 * Get authenticated user's notifications.
 */
export async function getNotifications(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const { filter = 'all', page = '1', limit = '25' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 25));

    const result = await NotificationService.getUserNotifications(
      userId,
      filter === 'unread' ? 'unread' : 'all',
      pageNum,
      limitNum
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications',
      error: (error as Error).message,
    });
  }
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationAsRead(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    const notificationId = req.params.notificationId as string;

    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const updated = await NotificationService.markAsRead(notificationId, userId);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Notification not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update notification',
      error: (error as Error).message,
    });
  }
}

/**
 * Mark all notifications as read for current user.
 */
export async function markAllNotificationsAsRead(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const result = await NotificationService.markAllAsRead(userId);

    res.status(200).json({
      success: true,
      message: `${result.updatedCount} notifications marked as read`,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark all as read',
      error: (error as Error).message,
    });
  }
}

/**
 * Get unread notification counter.
 */
export async function getUnreadNotificationCount(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const count = await NotificationService.getUnreadCount(userId);

    res.status(200).json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
      error: (error as Error).message,
    });
  }
}

/**
 * Retry email delivery for a notification.
 */
export async function retryNotificationEmail(req: Request, res: Response): Promise<void> {
  try {
    const notificationId = req.params.notificationId as string;
    const updated = await NotificationService.retryEmailDelivery(notificationId);

    if (!updated) {
      res.status(404).json({ success: false, message: 'Notification not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message:
        updated.emailDelivery.status === 'delivered'
          ? 'Email dispatched successfully'
          : `Email delivery status: ${updated.emailDelivery.status}`,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retry email delivery',
      error: (error as Error).message,
    });
  }
}
