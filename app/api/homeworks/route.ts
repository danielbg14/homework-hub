import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin";
import {
  homeworkCreateSchema,
  isPrismaError,
  parseDate,
  readJsonObject,
  validateJson,
  verifyRequestOrigin,
} from "@/lib/api-utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const wantsAdminScope = searchParams.get("scope") === "admin";
    const isAdmin = wantsAdminScope ? await isAdminRequest() : false;

    const homeworks = await prisma.homework.findMany({
      where: isAdmin ? undefined : { archivedAt: null },
      include: { subject: true },
      orderBy: [{ dueAt: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json(homeworks);
  } catch {
    return NextResponse.json(
      { error: "Възникна грешка при зареждането на домашните работи." },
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
  const validated = validateJson(body, homeworkCreateSchema);
  if (!validated.ok) return validated.response;

  const { title, content, subjectId, dueAt: dueAtValue } = validated.data;
  const dueAt = parseDate(dueAtValue);

  if (!dueAt) {
    return NextResponse.json(
      { error: "Невалиден предмет или срок." },
      { status: 400 }
    );
  }

  try {
    const homework = await prisma.homework.create({
      data: { title, content, subjectId, dueAt },
      include: { subject: true },
    });

    return NextResponse.json(homework, { status: 201 });
  } catch (error) {
    if (isPrismaError(error, "P2003")) {
      return NextResponse.json(
        { error: "Избраният предмет не съществува." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Възникна грешка при записването." },
      { status: 500 }
    );
  }
}
