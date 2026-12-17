import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  isProd,
  port: Number(process.env.PORT) || 4000,
  // Empty DATABASE_URL = in-memory Postgres emulator (pg-mem). Great for development and tests.
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  authProvider: process.env.AUTH_PROVIDER || (isProd ? 'firebase' : 'dev'),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  // In development a fixed code is accepted so you can log in without Firebase.
  devOtp: process.env.DEV_OTP === undefined ? (isProd ? '' : '123456') : process.env.DEV_OTP,
  // Return the OTP in the API response. Only ever true outside production.
  echoOtp: !isProd,
};

if (isProd && config.jwtSecret === 'dev-secret-change-me') {
  throw new Error('Set JWT_SECRET before running in production');
}

if (!['dev', 'firebase'].includes(config.authProvider)) {
  throw new Error('AUTH_PROVIDER must be either dev or firebase');
}

if (isProd && config.authProvider !== 'firebase') {
  throw new Error('Set AUTH_PROVIDER=firebase before running in production');
}

if (config.authProvider === 'firebase' && !config.firebaseProjectId) {
  throw new Error('Set FIREBASE_PROJECT_ID when AUTH_PROVIDER=firebase');
}
