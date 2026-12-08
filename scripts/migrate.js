"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required. No migration was run.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
  connectionTimeoutMillis: 5000,
  ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: true } : undefined
});

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, "..", "db", "migrations", "001_initial_schema.sql"), "utf8");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(40) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const existing = await client.query("SELECT version FROM schema_migrations WHERE version = $1", ["001_initial_schema"]);
    if (existing.rowCount) {
      await client.query("COMMIT");
      console.log("Migration 001_initial_schema already applied.");
      return;
    }
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", ["001_initial_schema"]);
    await client.query("COMMIT");
    console.log("Migration 001_initial_schema applied successfully.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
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
