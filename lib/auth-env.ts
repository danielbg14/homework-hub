/** Validates auth-related env that must be present in production. */
export function assertProductionAuthEnv(
  env: NodeJS.ProcessEnv = process.env
): void {
  if (env.NODE_ENV !== "production") return;

  if (!env.BETTER_AUTH_URL?.trim()) {
    throw new Error("BETTER_AUTH_URL must be configured in production.");
  }

  const secret = env.BETTER_AUTH_SECRET?.trim() ?? "";
  if (secret.length < 32) {
    throw new Error(
      "BETTER_AUTH_SECRET must be at least 32 characters in production."
    );
  }
}
