import { requiredEnv } from './config/environment';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { configureHttp } from './common/configure-http';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  configureHttp(app);

  // ─── Start ───────────────────────────────────────────────────────
  const port = Number(requiredEnv('PORT'));
  await app.listen(port);

  logger.log(`🚀 CMS API running on: http://localhost:${port}/api/v1`);
  logger.log(`📦 Environment: ${requiredEnv('NODE_ENV')}`);
}

void bootstrap();
