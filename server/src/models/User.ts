import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  role: 'user' | 'admin' | 'moderator';
  phone?: string;
  avatarUrl?: string;
  pushToken?: string;
  subscriptionTier: 'FREE' | 'FAMILY_SHIELD_PLUS';
  stripeCustomerId?: string;
  homeZone: {
    name: string;
    latitude: number;
    longitude: number;
    radius: number; // in meters
    address?: string;
  };
  settings: {
    autoPromptOnExit: boolean;
    alarmVolume: number;
    vibrationEnabled: boolean;
    autoNotifyDelaySeconds: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin', 'moderator'], default: 'user' },
    phone: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    pushToken: { type: String, default: '' },
    subscriptionTier: { type: String, enum: ['FREE', 'FAMILY_SHIELD_PLUS'], default: 'FREE' },
    stripeCustomerId: { type: String, default: '' },
    homeZone: {
      name: { type: String, default: 'Home' },
      latitude: { type: Number, default: 16.4614 },
      longitude: { type: Number, default: 80.5069 },
      radius: { type: Number, default: 200 },
      address: { type: String, default: 'Home Sanctuary' },
    },
    settings: {
      autoPromptOnExit: { type: Boolean, default: true },
      alarmVolume: { type: Number, default: 85 },
      vibrationEnabled: { type: Boolean, default: true },
      autoNotifyDelaySeconds: { type: Number, default: 60 },
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', UserSchema);
