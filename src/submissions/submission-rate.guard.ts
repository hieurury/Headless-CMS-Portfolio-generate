import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request, Response } from 'express';

const windowMs = 60_000;
const maxAttempts = 20;
const maxBuckets = 10_000;

@Injectable()
export class SubmissionRateGuard implements CanActivate {
  // Fixed expiry keeps the map in expiry order. Never evict an active
  // bucket to admit a new one, otherwise rotating keys bypasses the limit.
  private readonly buckets = new Map<
    string,
    { expires: number; hits: number }
  >();

  canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<Request<{ projectId: string }>>();
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (bucket.expires > now) break;
      this.buckets.delete(key);
    }
    const project = request.params.projectId.toLowerCase();
    const key = `${request.ip}/${/^[a-f0-9]{24}$/.test(project) ? project : 'invalid'}`;
    const current = this.buckets.get(key);
    if (
      current ? current.hits >= maxAttempts : this.buckets.size >= maxBuckets
    ) {
      const retryMs = current ? current.expires - now : windowMs;
      http
        .getResponse<Response>()
        .setHeader('Retry-After', Math.ceil(retryMs / 1000));
      throw new HttpException(
        'Too many submissions',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (current) current.hits++;
    else this.buckets.set(key, { hits: 1, expires: now + windowMs });
    return true;
  }
}
