// Parses API JSON safely and surfaces server-provided errors to client features.

/**
 * Reads a JSON response and throws a useful error for invalid or failed responses.
 */
export async function parseApiResponse(response: Response): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (typeof body === "object" && body !== null && "error" in body) {
    const error = body.error;
    if (typeof error === "string") throw new Error(error);
  }
  if (!response.ok) throw new Error("The request could not be completed.");
  return body;
}
