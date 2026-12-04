import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api.js";

describe("API connection errors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("explains how to fix an unreachable backend during registration", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(api.register({
      email: "person@example.com",
      password: "secure-password",
    })).rejects.toThrow(
      "Cannot connect to the backend at https://localhost:8443. Start the Spring Boot backend and confirm it is connected to PostgreSQL, then try again.",
    );
  });
});
