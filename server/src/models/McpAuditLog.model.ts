import mongoose, { Document, Schema } from 'mongoose';

export interface IMcpAuditLog extends Document {
  workspaceId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  clientType: string;
  toolName: string;
  parameters: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status: 'success' | 'denied' | 'error';
  errorMessage?: string;
  executionTimeMs: number;
  timestamp: Date;
}

const McpAuditLogSchema = new Schema<IMcpAuditLog>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    clientType: {
      type: String,
      default: 'ai_assistant',
      trim: true,
    },
    toolName: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    parameters: {
      type: Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['success', 'denied', 'error'],
      required: true,
      index: true,
    },
    errorMessage: {
      type: String,
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
    versionKey: false,
  }
);

// Compound indexes for audit reporting and rate inspection
McpAuditLogSchema.index({ workspaceId: 1, toolName: 1, timestamp: -1 });
McpAuditLogSchema.index({ workspaceId: 1, timestamp: -1 });

export const McpAuditLog = mongoose.model<IMcpAuditLog>('McpAuditLog', McpAuditLogSchema);
