import type { BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { assertProductionAuthEnv } from "@/lib/auth-env";
import { prisma } from "@/lib/prisma";

export function createAuthOptions(
  disableSignUp = true
): BetterAuthOptions {
  assertProductionAuthEnv();

  const appUrl = process.env.BETTER_AUTH_URL;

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
        "/change-password": {
          window: 60 * 15,
          max: 5,
        },
      },
    },
  };
}
