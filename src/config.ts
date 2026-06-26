import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

export type RemoteSource = {
  name: string;
  host: string;
  path: string;
  enabled: boolean;
};

export type Provider = "claude-code" | "datarobot";

/** Starting default gateway model. The startup catalog check validates it against the
 *  live gateway and tells the user to update if missing/deprecated, so a slightly-off
 *  default self-corrects with a clear warning. */
export const DEFAULT_DATAROBOT_MODEL = "bedrock/anthropic.claude-haiku-4-5-20251001-v1:0";

export type Config = {
  sources: string[];
  exclude: string[];
  db_path: string;
  port: number;
  day_start_hour: number;
  summary_instructions: string;
  remote_sources: RemoteSource[];
  auto_sync_interval: number;
  provider: Provider;
  datarobot_endpoint: string;
  datarobot_model: string;
};

export function defaultConfig(): Config {
  const configDir = join(homedir(), ".config", "engineering-notebook");
  return {
    sources: ["~/.claude/projects", "~/.codex/sessions"],
    exclude: ["-private-tmp*", "*-skill-test-*"],
    db_path: join(configDir, "notebook.db"),
    port: 3000,
    day_start_hour: 5,
    summary_instructions: "",
    remote_sources: [],
    auto_sync_interval: 60,
    provider: "claude-code",
    datarobot_endpoint: "",
    datarobot_model: DEFAULT_DATAROBOT_MODEL,
  };
}

export function resolveConfigPath(): string {
  return join(homedir(), ".config", "engineering-notebook", "config.json");
}

export function loadConfig(path?: string): Config {
  const configPath = path ?? resolveConfigPath();
  if (!existsSync(configPath)) {
    return defaultConfig();
  }
  const raw = readFileSync(configPath, "utf-8");
  const parsed = JSON.parse(raw) as Partial<Config>;
  const config = { ...defaultConfig(), ...parsed };

  // Migrate older default source list to include Codex sessions.
  if (
    Array.isArray(parsed.sources) &&
    parsed.sources.length === 1 &&
    parsed.sources[0] === "~/.claude/projects"
  ) {
    config.sources = defaultConfig().sources;
  }

  return config;
}

export function saveConfig(path: string, config: Config): void {
  const dir = dirname(path);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(path, JSON.stringify(config, null, 2) + "\n");
}

/** Expand ~ to homedir in a path */
export function expandPath(p: string): string {
  if (p.startsWith("~/")) {
    return join(homedir(), p.slice(2));
  }
  return p;
}

/** Resolve the DataRobot API base URL: config → DATAROBOT_ENDPOINT env → default.
 *  Trailing slashes are stripped so callers can append "/genai/llmgw/...". */
export function resolveDataRobotEndpoint(config: Config): string {
  const raw =
    config.datarobot_endpoint?.trim() ||
    process.env.DATAROBOT_ENDPOINT?.trim() ||
    "https://app.datarobot.com/api/v2";
  return raw.replace(/\/+$/, "");
}
