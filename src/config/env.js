const path = require('path');
const dotenv = require('dotenv');

const nodeEnv = process.env.NODE_ENV || 'development';

// Loads .env.development / .env.qa depending on NODE_ENV (set with cross-env)
dotenv.config({ path: path.resolve(process.cwd(), `.env.${nodeEnv}`) });
dotenv.config(); // optional fallback .env (does not override existing values)

const required = ['MONGO_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3000,
  appUrl: process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`,
  mongoUri: process.env.MONGO_URI,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  upload: {
    maxFileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024,
  },
  mail: {
    resendApiKey: process.env.RESEND_API_KEY,
    from: process.env.MAIL_FROM || 'ApiCenar <onboarding@resend.dev>',
  },
  defaultAdmin: {
    userName: (process.env.DEFAULT_ADMIN_USERNAME || 'admin').toLowerCase(),
    email: (process.env.DEFAULT_ADMIN_EMAIL || 'admin@apicenar.com').toLowerCase(),
    password: process.env.DEFAULT_ADMIN_PASSWORD || 'Admin123!',
    firstName: process.env.DEFAULT_ADMIN_FIRSTNAME || 'System',
    lastName: process.env.DEFAULT_ADMIN_LASTNAME || 'Admin',
  },
};
