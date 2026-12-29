import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Global HTTP exception filter.
 * Returns consistent error response shape:
 * { statusCode, message, error, path, timestamp }
 */
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    const exceptionResponse = exception.getResponse();
    const message =
      typeof exceptionResponse === 'object' && 'message' in exceptionResponse
        ? exceptionResponse.message
        : exception.message;

    this.logger.error(
      `${request.method} ${request.path} → ${status}: ${JSON.stringify(message)}`,
    );

    response.status(status).json({
      statusCode: status,
      ...(typeof exceptionResponse === 'object' &&
        'fieldErrors' in exceptionResponse && {
          fieldErrors: exceptionResponse.fieldErrors,
        }),
      ...(typeof exceptionResponse === 'object' &&
        'fieldPath' in exceptionResponse &&
        typeof exceptionResponse.fieldPath === 'string' && {
          fieldPath: exceptionResponse.fieldPath,
        }),
      message,
      error: exception.name,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
