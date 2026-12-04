import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
    }),
  });
}

function hasPasswordChangeLog(client: PrismaClient) {
  return (
    typeof (
      client as PrismaClient & {
        passwordChangeLog?: { create?: unknown };
      }
    ).passwordChangeLog?.create === "function"
  );
}

function getPrismaClient() {
  const cached = globalForPrisma.prisma;

  // After `prisma generate`, Next can keep a stale global client without new delegates.
  if (cached && hasPasswordChangeLog(cached)) {
    return cached;
  }

  const client = createPrismaClient();

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }

  return client;
}

export const prisma = getPrismaClient();
