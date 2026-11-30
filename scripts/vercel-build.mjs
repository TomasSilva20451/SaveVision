#!/usr/bin/env node
/**
 * Build Vercel: migrações com ligação directa ao Postgres (não pooler) + next build.
 * Neon pooler não suporta pg_advisory_lock; deploys paralelos podem dar P1002 — saltamos migrate se já estiver em dia.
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

function run(command, args, env, capture = false) {
  const result = spawnSync(command, args, {
    env,
    stdio: capture ? "pipe" : "inherit",
    encoding: capture ? "utf8" : undefined,
  });
  return {
    code: result.status ?? 1,
    stdout: capture ? result.stdout ?? "" : "",
    stderr: capture ? result.stderr ?? "" : "",
  };
}

function schemaUpToDate(migrateEnv) {
  const { code, stdout, stderr } = run("pnpm", ["exec", "prisma", "migrate", "status"], migrateEnv, true);
  const text = `${stdout}\n${stderr}`;
  return code === 0 && text.includes("Database schema is up to date");
}

const migrateUrl = migrationDatabaseUrl();
const migrateHost = (() => {
  try {
    return new URL(migrateUrl).hostname;
  } catch {
    return "(url inválida)";
  }
})();

console.log(`[vercel-build] migrate em ${migrateHost}`);

const migrateEnv = {
  ...process.env,
  DATABASE_URL: migrateUrl,
  // Um único deploy Vercel de cada vez; evita P1002 com Neon quando há builds paralelos.
  PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1",
};

if (schemaUpToDate(migrateEnv)) {
  console.log("[vercel-build] Base já em dia; a saltar migrate deploy.");
} else {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const { code } = run("pnpm", ["exec", "prisma", "migrate", "deploy"], migrateEnv);
    if (code === 0) break;
    if (attempt === maxAttempts) {
      console.error(
        `[vercel-build] migrate deploy falhou após ${maxAttempts} tentativas (P1002, pooler ou outro migrate em curso).`,
      );
      console.error(
        "[vercel-build] Corre pnpm db:deploy:vercel-neon localmente e redeploya; confirma DATABASE_URL_UNPOOLED no Vercel se usas Neon.",
      );
      process.exit(code);
    }
    console.warn(`[vercel-build] migrate deploy falhou (tentativa ${attempt}/${maxAttempts}); nova tentativa em 15s…`);
    sleep(15_000);
  }
}

const { code: buildCode } = run("pnpm", ["build"], process.env);
process.exit(buildCode);