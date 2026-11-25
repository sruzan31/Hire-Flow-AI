import mongoose, { Document, Schema, Model } from 'mongoose';

export type NotificationType =
  | 'interview_invitation'
  | 'interview_rescheduled'
  | 'interview_cancelled'
  | 'application_confirmation'
  | 'shortlist_notification'
  | 'rejection_notification'
  | 'selection_notification'
  | 'system';

export type EmailDeliveryStatus = 'delivered' | 'failed' | 'skipped' | 'pending';

export interface IEmailDelivery {
  attempted: boolean;
  status: EmailDeliveryStatus;
  provider?: string;
  messageId?: string;
  error?: string;
  sentAt?: Date;
}

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  workspaceId?: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  readAt?: Date;
  emailDelivery: IEmailDelivery;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const EmailDeliverySchema = new Schema<IEmailDelivery>(
  {
    attempted: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['delivered', 'failed', 'skipped', 'pending'],
      default: 'pending',
    },
    provider: { type: String, default: 'resend' },
    messageId: { type: String },
    error: { type: String },
    sentAt: { type: Date },
  },
  { _id: false }
);

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      index: true,
    },
    type: {
      type: String,
      enum: [
        'interview_invitation',
        'interview_rescheduled',
        'interview_cancelled',
        'application_confirmation',
        'shortlist_notification',
        'rejection_notification',
        'selection_notification',
        'system',
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    link: {
      type: String,
      default: '',
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },
    emailDelivery: {
      type: EmailDeliverySchema,
      default: () => ({ attempted: false, status: 'pending' }),
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>('Notification', NotificationSchema);
