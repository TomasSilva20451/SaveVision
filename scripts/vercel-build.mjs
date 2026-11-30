#!/usr/bin/env node
/**
 * Build Vercel: migrações com ligação directa ao Postgres (não pooler) + next build.
 * Neon/Vercel pooler não suporta pg_advisory_lock usado pelo prisma migrate deploy.
 */
import { spawnSync } from "node:child_process";

function sleep(ms) {
  spawnSync("sleep", [String(Math.max(1, Math.ceil(ms / 1000)))], { stdio: "ignore" });
}

function migrationDatabaseUrl() {
  const fromEnv =
    process.env.DIRECT_DATABASE_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim();
  if (fromEnv) return fromEnv;

  const pooled = process.env.DATABASE_URL?.trim();
  if (!pooled) {
    throw new Error("DATABASE_URL em falta no ambiente de build.");
  }

  try {
    const parsed = new URL(pooled);
    if (parsed.hostname.includes("-pooler")) {
      parsed.hostname = parsed.hostname.replace("-pooler", "");
      return parsed.toString();
    }
  } catch {
    // mantém URL original
  }
  return pooled;
}

function run(command, args, env) {
  const result = spawnSync(command, args, { env, stdio: "inherit" });
  return result.status ?? 1;
}

const migrateUrl = migrationDatabaseUrl();
const migrateHost = (() => {
  try {
    return new URL(migrateUrl).hostname;
  } catch {
    return "(url inválida)";
  }
})();

console.log(`[vercel-build] migrate deploy em ${migrateHost}`);

const migrateEnv = { ...process.env, DATABASE_URL: migrateUrl };
const maxAttempts = 3;

for (let attempt = 1; attempt <= maxAttempts; attempt++) {
  const code = run("pnpm", ["exec", "prisma", "migrate", "deploy"], migrateEnv);
  if (code === 0) break;
  if (attempt === maxAttempts) {
    console.error(
      `[vercel-build] migrate deploy falhou após ${maxAttempts} tentativas (p.ex. lock P1002 ou pooler).`,
    );
    console.error(
      "[vercel-build] Confirma DIRECT_DATABASE_URL no Vercel (Neon: connection string sem «-pooler») ou corre pnpm db:deploy:vercel-neon e faz redeploy.",
    );
    process.exit(code);
  }
  console.warn(`[vercel-build] migrate deploy falhou (tentativa ${attempt}/${maxAttempts}); nova tentativa em 15s…`);
  sleep(15_000);
}

const buildCode = run("pnpm", ["build"], process.env);
process.exit(buildCode);