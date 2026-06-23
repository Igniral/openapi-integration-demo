/**
 * Structured error from Igniral APP API responses.
 * Includes HTTP status and a flag when the tenant is in read-only mode.
 */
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

/**
 * Detects Igniral plan limit messages that block write operations.
 * @param message - Error message from API or auth response
 * @returns True when the message indicates read-only / application limit exceeded
 */
export function isReadOnlyLimitMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes('read-only mode') || lower.includes('application limit exceeded');
}

/**
 * Extracts a user-facing message from any thrown value.
 * @param error - Unknown catch value
 * @returns Error message string safe to display in UI
 */
export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
}

/**
 * Builds an ApiError from a non-OK HTTP response body.
 * @param status - HTTP status code
 * @param body - Parsed JSON body or null
 * @returns ApiError with message from body or generic fallback
 */
export function parseApiErrorResponse(
  status: number,
  body: { message?: string; error?: string } | null,
): ApiError {
  const message = body?.message || body?.error || `API error: ${status}`;
  return new ApiError(message, status);
}
