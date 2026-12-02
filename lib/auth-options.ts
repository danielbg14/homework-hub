
import type { BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

export function createAuthOptions(
  disableSignUp = true
): BetterAuthOptions {
  const appUrl = process.env.BETTER_AUTH_URL;

  if (process.env.NODE_ENV === "production" && !appUrl) {
    throw new Error(
      "BETTER_AUTH_URL must be configured in production."
    );
  }

  return {
    database: prismaAdapter(prisma, { provider: "postgresql" }),

    emailAndPassword: {
      enabled: true,
      disableSignUp,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const allowedEmail = process.env.ADMIN_EMAIL?.toLowerCase();

            if (
              !allowedEmail ||
              user.email.toLowerCase() !== allowedEmail
            ) {
              throw new Error("Public registration is disabled.");
            }

            return { data: user };
          },
        },
      },
    },

    trustedOrigins: [
      appUrl || "http://localhost:3000",
    ],

    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },

    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": {
          window: 60,
          max: 5,
        },
      },
    },
  };
}