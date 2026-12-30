import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("F15 - API configuration branches", () => {
  it("uses a configured API base URL", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.com");
    vi.resetModules();

    const { api } = await import("@/api/api");

    expect(api.defaults.baseURL).toBe("https://api.example.com");
  });

  it("allows Axios to use the fallback URL behavior when no base URL is configured", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "");
    vi.resetModules();
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const { api } = await import("@/api/api");

    expect(api.defaults.baseURL).toBe("");
    expect(warnSpy).toHaveBeenCalledWith(
      "⚠️ VITE_API_BASE_URL is not defined in .env"
    );
  });
});
