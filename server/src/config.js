import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** Thực hiện chức năng port. */
function port(name, fallback) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(name + ' phải là cổng TCP hợp lệ.');
  }
  return value;
}

/** Thực hiện chức năng flag. */
function flag(name, fallback) {
  const value = process.env[name];
  if (value == null) return fallback;
  if (value !== 'true' && value !== 'false') throw new Error(name + ' cần true hoặc false.');
  return value === 'true';
}

export const config = {
  port: port('PORT', 3000),
  origins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:4186')
    .split(',').map(value => value.trim()).filter(Boolean),
  otpDebug: process.env.NODE_ENV !== 'production' && flag('OTP_DEBUG', false),
  db: {
    server: process.env.DB_SERVER || 'localhost',
    port: port('DB_PORT', 14330),
    database: process.env.DB_NAME || 'MayStudio',
    user: process.env.DB_USER || 'maystudio_app',
    password: process.env.DB_PASSWORD,
    options: {
      encrypt: flag('DB_ENCRYPT', true),
      trustServerCertificate: flag('DB_TRUST_CERT', true),
      useUTC: true,
      enableArithAbort: true,
      abortTransactionOnError: true,
    },
    connectionTimeout: 6000,
    requestTimeout: 30000,
    pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  },
};
