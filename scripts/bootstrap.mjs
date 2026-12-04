import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();

/** Run a shell command line (needed on Windows for pnpm.cmd). */
function run(commandLine, { env = process.env, allowFailure = false } = {}) {
  const result = spawnSync(commandLine, {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) {
    if (allowFailure) return result.status ?? 1;
    process.exit(result.status ?? 1);
  }
  return 0;
}

function ensureEnv(destRel) {
  const dest = join(root, destRel);
  const example = join(root, ".env.example");
  if (existsSync(dest)) {
    console.log(`keep ${destRel}`);
    return false;
  }
  if (!existsSync(example)) {
    console.error("missing .env.example");
    process.exit(1);
  }
  copyFileSync(example, dest);
  console.log(`created ${destRel}`);
  return true;
}

function readEnvFile() {
  const envPath = join(root, ".env");
  if (!existsSync(envPath)) return null;

  const text = readFileSync(envPath, "utf8");
  const get = (key) => {
    const match = text.match(new RegExp(`^${key}=\\s*"?([^"\\r\\n]*)"?`, "m"));
    return match?.[1]?.trim() ?? "";
  };

  return {
    databaseUrl: get("DATABASE_URL"),
    secret: get("BETTER_AUTH_SECRET"),
    password: get("ADMIN_PASSWORD"),
  };
}

function validateEnv() {
  const values = readEnvFile();
  if (!values) return "missing .env";

  const { databaseUrl, secret, password } = values;

  if (
    !databaseUrl ||
    databaseUrl.includes("USER:PASSWORD") ||
    databaseUrl.includes("@HOST/")
  ) {
    return "DATABASE_URL still looks like a placeholder";
  }

  if (!secret || secret.includes("replace-with-a-long-random-secret") || secret.length < 32) {
    return "BETTER_AUTH_SECRET must be a real secret (at least 32 characters)";
  }

  if (!password || password.includes("REPLACE_WITH_A_UNIQUE_PASSWORD")) {
    return "ADMIN_PASSWORD still looks like a placeholder";
  }

  if (password.length < 12 || password.length > 128) {
    return "ADMIN_PASSWORD must be between 12 and 128 characters";
  }

  return null;
}

function migrateSchema() {
  console.log("→ prisma migrate deploy");
  const status = run("pnpm exec prisma migrate deploy", { allowFailure: true });
  if (status === 0) return;

  console.error("");
  console.error("migrate deploy failed.");
  console.error("If this database was created earlier with db push, baseline once:");
  console.error("  pnpm exec prisma migrate resolve --applied 20261204180000_init");
  console.error("Then re-run: pnpm bootstrap");
  console.error("");
  process.exit(status ?? 1);
}

console.log("→ bootstrap…");

const createdEnv = ensureEnv(".env");

console.log("→ pnpm install");
run("pnpm install");

const envError = validateEnv();
if (envError) {
  console.error("");
  if (createdEnv) {
    console.error("Created .env from .env.example.");
  }
  console.error(`Invalid .env: ${envError}`);
  console.error("Fix .env, then re-run: pnpm bootstrap");
  console.error("");
  process.exit(1);
}

console.log("→ prisma generate");
run("pnpm exec prisma generate");

migrateSchema();

console.log("→ db seed (admin + subjects)");
run("pnpm db:seed");

console.log("");
console.log("✓ bootstrap done");
console.log("  Next: pnpm dev  →  http://localhost:3000");
console.log("  Admin: /admin/login  (ADMIN_EMAIL from .env)");
