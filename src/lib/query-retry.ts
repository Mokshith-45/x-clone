import { ApiResponseError } from "@/lib/api-response";

/**
 * Retries transient query failures but stops immediately for client-side HTTP errors.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  const status =
    error instanceof ApiResponseError
      ? error.status
      : typeof error === "object" &&
          error !== null &&
          "status" in error &&
          typeof error.status === "number"
        ? error.status
        : undefined;

  if (status !== undefined && status >= 400 && status < 500) return false;
  return failureCount < 2;
}
