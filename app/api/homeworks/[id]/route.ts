import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminRequest } from "@/lib/admin";
import {
  homeworkUpdateSchema,
  isPrismaError,
  parseDate,
  readJsonObject,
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
    return NextResponse.json(
      { error: "Неоторизиран достъп." },
      { status: 401 }
    );
  }

  const { id } = await params;

  if (!id || id.length > 191) {
    return NextResponse.json(
      { error: "Невалиден идентификатор." },
      { status: 400 }
    );
  }

  const result = await readJsonObject(request);

  if (!result.ok) return result.response;

  const body = result.data;
  const validated = validateJson(body, homeworkUpdateSchema);
  if (!validated.ok) return validated.response;

  const data: {
    title?: string;
    content?: string;
    subjectId?: string;
    dueAt?: Date;
    archivedAt?: Date | null;
  } = {};

  if (validated.data.title !== undefined) data.title = validated.data.title;
  if (validated.data.content !== undefined) data.content = validated.data.content;
  if (validated.data.subjectId !== undefined) data.subjectId = validated.data.subjectId;

  if (validated.data.dueAt !== undefined) {
    const date = parseDate(validated.data.dueAt);
    if (!date) return NextResponse.json({ error: "Невалиден срок." }, { status: 400 });
    data.dueAt = date;
  }

  if (validated.data.archived !== undefined) {
    data.archivedAt = validated.data.archived ? new Date() : null;
  }

  try {
    const homework = await prisma.homework.update({
      where: { id },
      data,
      include: { subject: true },
    });

    return NextResponse.json(homework);
  } catch (error) {
    if (isPrismaError(error, "P2025")) {
      return NextResponse.json(
        { error: "Домашната работа не беше намерена." },
        { status: 404 }
      );
    }

    if (isPrismaError(error, "P2003")) {
      return NextResponse.json(
        { error: "Избраният предмет не съществува." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Възникна грешка при редактирането." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const originError = verifyRequestOrigin(request);
  if (originError) return originError;

  if (!(await isAdminRequest())) {
    return NextResponse.json(
      { error: "Неоторизиран достъп." },
      { status: 401 }
    );
  }



  const { id } = await params;

  if (!id || id.length > 191) {
    return NextResponse.json(
      { error: "Невалиден идентификатор." },
      { status: 400 }
    );
  }

  try {
    await prisma.homework.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (isPrismaError(error, "P2025")) {
      return NextResponse.json(
        { error: "Домашната работа не беше намерена." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Възникна грешка при изтриването." },
      { status: 500 }
    );
  }
}