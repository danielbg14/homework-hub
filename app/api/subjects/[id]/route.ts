import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin";
import {
  isPrismaError,
  readJsonObject,
  subjectUpdateSchema,
  validateJson,
  verifyRequestOrigin,
} from "@/lib/api-utils";

type Context = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: Context) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Неоторизиран достъп." }, { status: 401 });
  }

  const { id } = await params;
  if (!id || id.length > 191) {
    return NextResponse.json({ error: "Невалиден идентификатор." }, { status: 400 });
  }

  const result = await readJsonObject(request);
  if (!result.ok) return result.response;

  const validated = validateJson(result.data, subjectUpdateSchema);
  if (!validated.ok) return validated.response;

  try {
    const subject = await prisma.subject.update({
      where: { id },
      data: validated.data,
    });
    return NextResponse.json(subject);
  } catch (error) {
    if (isPrismaError(error, "P2025")) {
      return NextResponse.json({ error: "Предметът не беше намерен." }, { status: 404 });
    }
    if (isPrismaError(error, "P2002")) {
      return NextResponse.json({ error: "Предметът вече съществува." }, { status: 409 });
    }
    return NextResponse.json({ error: "Възникна грешка при редактирането." }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Неоторизиран достъп." }, { status: 401 });
  }

  const { id } = await params;
  if (!id || id.length > 191) {
    return NextResponse.json({ error: "Невалиден идентификатор." }, { status: 400 });
  }

  try {
    await prisma.subject.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (isPrismaError(error, "P2025")) {
      return NextResponse.json({ error: "Предметът не беше намерен." }, { status: 404 });
    }
    if (isPrismaError(error, "P2003")) {
      return NextResponse.json(
        { error: "Предметът има домашни и не може да бъде изтрит." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Възникна грешка при изтриването." }, { status: 500 });
  }
}
