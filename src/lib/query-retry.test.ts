import { describe, expect, it } from "vitest";
import { ApiResponseError } from "@/lib/api-response";
import { shouldRetryQuery } from "@/lib/query-retry";

describe("shouldRetryQuery", () => {
  it("does not retry client errors", () => {
    expect(shouldRetryQuery(0, new ApiResponseError("Bad request", 400))).toBe(
      false,
    );
  });

  it("retries transient errors at most twice", () => {
    const error = new ApiResponseError("Server error", 503);
    expect(shouldRetryQuery(0, error)).toBe(true);
    expect(shouldRetryQuery(1, error)).toBe(true);
    expect(shouldRetryQuery(2, error)).toBe(false);
  });

  it("does not retry other errors after the retry limit", () => {
    expect(shouldRetryQuery(2, new Error("Network error"))).toBe(false);
  });
});
