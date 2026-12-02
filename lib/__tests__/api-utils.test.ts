import { describe, expect, it } from "vitest";
import {
  homeworkCreateSchema,
  homeworkUpdateSchema,
  parseDate,
  subjectCreateSchema,
  subjectUpdateSchema,
} from "../api-utils";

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

  it("accepts subject names but rejects custom colors", () => {
    expect(subjectCreateSchema.safeParse({ name: "Математика" }).success).toBe(true);
    expect(subjectCreateSchema.safeParse({ name: "Математика", color: "#123ABC" }).success).toBe(false);
    expect(subjectUpdateSchema.safeParse({ name: "Биология", color: "#123ABC" }).success).toBe(false);
  });
});
