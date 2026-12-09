import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || '*',

  // Databases & Cache
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/safetrip',
  DATABASE_URL: process.env.DATABASE_URL || '',
  REDIS_URL: process.env.REDIS_URL || '',

  // Security & Auth
  JWT_SECRET: process.env.JWT_SECRET || 'saferoute_super_secret_jwt_key_2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',

  // AI & LLM (Gemini)
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  GEMINI_EMBEDDING_MODEL: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
  AI_DAILY_BUDGET_USD: Number(process.env.AI_DAILY_BUDGET_USD) || 1.0,

  // Payments (Stripe)
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY || '',
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET || 'whsec_safetrip_local_dev_secret',

  // Uploads
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',

  // Twilio SMS Integration
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER || '',

  // Expo Push Notifications
  EXPO_ACCESS_TOKEN: process.env.EXPO_ACCESS_TOKEN || '',

  // Webhook integration (Discord, Slack, or Custom endpoint)
  ALERT_WEBHOOK_URL: process.env.ALERT_WEBHOOK_URL || '',
};
