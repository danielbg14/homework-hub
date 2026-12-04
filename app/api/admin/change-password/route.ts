import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getClientIp } from "@/lib/client-ip";
import { changePasswordSchema } from "@/lib/password-change";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  readJsonObject,
  validateJson,
  verifyRequestOrigin,
} from "@/lib/api-utils";

export async function POST(request: Request) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  const headerList = await headers();
  const session = await auth.api.getSession({ headers: headerList });
  const allowedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (
    !session ||
    !allowedEmail ||
    session.user.email.trim().toLowerCase() !== allowedEmail
  ) {
    return NextResponse.json(
      { error: "Неоторизиран достъп." },
      { status: 401 }
    );
  }

  const ip = getClientIp(headerList) ?? "unknown";
  const rate = consumeRateLimit(`password-change:${session.user.id}:${ip}`, {
    windowMs: 15 * 60 * 1000,
    max: 5,
  });

  if (!rate.ok) {
    return NextResponse.json(
      {
        error:
          "Твърде много опити за смяна на парола. Опитайте отново по-късно.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      }
    );
  }

  const parsed = await readJsonObject(request);
  if (!parsed.ok) return parsed.response;

  const validated = validateJson(parsed.data, changePasswordSchema);
  if (!validated.ok) return validated.response;

  const { currentPassword, newPassword } = validated.data;

  try {
    await auth.api.changePassword({
      body: {
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      },
      headers: headerList,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Не успяхме да сменим паролата. Проверете текущата парола и опитайте отново.",
      },
      { status: 400 }
    );
  }

  try {
    await prisma.passwordChangeLog.create({
      data: {
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        ipAddress: getClientIp(headerList),
        userAgent: headerList.get("user-agent"),
      },
    });
  } catch (error) {
    console.error("password_change_log write failed", error);
    return NextResponse.json(
      {
        success: true,
        auditLogged: false,
        error:
          "Паролата е сменена, но записът в дневника не успя. Проверете логовете.",
      },
      { status: 200 }
    );
  }

  return NextResponse.json({ success: true, auditLogged: true });
}
