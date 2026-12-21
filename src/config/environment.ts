export const requiredKeys = [
  'PORT',
  'NODE_ENV',
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'JWT_ACCESS_EXPIRES_IN',
  'JWT_REFRESH_EXPIRES_IN',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_FROM',
  'SMTP_USERNAME',
  'SMTP_PASSWORD',
  'SMTP_AUTH',
  'SMTP_STARTTLS',
  'FRONTEND_URL',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
] as const;
type EnvironmentKey = (typeof requiredKeys)[number];

export function requiredEnv(key: EnvironmentKey): string {
  const value = process.env[key];
  if (!value?.trim()) throw new Error(`Missing environment variable: ${key}`);
  return value;
}

export function validateEnvironment() {
  const missing = requiredKeys.filter((key) => !process.env[key]?.trim());
  if (missing.length)
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  const smtpPort = Number(requiredEnv('SMTP_PORT'));
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535)
    throw new Error('Invalid SMTP_PORT');
  if (requiredEnv('SMTP_AUTH') !== 'true')
    throw new Error('Authenticated SMTP is required');
  if (!['true', 'false'].includes(requiredEnv('SMTP_STARTTLS')))
    throw new Error('Invalid SMTP_STARTTLS');
  if ((smtpPort === 465) === (requiredEnv('SMTP_STARTTLS') === 'true'))
    throw new Error(
      'Use implicit TLS on port 465 and STARTTLS on submission ports',
    );
  const port = Number(requiredEnv('PORT'));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Invalid PORT');
  if (requiredEnv('JWT_ACCESS_SECRET') === requiredEnv('JWT_REFRESH_SECRET'))
    throw new Error('JWT secrets must be distinct');
  if (!/^mongodb(?:\+srv)?:\/\//.test(requiredEnv('MONGODB_URI')))
    throw new Error('Invalid MONGODB_URI');
  if (
    !URL.canParse(requiredEnv('FRONTEND_URL')) ||
    !/^https?:\/\//.test(requiredEnv('FRONTEND_URL'))
  )
    throw new Error('Invalid FRONTEND_URL');
}
