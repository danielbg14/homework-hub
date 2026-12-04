import { NextResponse } from "next/server";
import { z, type ZodType } from "zod";

const MAX_BODY_SIZE = 64 * 1024;

type JsonResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: NextResponse };

export async function readJsonObject(
  request: Request
): Promise<JsonResult> {
  const contentLength = Number(request.headers.get("content-length"));

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_SIZE) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Заявката е прекалено голяма." },
        { status: 413 }
      ),
    };
  }

  if (!request.body) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Липсва съдържание на заявката." },
        { status: 400 }
      ),
    };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let body = "";
  let size = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > MAX_BODY_SIZE) {
        await reader.cancel();

        return {
          ok: false,
          response: NextResponse.json(
            { error: "Заявката е прекалено голяма." },
            { status: 413 }
          ),
        };
      }

      body += decoder.decode(value, { stream: true });
    }

    body += decoder.decode();

    const parsed: unknown = JSON.parse(body);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Невалиден формат на заявката." },
          { status: 400 }
        ),
      };
    }

    return {
      ok: true,
      data: parsed as Record<string, unknown>,
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Невалиден JSON формат." },
        { status: 400 }
      ),
    };
  } finally {
    reader.releaseLock();
  }
}

export function isPrismaError(
  error: unknown,
  code: string
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

export function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const input = value.trim();
  const localDateTime = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?:\:(\d{2}))?$/.exec(input);

  if (localDateTime) {
    const [, year, month, day, hour, minute, second = "0"] = localDateTime;
    const utcValue = Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second)
    );

    if (Number.isNaN(utcValue)) return null;

    const sofiaOffset = getSofiaOffset(utcValue);
    const date = new Date(utcValue - sofiaOffset);

    if (!Number.isNaN(date.getTime())) return date;
  }

  const date = new Date(input);

  return Number.isNaN(date.getTime()) ? null : date;
}

function getSofiaOffset(utcValue: number): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(utcValue)).map((part) => [part.type, part.value])
  );

  const asSofiaUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );

  return asSofiaUtc - utcValue;
}

export function validateJson<T>(
  data: Record<string, unknown>,
  schema: ZodType<T>
) {
  const result = schema.safeParse(data);

  if (!result.success) {
    const message = result.error.issues[0]?.message || "Невалидни данни.";

    return {
      ok: false as const,
      response: NextResponse.json({ error: message }, { status: 400 }),
    };
  }

  return { ok: true as const, data: result.data };
}

export const homeworkCreateSchema = z.object({
  title: z.string().trim().min(1, "Заглавието е задължително.").max(120, "Заглавието може да е най-много 120 символа."),
  content: z.string().trim().min(1, "Съдържанието е задължително.").max(10000, "Съдържанието може да е най-много 10 000 символа."),
  subjectId: z.string().trim().min(1, "Изберете предмет.").max(191, "Невалиден предмет."),
  dueAt: z.string().min(1, "Крайният срок е задължителен."),
}).strict();

export const homeworkUpdateSchema = z.object({
  title: z.string().trim().min(1, "Заглавието е задължително.").max(120, "Заглавието може да е най-много 120 символа.").optional(),
  content: z.string().trim().min(1, "Съдържанието е задължително.").max(10000, "Съдържанието може да е най-много 10 000 символа.").optional(),
  subjectId: z.string().trim().min(1, "Изберете предмет.").max(191, "Невалиден предмет.").optional(),
  dueAt: z.string().min(1, "Крайният срок е задължителен.").optional(),
  archived: z.boolean().optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "Няма подадени промени.");

export const subjectCreateSchema = z.object({
  name: z.string().trim().min(1, "Името трябва да бъде между 1 и 80 символа.").max(80, "Името трябва да бъде между 1 и 80 символа."),
}).strict();

export const subjectUpdateSchema = z.object({
  name: z.string().trim().min(1, "Името трябва да бъде между 1 и 80 символа.").max(80, "Името трябва да бъде между 1 и 80 символа.").optional(),
}).strict().refine((data) => Object.keys(data).length > 0, "Няма подадени промени.");

export function verifyRequestOrigin(
  request: Request
): NextResponse | null {
  const trustedUrl = process.env.BETTER_AUTH_URL;
  const requestOrigin = request.headers.get("origin");

  if (!trustedUrl || !requestOrigin) {
    return NextResponse.json(
      { error: "Заявката е от неразрешен произход." },
      { status: 403 }
    );
  }

  try {
    const trustedOrigin = new URL(trustedUrl).origin;
    const incomingOrigin = new URL(requestOrigin).origin;

    if (
      !["http:", "https:"].includes(new URL(trustedUrl).protocol) ||
      requestOrigin !== incomingOrigin ||
      incomingOrigin !== trustedOrigin
    ) {
      return NextResponse.json(
        { error: "Заявката е от неразрешен произход." },
        { status: 403 }
      );
    }

    return null;
  } catch {
    return NextResponse.json(
      { error: "Невалиден произход на заявката." },
      { status: 403 }
    );
  }
}