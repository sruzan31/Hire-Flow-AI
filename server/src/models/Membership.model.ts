import mongoose, { Document, Schema, Model } from 'mongoose';

export type WorkspaceRole = 'owner' | 'admin' | 'recruiter' | 'viewer';
export type MembershipStatus = 'active' | 'invited';

export interface IMembership extends Document {
  workspaceId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: WorkspaceRole;
  status: MembershipStatus;
  inviteToken?: string;
  inviteExpires?: Date;
  invitedBy?: mongoose.Types.ObjectId;
  joinedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MembershipSchema = new Schema<IMembership>(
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
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'recruiter', 'viewer'],
      default: 'recruiter',
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'invited'],
      default: 'active',
      index: true,
    },
    inviteToken: {
      type: String,
      select: false,
    },
    inviteExpires: {
      type: Date,
      select: false,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring a user can have only one membership per workspace
MembershipSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });

export const Membership: Model<IMembership> =
  mongoose.models.Membership || mongoose.model<IMembership>('Membership', MembershipSchema);
