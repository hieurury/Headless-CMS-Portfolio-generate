import { Logger } from '@nestjs/common';

type Stage = 'intent' | 'copywriter' | 'layout' | 'administrator';
const logger = new Logger('Gemini');

// Never serialize the SDK exception. Its message can contain the request URL,
// headers, model output or input text. Only emit known codes and numbers.
const reasons = new Set([
  'API_KEY_INVALID',
  'API_KEY_EXPIRED',
  'API_KEY_SERVICE_BLOCKED',
  'API_KEY_HTTP_REFERRER_BLOCKED',
  'API_KEY_IP_ADDRESS_BLOCKED',
  'API_KEY_ANDROID_APP_BLOCKED',
  'API_KEY_IOS_APP_BLOCKED',
  'SERVICE_DISABLED',
  'BILLING_DISABLED',
  'CONSUMER_INVALID',
  'RATE_LIMIT_EXCEEDED',
  'QUOTA_EXCEEDED',
  'ACCESS_TOKEN_EXPIRED',
  'ACCESS_TOKEN_SCOPE_INSUFFICIENT',
  'LOCATION_POLICY_VIOLATED',
  'ECONNRESET',
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_SOCKET',
  'OUTPUT_PARSING_FAILURE',
  'SAFETY',
  'BLOCKLIST',
  'PROHIBITED_CONTENT',
  'MAX_TOKENS',
  'RECITATION',
  'MALFORMED_FUNCTION_CALL',
]);
const statuses = new Set([
  'INVALID_ARGUMENT',
  'FAILED_PRECONDITION',
  'UNAUTHENTICATED',
  'PERMISSION_DENIED',
  'NOT_FOUND',
  'RESOURCE_EXHAUSTED',
  'CANCELLED',
  'INTERNAL',
  'UNAVAILABLE',
  'DEADLINE_EXCEEDED',
  'ABORTED',
]);
const httpReasons: Partial<Record<number, string>> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  408: 'REQUEST_TIMEOUT',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_SERVER_ERROR',
  502: 'BAD_GATEWAY',
  503: 'SERVICE_UNAVAILABLE',
  504: 'GATEWAY_TIMEOUT',
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

function messageReason(message: string) {
  if (/api key (?:not valid|is invalid)/i.test(message))
    return 'API_KEY_INVALID';
  if (/api key (?:has )?expired/i.test(message)) return 'API_KEY_EXPIRED';
  if (/reported as leaked/i.test(message)) return 'API_KEY_REPORTED_LEAKED';
  if (/model.{0,160}(?:not found|not supported for)/i.test(message))
    return 'MODEL_NOT_FOUND_OR_UNSUPPORTED';
  if (/high demand|overloaded|at capacity/i.test(message))
    return 'MODEL_OVERLOADED';
  if (/quota exceeded|exceeded your current quota/i.test(message))
    return 'QUOTA_EXCEEDED';
  if (/rate limit exceeded/i.test(message)) return 'RATE_LIMIT_EXCEEDED';
  if (
    /invalid json payload|response_schema|function_declarations/i.test(message)
  )
    return 'INVALID_REQUEST_SCHEMA';
  if (/input token count|maximum number of tokens/i.test(message))
    return 'TOKEN_LIMIT';
  if (/user location is not supported/i.test(message))
    return 'UNSUPPORTED_LOCATION';
  if (/request aborted/i.test(message)) return 'REQUEST_ABORTED';
  if (/timed? ?out|deadline exceeded/i.test(message)) return 'TIMEOUT';
  if (/fetch failed/i.test(message)) return 'NETWORK_ERROR';
}

export function geminiDiagnostic(error: unknown) {
  let httpStatus: number | undefined;
  let providerStatus: string | undefined;
  let reason: string | undefined;
  let inferred: string | undefined;
  let retryAfterSeconds: number | undefined;
  // The Google SDK uses status/errorDetails. Wrappers may nest the
  // original RPC response in cause or response.data.error.
  const pending = [error];
  const seen = new Set<unknown>();
  while (pending.length && seen.size < 12) {
    const current = pending.shift();
    if (!current || seen.has(current)) continue;
    seen.add(current);
    const item = record(current);
    const response = record(item.response);
    pending.push(
      item.cause,
      item.lastError,
      item.error,
      response.data,
      item.response,
    );
    const message =
      typeof current === 'string'
        ? current
        : typeof item.message === 'string'
          ? item.message
          : '';
    for (const code of [item.status, item.statusCode, item.code]) {
      if (
        typeof code === 'number' &&
        Number.isInteger(code) &&
        code >= 400 &&
        code < 600
      )
        httpStatus ??= code;
      if (typeof code === 'string' && /^[45]\d\d$/.test(code))
        httpStatus ??= Number(code);
      if (typeof code === 'string' && statuses.has(code))
        providerStatus ??= code;
    }
    const details = item.errorDetails ?? item.details;
    for (const detail of Array.isArray(details) ? details : []) {
      const { reason: code, retryDelay } = record(detail);
      if (typeof code === 'string' && reasons.has(code)) reason ??= code;
      if (
        typeof retryDelay === 'string' &&
        /^\d{1,6}(?:\.\d{1,9})?s$/.test(retryDelay)
      )
        retryAfterSeconds ??= Number(retryDelay.slice(0, -1));
    }
    const feedback = record(response.promptFeedback);
    const first = Array.isArray(response.candidates)
      ? record(response.candidates[0])
      : {};
    for (const code of [
      item.reason,
      item.code,
      item.lc_error_code,
      feedback.blockReason,
      first.finishReason,
    ]) {
      if (typeof code === 'string' && reasons.has(code)) reason ??= code;
    }
    if (item.name === 'ZodError') reason ??= 'SCHEMA_VALIDATION_FAILED';
    if (item.name === 'OutputParserException')
      reason ??= 'OUTPUT_PARSING_FAILURE';
    if (item.name === 'AbortError') reason ??= 'REQUEST_ABORTED';
    if (item.name === 'TimeoutError') reason ??= 'TIMEOUT';
    inferred ??= messageReason(message.slice(0, 4096));
  }
  return {
    httpStatus,
    providerStatus,
    reason:
      reason ??
      inferred ??
      providerStatus ??
      (httpStatus && httpReasons[httpStatus]) ??
      'UNCLASSIFIED',
    reasonSource: reason
      ? 'code'
      : inferred
        ? 'message_pattern'
        : providerStatus || httpStatus
          ? 'status'
          : 'unknown',
    retryAfterSeconds,
  };
}

// Propagate only the existing public error through LangChain's tool stack.
export class GeminiCallFailure extends Error {
  constructor() {
    super('AI generation failed');
  }
}

export async function invokeGemini<T>(
  stage: Stage,
  call: () => Promise<T>,
): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof GeminiCallFailure) throw error;
    logger.error(JSON.stringify({ stage, ...geminiDiagnostic(error) }));
    throw new GeminiCallFailure();
  }
}
