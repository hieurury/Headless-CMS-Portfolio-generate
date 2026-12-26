import { json, type RequestHandler } from 'express';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpExceptionFilter } from './filters/http-exception.filter';

export function configureHttp(app: INestApplication) {
  // ─── Global Prefix ───────────────────────────────────────────────
  app.setGlobalPrefix('api/v1');

  // ─── CORS ────────────────────────────────────────────────────────
  app.enableCors({
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      'https://cms.hieurury.id.vn',
    ],
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  // Nest detects registered parsers by function name. Keep its global JSON
  // parser in place. A detached template must also fit when saved as a page.
  const parse = json({ limit: '1mb' });
  const designBody: RequestHandler = (req, res, next) => parse(req, res, next);
  app.use('/api/v1/portfolios/:portfolioId/design/draft', designBody);
  app.use('/api/v1/templates', designBody);
  app.use('/api/v1/portfolios/:portfolioId/pages', designBody);
  app.use('/api/v1/projects/:projectId/pages', designBody);
  app.use('/api/v1/projects/:projectId/preview-layout', designBody);

  // ─── Global Validation Pipe ──────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown properties
      forbidNonWhitelisted: true, // Throw on unknown properties
      transform: true, // Auto-transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // ─── Global Exception Filter ─────────────────────────────────────
  app.useGlobalFilters(new HttpExceptionFilter());
}
