// Parses API JSON safely and surfaces server-provided errors to client features.

export class ApiResponseError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiResponseError";
  }
}

/**
 * Reads a JSON response and throws a useful error for invalid or failed responses.
 */
export async function parseApiResponse(response: Response): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiResponseError(
      "The server returned an invalid response.",
      response.status,
    );
  }
  if (typeof body === "object" && body !== null && "error" in body) {
    const error = body.error;
    if (typeof error === "string") {
      throw new ApiResponseError(error, response.status);
    }
  }
  if (!response.ok) {
    throw new ApiResponseError(
      "The request could not be completed.",
      response.status,
    );
  }
  return body;
}
