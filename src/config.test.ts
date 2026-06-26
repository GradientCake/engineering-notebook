import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Config,
  defaultConfig,
  expandPath,
  loadConfig,
  resolveDataRobotEndpoint,
  saveConfig,
} from "./config";

describe("config", () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), "notebook-test-"));
  });

  afterEach(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  test("defaultConfig has expected shape", () => {
    const config = defaultConfig();
    expect(config.sources).toEqual(["~/.claude/projects", "~/.codex/sessions"]);
    expect(config.exclude).toContain("-private-tmp*");
    expect(config.port).toBe(3000);
    expect(config.db_path).toContain("notebook.db");
  });

  test("loadConfig returns default when no file exists", () => {
    const config = loadConfig(join(tempDir, "nonexistent.json"));
    expect(config.sources).toEqual(["~/.claude/projects", "~/.codex/sessions"]);
  });

  test("saveConfig writes and loadConfig reads back", () => {
    const configPath = join(tempDir, "config.json");
    const config: Config = {
      sources: ["/custom/path"],
      exclude: ["test-*"],
      db_path: join(tempDir, "test.db"),
      port: 4000,
      day_start_hour: 5,
      summary_instructions: "",
      remote_sources: [],
      auto_sync_interval: 60,
      provider: "claude-code",
      datarobot_endpoint: "",
      datarobot_model: "bedrock/anthropic.claude-haiku-4-5-20251001-v1:0",
    };
    saveConfig(configPath, config);
    const loaded = loadConfig(configPath);
    expect(loaded).toEqual(config);
  });

  test("migrates legacy default sources to include Codex sessions", () => {
    const configPath = join(tempDir, "legacy-config.json");
    writeFileSync(configPath, JSON.stringify({ sources: ["~/.claude/projects"] }));

    const loaded = loadConfig(configPath);
    expect(loaded.sources).toEqual(["~/.claude/projects", "~/.codex/sessions"]);
  });

  test("does not migrate custom single-source configs", () => {
    const configPath = join(tempDir, "custom-config.json");
    writeFileSync(configPath, JSON.stringify({ sources: ["/custom/path"] }));

    const loaded = loadConfig(configPath);
    expect(loaded.sources).toEqual(["/custom/path"]);
  });

  test("defaultConfig has datarobot provider fields", () => {
    const config = defaultConfig();
    expect(config.provider).toBe("claude-code");
    expect(config.datarobot_endpoint).toBe("");
    expect(typeof config.datarobot_model).toBe("string");
    expect(config.datarobot_model.length).toBeGreaterThan(0);
  });

  test("loadConfig fills provider defaults for old config files", () => {
    const configPath = join(tempDir, "old-config.json");
    writeFileSync(configPath, JSON.stringify({ port: 4000 }));
    const config = loadConfig(configPath);
    expect(config.provider).toBe("claude-code");
    expect(config.datarobot_endpoint).toBe("");
  });

  test("resolveDataRobotEndpoint prefers config, strips trailing slash", () => {
    const config = { ...defaultConfig(), datarobot_endpoint: "https://app.datarobot.com/api/v2/" };
    expect(resolveDataRobotEndpoint(config)).toBe("https://app.datarobot.com/api/v2");
  });

  test("resolveDataRobotEndpoint falls back to env then default", () => {
    const prev = process.env.DATAROBOT_ENDPOINT;
    try {
      delete process.env.DATAROBOT_ENDPOINT;
      expect(resolveDataRobotEndpoint(defaultConfig())).toBe("https://app.datarobot.com/api/v2");
      process.env.DATAROBOT_ENDPOINT = "https://app.eu.datarobot.com/api/v2";
      expect(resolveDataRobotEndpoint(defaultConfig())).toBe("https://app.eu.datarobot.com/api/v2");
    } finally {
      if (prev === undefined) delete process.env.DATAROBOT_ENDPOINT;
      else process.env.DATAROBOT_ENDPOINT = prev;
    }
  });
});

describe("expandPath", () => {
  test("expands leading ~/ to home directory", () => {
    const result = expandPath("~/.claude/projects");
    expect(result).toBe(join(homedir(), ".claude/projects"));
  });

  test("leaves absolute paths unchanged", () => {
    const abs = "/usr/local/bin";
    expect(expandPath(abs)).toBe(abs);
  });

  test("leaves relative paths unchanged", () => {
    expect(expandPath("relative/path")).toBe("relative/path");
  });

  test("does not expand ~ without trailing slash", () => {
    expect(expandPath("~")).toBe("~");
  });
});
