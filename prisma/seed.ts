import "dotenv/config";
import { betterAuth } from "better-auth";
import { prisma } from "../lib/prisma";
import { createAuthOptions } from "../lib/auth-options";

const seedAuth = betterAuth(createAuthOptions(false));

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "Администратор";

  if (!email || !password) {
    throw new Error(
      "Задайте ADMIN_EMAIL и ADMIN_PASSWORD в .env преди seed."
    );
  }

  if (password.length < 12 || password.length > 128) {
    throw new Error(
      "ADMIN_PASSWORD трябва да е между 12 и 128 символа."
    );
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!existing) {
    await seedAuth.api.signUpEmail({
      body: {
        name,
        email: normalizedEmail,
        password,
      },
    });

    console.log(`Създаден е администратор: ${normalizedEmail}`);
  } else {
    console.log(`Администраторът вече съществува: ${normalizedEmail}`);
  }

  const subjects = [
    "Български език и литература",
    "Математика",
    "Английски език",
    "История и цивилизации",
    "География и икономика",
    "Биология и здравно образование",
    "Физика и астрономия",
    "Химия и опазване на околната среда",
    "Информационни технологии",
  ];

  for (const subject of subjects) {
    await prisma.subject.upsert({
      where: { name: subject },
      update: {},
      create: { name: subject },
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });