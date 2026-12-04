import { afterEach, describe, expect, it } from "vitest";
import {
  homeworkCreateSchema,
  homeworkUpdateSchema,
  parseDate,
  subjectCreateSchema,
  subjectUpdateSchema,
  verifyRequestOrigin,
} from "../api-utils";

const originalAuthUrl = process.env.BETTER_AUTH_URL;

afterEach(() => {
  if (originalAuthUrl === undefined) {
    delete process.env.BETTER_AUTH_URL;
  } else {
    process.env.BETTER_AUTH_URL = originalAuthUrl;
  }
});

describe("parseDate", () => {
  it("parses Sofia datetime-local values with the correct UTC offset", () => {
    expect(parseDate("2026-01-15T12:30")?.toISOString()).toBe("2026-01-15T10:30:00.000Z");
    expect(parseDate("2026-07-15T12:30")?.toISOString()).toBe("2026-07-15T09:30:00.000Z");
  });

  it("preserves explicit ISO timezone offsets", () => {
    expect(parseDate("2026-01-15T12:30:00+02:00")?.toISOString()).toBe("2026-01-15T10:30:00.000Z");
  });

  it("rejects invalid dates", () => {
    expect(parseDate("not-a-date")).toBeNull();
  });
});

describe("request schemas", () => {
  it("validates homework creation", () => {
    const result = homeworkCreateSchema.safeParse({
      title: "Упражнения",
      content: "Страница 20",
      subjectId: "subject-1",
      dueAt: "2026-07-15T12:30",
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown homework fields", () => {
    expect(homeworkCreateSchema.safeParse({
      title: "Упражнения",
      content: "Страница 20",
      subjectId: "subject-1",
      dueAt: "2026-07-15T12:30",
      admin: true,
    }).success).toBe(false);
  });

  it("requires at least one update field", () => {
    expect(homeworkUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("accepts archive toggles on homework updates", () => {
    expect(homeworkUpdateSchema.safeParse({ archived: true }).success).toBe(true);
    expect(homeworkUpdateSchema.safeParse({ archived: false }).success).toBe(true);
  });

  it("accepts subject names but rejects unknown fields", () => {
    expect(subjectCreateSchema.safeParse({ name: "Математика" }).success).toBe(true);
    expect(subjectCreateSchema.safeParse({ name: "Математика", color: "#123ABC" }).success).toBe(false);
    expect(subjectUpdateSchema.safeParse({ name: "Биология", extra: true }).success).toBe(false);
  });
});

describe("verifyRequestOrigin", () => {
  it("rejects requests without a trusted URL or origin", async () => {
    delete process.env.BETTER_AUTH_URL;
    const missingTrusted = verifyRequestOrigin(
      new Request("http://localhost:3000/api/homeworks", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      })
    );
    expect(missingTrusted?.status).toBe(403);

    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const missingOrigin = verifyRequestOrigin(
      new Request("http://localhost:3000/api/homeworks", { method: "POST" })
    );
    expect(missingOrigin?.status).toBe(403);
  });

  it("rejects mismatched origins", () => {
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const response = verifyRequestOrigin(
      new Request("http://localhost:3000/api/homeworks", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      })
    );
    expect(response?.status).toBe(403);
  });

  it("allows matching trusted origins", () => {
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const response = verifyRequestOrigin(
      new Request("http://localhost:3000/api/homeworks", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      })
    );
    expect(response).toBeNull();
  });
});
