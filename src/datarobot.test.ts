import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { createDataRobotSummarizer, getDataRobotToken, checkDataRobotModel } from "./datarobot";
import { defaultConfig, type Config } from "./config";

describe("datarobot provider", () => {
  let prevToken: string | undefined;

  beforeEach(() => {
    prevToken = process.env.DATAROBOT_API_TOKEN;
    process.env.DATAROBOT_API_TOKEN = "test-token";
  });

  afterEach(() => {
    if (prevToken === undefined) delete process.env.DATAROBOT_API_TOKEN;
    else process.env.DATAROBOT_API_TOKEN = prevToken;
  });

  test("getDataRobotToken returns null when unset", () => {
    delete process.env.DATAROBOT_API_TOKEN;
    expect(getDataRobotToken()).toBeNull();
  });

  test("createDataRobotSummarizer throws a clear error without a token", () => {
    delete process.env.DATAROBOT_API_TOKEN;
    expect(() => createDataRobotSummarizer(defaultConfig())).toThrow(/DATAROBOT_API_TOKEN/);
  });

  test("complete() posts to the gateway and returns message content", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedInit = init;
      return new Response(
        JSON.stringify({ choices: [{ message: { content: "HEADLINE: Did stuff" } }] }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const config: Config = { ...defaultConfig(), datarobot_endpoint: "https://dr.example/api/v2" };
    const s = createDataRobotSummarizer(config, fakeFetch);
    const out = await s.complete("hello");

    expect(out).toBe("HEADLINE: Did stuff");
    expect(capturedUrl).toBe("https://dr.example/api/v2/genai/llmgw/chat/completions");
    expect(s.modelName).toBe(config.datarobot_model);
    const headers = capturedInit!.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer test-token");
    const body = JSON.parse(capturedInit!.body as string);
    expect(body.model).toBe(config.datarobot_model);
    expect(body.messages[0]).toEqual({ role: "user", content: "hello" });
  });

  test("complete() throws with status and body on non-2xx", async () => {
    const fakeFetch = (async () =>
      new Response("forbidden", { status: 403 })) as unknown as typeof fetch;
    const s = createDataRobotSummarizer(defaultConfig(), fakeFetch);
    await expect(s.complete("x")).rejects.toThrow(/403.*forbidden/s);
  });

  test("complete() throws when no content is present", async () => {
    const fakeFetch = (async () =>
      new Response(JSON.stringify({ choices: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as unknown as typeof fetch;
    const s = createDataRobotSummarizer(defaultConfig(), fakeFetch);
    await expect(s.complete("x")).rejects.toThrow(/no message content/i);
  });
});

function catalogFetch(entries: unknown[], status = 200): typeof fetch {
  return (async () =>
    new Response(JSON.stringify({ data: entries }), {
      status,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
}

describe("checkDataRobotModel", () => {
  let prevToken: string | undefined;
  beforeEach(() => {
    prevToken = process.env.DATAROBOT_API_TOKEN;
    process.env.DATAROBOT_API_TOKEN = "test-token";
  });
  afterEach(() => {
    if (prevToken === undefined) delete process.env.DATAROBOT_API_TOKEN;
    else process.env.DATAROBOT_API_TOKEN = prevToken;
  });

  const model = defaultConfig().datarobot_model;

  test("returns null when the model is active and not deprecated", async () => {
    const fetchFn = catalogFetch([{ model, isActive: true, isDeprecated: false }]);
    expect(await checkDataRobotModel(defaultConfig(), fetchFn)).toBeNull();
  });

  test("warns and lists available models when not found", async () => {
    const fetchFn = catalogFetch([{ model: "openai/gpt-4o", isActive: true }]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("not available");
    expect(warning).toContain("openai/gpt-4o");
    expect(warning).toContain("datarobot_model");
  });

  test("caps the available-models list at 20 with an '…and N more' indicator", async () => {
    const entries = Array.from({ length: 25 }, (_, i) => ({
      model: `prov/model-${i}`,
      isActive: true,
    }));
    const fetchFn = catalogFetch(entries);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("not available");
    expect(warning).toContain("…and 5 more");
    // only the first 20 are listed verbatim
    expect(warning).toContain("prov/model-19");
    expect(warning).not.toContain("prov/model-20");
  });

  test("warns when the model is inactive", async () => {
    const fetchFn = catalogFetch([{ model, isActive: false }]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("no longer active");
  });

  test("warns with retirement date and replacement when deprecated (snake_case)", async () => {
    const fetchFn = catalogFetch([
      {
        model,
        is_active: true,
        is_deprecated: true,
        retirement_date: "2026-09-01",
        suggested_replacement: "bedrock/anthropic.claude-3-7-haiku",
      },
    ]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("deprecated");
    expect(warning).toContain("2026-09-01");
    expect(warning).toContain("bedrock/anthropic.claude-3-7-haiku");
  });

  test("returns a soft warning (never throws) when the catalog call fails", async () => {
    const fetchFn = catalogFetch([], 500);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("500");
  });

  test("returns a soft warning when fetch rejects", async () => {
    const fetchFn = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("network down");
  });

  test("returns null when no token (token error handled elsewhere)", async () => {
    delete process.env.DATAROBOT_API_TOKEN;
    const fetchFn = catalogFetch([{ model, isActive: true }]);
    expect(await checkDataRobotModel(defaultConfig(), fetchFn)).toBeNull();
  });
});
