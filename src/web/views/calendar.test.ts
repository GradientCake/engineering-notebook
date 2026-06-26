import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeDb, initDb } from "../../db";
import { renderCalendarPage } from "./calendar";

describe("calendar resizable name column", () => {
  let tempDir: string;
  let db: ReturnType<typeof initDb>;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "notebook-cal-test-"));
    db = initDb(join(tempDir, "test.db"));
    db.run(
      "INSERT INTO projects (id, path, display_name, last_session_at, session_count) VALUES (?,?,?,?,?)",
      ["proj-long", "/p", "engineering-notebook-very-long-name", "2026-02-20", 1],
    );
    db.run(
      "INSERT INTO sessions (id, project_id, project_path, source_path, started_at, message_count, ingested_at) VALUES (?,?,?,?,?,?,?)",
      ["s1", "proj-long", "/p", "/src/s1.jsonl", "2026-02-20T10:00:00Z", 5, "2026-02-20T11:00:00Z"],
    );
  });

  afterEach(() => {
    closeDb();
    rmSync(tempDir, { recursive: true, force: true });
  });

  test("uses a CSS var for the name-column width", () => {
    const html = renderCalendarPage(db, "week", "2026-02-20", []);
    expect(html).toContain("var(--cal-label-w");
  });

  test("gives the label anchor a title tooltip showing the full name", () => {
    const html = renderCalendarPage(db, "week", "2026-02-20", []);
    // Scope to the label anchor (the gantt bar already carries a title).
    const idx = html.indexOf('class="gantt-label"');
    const labelTag = html.slice(idx, idx + 160);
    expect(labelTag).toContain('title="engineering-notebook-very-long-name"');
  });

  test("renders a drag-resize handle", () => {
    const html = renderCalendarPage(db, "week", "2026-02-20", []);
    expect(html).toContain('class="gantt-resize"');
  });
});
