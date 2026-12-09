import { z } from 'zod';

const latitudeSchema = z.coerce.number().min(-90).max(90);
const longitudeSchema = z.coerce.number().min(-180).max(180);

export const locationPointSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  address: z.string().trim().max(300).optional(),
  accuracy: z.number().min(0).max(5000).optional(),
});

// Auth schemas
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: z.string().trim().max(30).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export const oauthGoogleSchema = z.object({
  idToken: z.string().min(10).optional(),
  email: z.string().trim().email('Valid email from OAuth provider is required').optional(),
  name: z.string().trim().min(1).max(100).optional(),
  avatarUrl: z.string().url().optional(),
}).refine((data) => Boolean(data.email || data.idToken), {
  message: 'Either email or Google idToken is required.',
});

// Contact schemas
export const createContactSchema = z.object({
  name: z.string().trim().min(1, 'Contact name is required').max(80),
  phone: z.string().trim().min(5, 'Valid phone number is required').max(30),
  email: z.union([z.string().trim().email(), z.literal('')]).optional().default(''),
  relationship: z
    .enum(['Parent', 'Mother', 'Father', 'Guardian', 'Sibling', 'Partner', 'Friend', 'Other'])
    .optional()
    .default('Parent'),
  notifyOnDeparture: z.boolean().optional().default(true),
  notifyOnArrival: z.boolean().optional().default(true),
  isEmergencyContact: z.boolean().optional().default(true),
});

export const updateContactSchema = z.object({
  notifyOnDeparture: z.boolean().optional(),
  notifyOnArrival: z.boolean().optional(),
  isEmergencyContact: z.boolean().optional(),
});

// Destination schemas
export const createDestinationSchema = z.object({
  name: z.string().trim().min(1, 'Destination name is required').max(120),
  address: z.string().trim().min(1, 'Destination address is required').max(300),
  category: z
    .enum(['College', 'Work', 'Gym', 'Library', 'Family', 'Other'])
    .optional()
    .default('Other'),
  latitude: latitudeSchema.optional(),
  longitude: longitudeSchema.optional(),
  estimatedMinutes: z.coerce.number().min(1).max(1440).optional(),
  distanceKm: z.coerce.number().min(0).max(5000).optional(),
  icon: z.string().trim().max(60).optional(),
  typicalTransport: z.string().trim().max(30).optional(),
});

// Trip schemas
export const startTripSchema = z.object({
  destination: z.object({
    name: z.string().trim().min(1, 'Destination name is required').max(150),
    latitude: latitudeSchema.default(16.5062),
    longitude: longitudeSchema.default(80.648),
    address: z.string().trim().max(300).optional(),
  }),
  startLocation: z.object({
    name: z.string().trim().max(150).optional().default('Home Zone'),
    latitude: latitudeSchema.default(16.4614),
    longitude: longitudeSchema.default(80.5069),
    address: z.string().trim().max(300).optional(),
  }).optional(),
  startTime: z.union([z.string(), z.date()]).optional(),
  estimatedMinutes: z.coerce.number().min(1).max(1440).optional().default(25),
  distanceKm: z.coerce.number().min(0).max(5000).optional(),
  transportMode: z.enum(['Car', 'Transit', 'Walking', 'Bicycle']).optional().default('Transit'),
  notes: z.string().trim().max(500).optional().default(''),
  waypoints: z.array(z.any()).optional().default([]),
  accessibilityNeeds: z.array(z.string().trim().max(60)).max(10).optional().default([]),
});

export const updateTripLocationSchema = z.object({
  location: locationPointSchema,
});

export const completeTripSchema = z.object({
  endLocation: locationPointSchema.optional(),
});

export const sosTriggerSchema = z.object({
  latitude: latitudeSchema.optional(),
  longitude: longitudeSchema.optional(),
  note: z.string().trim().max(300).optional(),
});

export const tripCheckInSchema = z.object({
  extraMinutes: z.coerce.number().int().min(5).max(120).optional().default(15),
  note: z.string().trim().max(200).optional(),
});

// User schemas
export const updateHomeZoneSchema = z.object({
  name: z.string().trim().min(1).max(100).optional().default('Home'),
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  radius: z.coerce.number().min(50).max(5000).optional().default(200),
  address: z.string().trim().max(300).optional().default(''),
});

export const pushTokenSchema = z.object({
  pushToken: z.string().trim().min(10, 'pushToken is required').max(300),
});

// AI Copilot schemas
export const safetyAdviceSchema = z.object({
  originName: z.string().trim().min(1).max(120).optional().default('Home Safe Zone'),
  originLat: latitudeSchema.optional().default(16.4614),
  originLon: longitudeSchema.optional().default(80.5069),
  destinationName: z.string().trim().min(1).max(120).optional().default('Selected Destination'),
  destinationLat: latitudeSchema.optional().default(16.5062),
  destinationLon: longitudeSchema.optional().default(80.648),
  transportMode: z.enum(['Car', 'Transit', 'Walking', 'Bicycle']).optional().default('Car'),
  distanceKm: z.coerce.number().min(0.1).max(2000).optional().default(5.0),
  hourOfDay: z.coerce.number().int().min(0).max(23).optional(),
  userQuery: z.string().trim().max(1000).optional(),
  wheelchairFriendly: z.boolean().optional().default(false),
});

// Payment schemas
export const createCheckoutSchema = z.object({
  planId: z.enum(['plan_free', 'plan_family_shield_plus']).optional().default('plan_family_shield_plus'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export const idParamSchema = z.object({
  id: z.string().trim().min(1, 'Resource ID is required').max(128),
});
