"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");

const migrationUrl = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;

if (!migrationUrl) {
  console.error("MIGRATION_DATABASE_URL (or DATABASE_URL for local development) is required. No migration was run.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: migrationUrl,
  max: 1,
  connectionTimeoutMillis: 5000,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined
});

async function main() {
  const dir = path.join(__dirname, "..", "db", "migrations");
  const files = fs.readdirSync(dir).filter((name) => /^\d+_[a-z0-9_]+\.sql$/i.test(name)).sort();
  const client = await pool.connect();
  try {
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(100) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    for (const file of files) {
      const version = path.basename(file, ".sql");
      await client.query("BEGIN");
      try {
        await client.query("SELECT pg_advisory_xact_lock(hashtext('currentnai_schema_migrations'))");
        const existing = await client.query("SELECT version FROM schema_migrations WHERE version = $1", [version]);
        if (existing.rowCount) {
          await client.query("COMMIT");
          console.log("Migration " + version + " already applied.");
          continue;
        }
        const sql = fs.readFileSync(path.join(dir, file), "utf8");
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [version]);
        await client.query("COMMIT");
        console.log("Migration " + version + " applied successfully.");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      }
    }
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error("Database migration failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => pool.end());
