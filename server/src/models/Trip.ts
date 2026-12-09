import mongoose, { Schema, Document } from 'mongoose';

export type TripStatus = 'PLANNED' | 'ACTIVE' | 'SOS_ALERT' | 'COMPLETED' | 'CANCELLED';

/**
 * Trip MongoDB Schema
 * Demonstrates Embedding vs Referencing:
 * - REFERENCING: `userRef` references `User` collection via ObjectId (`ref: 'User'`) for `.populate()`
 * - EMBEDDING: `startLocation`, `destination`, `waypoints`, `contactsNotified`, `sosEvents` are
 *   embedded as snapshots so historical trip records remain immutable even if user edits contacts/destinations later.
 */
export interface ITrip extends Document {
  userId: string;
  userRef?: mongoose.Types.ObjectId;
  startLocation: {
    name: string;
    latitude: number;
    longitude: number;
    address?: string;
  };
  destination: {
    name: string;
    latitude: number;
    longitude: number;
    address?: string;
  };
  startTime: Date;
  status: TripStatus;
  endTime?: Date;
  endLocation?: {
    name?: string;
    latitude?: number;
    longitude?: number;
    address?: string;
  };
  currentLocation?: {
    name?: string;
    latitude: number;
    longitude: number;
    address?: string;
    accuracy?: number;
    timestamp?: Date;
  };
  contactsNotified?: Array<{
    name: string;
    phone: string;
    notifiedAt: Date;
    type: 'DEPARTURE' | 'ARRIVAL' | 'EMERGENCY';
  }>;
  sosEvents?: Array<{
    triggeredAt: Date;
    latitude: number;
    longitude: number;
    note?: string;
  }>;
  locationHistory?: Array<{
    latitude: number;
    longitude: number;
    timestamp: Date;
  }>;
  waypoints?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    reached?: boolean;
    reachedAt?: Date;
  }>;
  activeLegIndex?: number;
  distanceKm: number;
  estimatedDurationMinutes: number;
  elapsedMinutes: number;
  safetyScore?: number;
  transportMode: string;
  notes?: string;
  accessibilityNeeds?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const TripSchema: Schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    userRef: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    startLocation: {
      name: { type: String, default: 'Home' },
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      address: { type: String, default: '' },
    },
    destination: {
      name: { type: String, required: true },
      latitude: { type: Number, default: 0 },
      longitude: { type: Number, default: 0 },
      address: { type: String, default: '' },
    },
    startTime: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['PLANNED', 'ACTIVE', 'SOS_ALERT', 'COMPLETED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    endTime: { type: Date },
    endLocation: {
      name: { type: String },
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String },
    },
    currentLocation: {
      name: { type: String },
      latitude: { type: Number },
      longitude: { type: Number },
      address: { type: String },
      accuracy: { type: Number },
      timestamp: { type: Date },
    },
    contactsNotified: [
      {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        notifiedAt: { type: Date, default: Date.now },
        type: { type: String, enum: ['DEPARTURE', 'ARRIVAL', 'EMERGENCY'], default: 'DEPARTURE' },
      },
    ],
    sosEvents: [
      {
        triggeredAt: { type: Date, default: Date.now },
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        note: { type: String, default: '' },
      },
    ],
    locationHistory: [
      {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    waypoints: [
      {
        name: { type: String },
        latitude: { type: Number },
        longitude: { type: Number },
        reached: { type: Boolean, default: false },
        reachedAt: { type: Date },
      },
    ],
    activeLegIndex: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 5.0 },
    estimatedDurationMinutes: { type: Number, default: 25 },
    elapsedMinutes: { type: Number, default: 0 },
    safetyScore: { type: Number },
    transportMode: { type: String, default: 'Transit' },
    notes: { type: String, default: '' },
    accessibilityNeeds: [{ type: String }],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: any) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

TripSchema.index({ userId: 1, status: 1, createdAt: -1 });
TripSchema.index({ transportMode: 1, status: 1 });

export const Trip = mongoose.model<ITrip>('Trip', TripSchema);
