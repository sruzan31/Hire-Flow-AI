import mongoose from 'mongoose';
import {
  Notification,
  INotification,
  NotificationType,
} from '../models/Notification.model.js';
import { EmailService, EmailSendResult } from './email.service.js';

export interface CreateNotificationParams {
  userId: string | mongoose.Types.ObjectId;
  workspaceId?: string | mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  sendEmail?: boolean;
  emailDetails?: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  };
  metadata?: Record<string, any>;
}

export class NotificationService {
  /**
   * Creates an in-app notification and optionally dispatches email with delivery tracking.
   */
  public static async createNotification(
    params: CreateNotificationParams
  ): Promise<INotification> {
    const metadata = {
      ...(params.metadata || {}),
      ...(params.emailDetails ? { emailDetails: params.emailDetails } : {}),
    };

    const notification = new Notification({
      userId: new mongoose.Types.ObjectId(params.userId),
      workspaceId: params.workspaceId ? new mongoose.Types.ObjectId(params.workspaceId) : undefined,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link || '',
      read: false,
      metadata,
      emailDelivery: {
        attempted: false,
        status: 'pending',
      },
    });

    if (params.sendEmail && params.emailDetails) {
      const emailResult: EmailSendResult = await EmailService.sendEmail({
        to: params.emailDetails.to,
        subject: params.emailDetails.subject,
        html: params.emailDetails.html,
        text: params.emailDetails.text,
      });

      notification.emailDelivery = {
        attempted: true,
        status: emailResult.status,
        provider: emailResult.provider,
        messageId: emailResult.messageId,
        error: emailResult.error,
        sentAt: emailResult.success ? new Date() : undefined,
      };
    } else {
      notification.emailDelivery = {
        attempted: false,
        status: 'skipped',
      };
    }

    await notification.save();
    return notification;
  }

  /**
   * Retrieves notifications for a user with pagination and unread counts.
   */
  public static async getUserNotifications(
    userId: string | mongoose.Types.ObjectId,
    filter: 'all' | 'unread' = 'all',
    page = 1,
    limit = 25
  ): Promise<{
    notifications: INotification[];
    total: number;
    unreadCount: number;
    page: number;
    totalPages: number;
  }> {
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const query: any = { userId: userObjectId };

    if (filter === 'unread') {
      query.read = false;
    }

    const skip = (Math.max(1, page) - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId: userObjectId, read: false }),
    ]);

    return {
      notifications: notifications as any,
      total,
      unreadCount,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Marks a specific notification as read.
   */
  public static async markAsRead(
    notificationId: string | mongoose.Types.ObjectId,
    userId: string | mongoose.Types.ObjectId
  ): Promise<INotification | null> {
    return Notification.findOneAndUpdate(
      {
        _id: new mongoose.Types.ObjectId(notificationId),
        userId: new mongoose.Types.ObjectId(userId),
      },
      {
        $set: { read: true, readAt: new Date() },
      },
      { new: true }
    );
  }

  /**
   * Marks all notifications as read for a user.
   */
  public static async markAllAsRead(
    userId: string | mongoose.Types.ObjectId
  ): Promise<{ updatedCount: number }> {
    const res = await Notification.updateMany(
      {
        userId: new mongoose.Types.ObjectId(userId),
        read: false,
      },
      {
        $set: { read: true, readAt: new Date() },
      }
    );

    return { updatedCount: res.modifiedCount };
  }

  /**
   * Gets unread notification count for a user.
   */
  public static async getUnreadCount(
    userId: string | mongoose.Types.ObjectId
  ): Promise<number> {
    return Notification.countDocuments({
      userId: new mongoose.Types.ObjectId(userId),
      read: false,
    });
  }

  /**
   * Retries email delivery for a notification that failed or was skipped.
   */
  public static async retryEmailDelivery(notificationId: string): Promise<INotification | null> {
    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return null;
    }

    const notification = await Notification.findById(notificationId);
    if (!notification) {
      return null;
    }

    const emailDetails = notification.metadata?.emailDetails;
    if (!emailDetails?.to || !emailDetails?.subject || !emailDetails?.html) {
      // If original email details weren't saved, mark skipped with reason
      notification.emailDelivery = {
        attempted: true,
        status: 'skipped',
        error: 'No email details available to retry delivery',
      };
      await notification.save();
      return notification;
    }

    const emailResult: EmailSendResult = await EmailService.sendEmail({
      to: emailDetails.to,
      subject: emailDetails.subject,
      html: emailDetails.html,
      text: emailDetails.text,
    });

    notification.emailDelivery = {
      attempted: true,
      status: emailResult.status,
      provider: emailResult.provider,
      messageId: emailResult.messageId,
      error: emailResult.error,
      sentAt: emailResult.success ? new Date() : undefined,
    };

    await notification.save();
    return notification;
  }
}
