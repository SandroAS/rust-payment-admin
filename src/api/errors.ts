import type { ApiErrorBody, ApiErrorCode } from './types';

/** Client-side codes for failures that never reached (or were not understood from) the API. */
export type ClientErrorCode = 'network_error' | 'unknown_error';

const STATUS_TO_CODE: Record<number, ApiErrorCode> = {
  401: 'unauthorized',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  422: 'validation_error',
  500: 'internal_error',
  502: 'gateway_error',
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | ClientErrorCode;

  constructor(status: number, code: ApiErrorCode | ClientErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const error = (value as { error: unknown }).error;
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { code?: unknown }).code === 'string' &&
    typeof (error as { message?: unknown }).message === 'string'
  );
}

/** Maps a non-2xx response body to an ApiError, falling back to the HTTP status when the body is not the contract envelope. */
export function toApiError(status: number, body: unknown): ApiError {
  if (isApiErrorBody(body)) {
    return new ApiError(status, body.error.code, body.error.message);
  }
  const code = STATUS_TO_CODE[status] ?? 'unknown_error';
  return new ApiError(status, code, `Request failed with status ${status}`);
}

/** Human-friendly message for any thrown value. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}
