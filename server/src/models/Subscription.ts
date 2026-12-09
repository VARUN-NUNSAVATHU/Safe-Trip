import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscription extends Document {
  userId: string;
  userRef?: mongoose.Types.ObjectId;
  planId: string;
  tier: 'FREE' | 'FAMILY_SHIELD_PLUS';
  status: 'PENDING' | 'ACTIVE' | 'CANCELLED';
  amountUsd: number;
  stripeSessionId: string;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema: Schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    userRef: { type: Schema.Types.ObjectId, ref: 'User' },
    planId: { type: String, required: true },
    tier: { type: String, enum: ['FREE', 'FAMILY_SHIELD_PLUS'], default: 'FAMILY_SHIELD_PLUS' },
    status: { type: String, enum: ['PENDING', 'ACTIVE', 'CANCELLED'], default: 'PENDING', index: true },
    amountUsd: { type: Number, required: true },
    stripeSessionId: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export const Subscription = mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
