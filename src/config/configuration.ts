import { requiredEnv, validateEnvironment } from './environment';

export default () => {
  validateEnvironment();
  return {
    port: Number(requiredEnv('PORT')),
    mongodbUri: requiredEnv('MONGODB_URI'),
    jwt: {
      accessSecret: requiredEnv('JWT_ACCESS_SECRET'),
      accessExpiresIn: requiredEnv('JWT_ACCESS_EXPIRES_IN'),
      refreshSecret: requiredEnv('JWT_REFRESH_SECRET'),
      refreshExpiresIn: requiredEnv('JWT_REFRESH_EXPIRES_IN'),
    },
    email: {
      host: requiredEnv('SMTP_HOST'),
      port: Number(requiredEnv('SMTP_PORT')),
      from: requiredEnv('SMTP_FROM'),
      user: requiredEnv('SMTP_USERNAME'),
      password: requiredEnv('SMTP_PASSWORD'),
      startTls: requiredEnv('SMTP_STARTTLS') === 'true',
    },
  };
};
