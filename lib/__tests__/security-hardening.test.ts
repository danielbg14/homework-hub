import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  homeworkCreateSchema,
  homeworkUpdateSchema,
  verifyRequestOrigin,
} from "@/lib/api-utils";
import { assertProductionAuthEnv } from "@/lib/auth-env";
import { getClientIp } from "@/lib/client-ip";
import { buildContentSecurityPolicy } from "@/lib/csp";
import { changePasswordSchema } from "@/lib/password-change";
import { consumeRateLimit, resetRateLimits } from "@/lib/rate-limit";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  resetRateLimits();
  vi.restoreAllMocks();
});

describe("production auth env", () => {
  it("allows missing secret outside production", () => {
    expect(() =>
      assertProductionAuthEnv({
        NODE_ENV: "development",
      } as NodeJS.ProcessEnv)
    ).not.toThrow();
  });

  it("requires BETTER_AUTH_URL in production", () => {
    expect(() =>
      assertProductionAuthEnv({
        NODE_ENV: "production",
        BETTER_AUTH_SECRET: "x".repeat(32),
      } as NodeJS.ProcessEnv)
    ).toThrow(/BETTER_AUTH_URL/);
  });

  it("requires a long BETTER_AUTH_SECRET in production", () => {
    expect(() =>
      assertProductionAuthEnv({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://example.com",
        BETTER_AUTH_SECRET: "too-short",
      } as NodeJS.ProcessEnv)
    ).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("accepts valid production auth env", () => {
    expect(() =>
      assertProductionAuthEnv({
        NODE_ENV: "production",
        BETTER_AUTH_URL: "https://example.com",
        BETTER_AUTH_SECRET: "x".repeat(32),
      } as NodeJS.ProcessEnv)
    ).not.toThrow();
  });
});

describe("client IP trust rules", () => {
  beforeEach(() => {
    delete process.env.TRUST_PROXY;
    delete process.env.VERCEL;
  });

  it("ignores forwarded headers without a trusted proxy", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10",
      "x-real-ip": "203.0.113.11",
    });
    expect(getClientIp(headers)).toBeNull();
  });

  it("uses X-Forwarded-For when TRUST_PROXY=true", () => {
    process.env.TRUST_PROXY = "true";
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
    });
    expect(getClientIp(headers)).toBe("203.0.113.10");
  });

  it("trusts forwarded headers on Vercel", () => {
    process.env.VERCEL = "1";
    const headers = new Headers({ "x-real-ip": "198.51.100.7" });
    expect(getClientIp(headers)).toBe("198.51.100.7");
  });
});

describe("password-change rate limit", () => {
  it("allows up to max attempts then blocks", () => {
    const key = "password-change:user-1:1.2.3.4";
    for (let i = 0; i < 5; i += 1) {
      expect(
        consumeRateLimit(key, { windowMs: 60_000, max: 5 }).ok
      ).toBe(true);
    }
    const blocked = consumeRateLimit(key, { windowMs: 60_000, max: 5 });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.retryAfterSec).toBeGreaterThan(0);
    }
  });

  it("resets after the window expires", () => {
    const key = "password-change:user-2:5.6.7.8";
    const now = 1_000_000;
    for (let i = 0; i < 5; i += 1) {
      consumeRateLimit(key, { windowMs: 1_000, max: 5 }, now);
    }
    expect(consumeRateLimit(key, { windowMs: 1_000, max: 5 }, now).ok).toBe(
      false
    );
    expect(
      consumeRateLimit(key, { windowMs: 1_000, max: 5 }, now + 1_001).ok
    ).toBe(true);
  });
});

describe("changePasswordSchema", () => {
  it("rejects passwords shorter than 12 characters", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "short",
        newPassword: "also-short",
      }).success
    ).toBe(false);
  });

  it("rejects reusing the current password", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "same-password-12",
      newPassword: "same-password-12",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a valid password change payload", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "current-pass-12",
        newPassword: "brand-new-pass-12",
      }).success
    ).toBe(true);
  });

  it("rejects unknown fields", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "current-pass-12",
        newPassword: "brand-new-pass-12",
        extra: true,
      }).success
    ).toBe(false);
  });
});

describe("CSP builder", () => {
  it("uses nonce scripts without unsafe-inline in production", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "abc123",
      isProduction: true,
    });
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
  });

  it("allows unsafe-eval only outside production", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "devnonce",
      isProduction: false,
    });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("'nonce-devnonce'");
  });
});

describe("verifyRequestOrigin", () => {
  beforeEach(() => {
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
  });

  it("rejects missing origin", () => {
    const response = verifyRequestOrigin(
      new Request("http://localhost:3000/api/admin/change-password", {
        method: "POST",
      })
    );
    expect(response?.status).toBe(403);
  });

  it("rejects mismatched origin", () => {
    const response = verifyRequestOrigin(
      new Request("http://localhost:3000/api/admin/change-password", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      })
    );
    expect(response?.status).toBe(403);
  });

  it("allows trusted origin", () => {
    const response = verifyRequestOrigin(
      new Request("http://localhost:3000/api/admin/change-password", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      })
    );
    expect(response).toBeNull();
  });
});

describe("homework schemas security", () => {
  it("rejects unknown fields on create", () => {
    expect(
      homeworkCreateSchema.safeParse({
        title: "Тест",
        content: "Съдържание",
        subjectId: "subject-1",
        dueAt: "2026-07-15T12:30",
        role: "admin",
      }).success
    ).toBe(false);
  });

  it("accepts archive toggle without other fields", () => {
    expect(homeworkUpdateSchema.safeParse({ archived: true }).success).toBe(
      true
    );
  });
});
