import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeDb, initDb } from "./db";

describe("db", () => {
  let tempDir: string;
  let dbPath: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "notebook-db-test-"));
    dbPath = join(tempDir, "test.db");
  });

  afterEach(() => {
    closeDb();
    rmSync(tempDir, { recursive: true, force: true });
  });

  test("initDb creates tables", () => {
    const db = initDb(dbPath);
    const tables = db
      .query("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all() as { name: string }[];
    const names = tables.map((t) => t.name);
    expect(names).toContain("projects");
    expect(names).toContain("sessions");
    expect(names).toContain("conversations");
    expect(names).toContain("journal_entries");
  });

  test("initDb is idempotent", () => {
    initDb(dbPath);
    closeDb();
    const db = initDb(dbPath);
    const tables = db.query("SELECT name FROM sqlite_master WHERE type='table'").all();
    expect(tables.length).toBeGreaterThanOrEqual(4);
  });

  test("initDb creates missing parent directory", () => {
    const nestedDbPath = join(tempDir, "nested", "dir", "test.db");
    const db = initDb(nestedDbPath);
    const result = db.query("SELECT 1 as ok").get() as { ok: number };
    expect(result.ok).toBe(1);
  });
});
