import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin";
import {
  isPrismaError,
  readJsonObject,
  subjectCreateSchema,
  validateJson,
  verifyRequestOrigin,
} from "@/lib/api-utils";

export async function GET() {
  try {
    const subjects = await prisma.subject.findMany({
      select: {
        id: true,
        name: true,
        color: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(subjects);
  } catch {
    return NextResponse.json(
      { error: "Възникна грешка при зареждането на предметите." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Неоторизиран достъп." },
      { status: 401 }
    );
  }

  const result = await readJsonObject(request);

  if (!result.ok) return result.response;

  const body = result.data;
  const validated = validateJson(body, subjectCreateSchema);
  if (!validated.ok) return validated.response;

  const { name } = validated.data;

  try {
    const subject = await prisma.subject.create({
      data: { name },
    });

    return NextResponse.json(subject, { status: 201 });
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return NextResponse.json(
        { error: "Предметът вече съществува." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Възникна грешка при създаването на предмета." },
      { status: 500 }
    );
  }
}