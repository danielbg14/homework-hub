import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const PATHS = [
  "node_modules",
  ".next",
  "generated/prisma",
  "tsconfig.tsbuildinfo",
  "next-env.d.ts",
  "security-audit-report.txt",
  "package-lock.json",
];

function remove(rel) {
  const abs = join(root, rel);
  if (!existsSync(abs)) return;
  rmSync(abs, { recursive: true, force: true });
  console.log(`removed ${rel}`);
}

console.log("→ cleaning project…");

for (const p of PATHS) remove(p);

console.log("✓ clean done");
