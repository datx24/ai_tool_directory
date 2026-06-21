/**
 * Application configuration - loads from environment variables
 */
require('dotenv').config();

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  siteUrl: process.env.SITE_URL || 'http://localhost:3000',
  siteName: process.env.SITE_NAME || 'AI Tools Directory',

  session: {
    secret: process.env.SESSION_SECRET || 'fallback-secret-key',
    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@aitools.dev',
    password: process.env.ADMIN_PASSWORD || 'Admin123!@#',
    name: process.env.ADMIN_NAME || 'Admin',
  },

  adsense: {
    clientId: process.env.ADSENSE_CLIENT_ID || '',
    slotId: process.env.ADSENSE_SLOT_ID || '',
  },

  ga: {
    trackingId: process.env.GA_TRACKING_ID || '',
  },

  pagination: {
    defaultLimit: 12,
    maxLimit: 50,
  },

  rateLimit: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
  },

  upload: {
    maxSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
  },
};
