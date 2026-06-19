/** Structured error from Igniral APP API responses. */
export class ApiError extends Error {
  readonly status: number;
  readonly readOnlyLimit: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.readOnlyLimit = isReadOnlyLimitMessage(message);
  }
}

export function isReadOnlyLimitMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('read-only mode') || lower.includes('application limit exceeded');
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
}

export function parseApiErrorResponse(
  status: number,
  body: { message?: string; error?: string } | null,
): ApiError {
  const message = body?.message || body?.error || `API error: ${status}`;
  return new ApiError(message, status);
}
