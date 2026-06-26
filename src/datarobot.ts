import { type Config, resolveDataRobotEndpoint } from "./config";

export type FetchFn = typeof fetch;

const MAX_ERROR_BODY_LEN = 300;
const MAX_LISTED_MODELS = 20;

/** Turns a prompt into raw response text. The only thing that varies per provider. */
export type Summarizer = {
  modelName: string;
  complete(prompt: string): Promise<string>;
};

export function getDataRobotToken(): string | null {
  return process.env.DATAROBOT_API_TOKEN?.trim() || null;
}

/** OpenAI-compatible LLM Gateway client. Equivalent to the documented SDK call:
 *    client.chat.completions.create({ model, messages: [{ role: "user", content }] })
 *  where client is an OpenAI client pointed at {endpoint}/genai/llmgw with the DR token. */
export function createDataRobotSummarizer(config: Config, fetchFn: FetchFn = fetch): Summarizer {
  const token = getDataRobotToken();
  if (!token) {
    throw new Error(
      "DATAROBOT_API_TOKEN is not set. Export it (or load via an op:// reference) and retry. " +
        'Required when provider is "datarobot".',
    );
  }
  const endpoint = resolveDataRobotEndpoint(config);
  const model = config.datarobot_model;
  const url = `${endpoint}/genai/llmgw/chat/completions`;

  return {
    modelName: model,
    async complete(prompt: string): Promise<string> {
      const res = await fetchFn(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 2048,
          temperature: 0.3,
        }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`LLM Gateway HTTP ${res.status}: ${body.slice(0, MAX_ERROR_BODY_LEN)}`);
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string") {
        throw new Error("LLM Gateway returned no message content");
      }
      return content;
    },
  };
}

/** Catalog entry — field casing is unverified upstream, so accept both forms. */
type CatalogEntry = {
  model?: string;
  isActive?: boolean;
  is_active?: boolean;
  isDeprecated?: boolean;
  is_deprecated?: boolean;
  retirementDate?: string;
  retirement_date?: string;
  suggestedReplacement?: string;
  suggested_replacement?: string;
};

const isEntryActive = (e: CatalogEntry): boolean => (e.isActive ?? e.is_active) !== false;

/** Verify the configured model against the live LLM Gateway catalog.
 *  Returns a warning string to print, or null if the model is healthy.
 *  NON-FATAL: any failure returns a soft warning and never throws. */
export async function checkDataRobotModel(
  config: Config,
  fetchFn: FetchFn = fetch,
): Promise<string | null> {
  const token = getDataRobotToken();
  if (!token) return null; // missing-token error is surfaced by the summarizer path

  const endpoint = resolveDataRobotEndpoint(config);
  const url = `${endpoint}/genai/llmgw/catalog/`;
  const model = config.datarobot_model;

  let entries: CatalogEntry[];
  try {
    const res = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      return `Could not verify LLM Gateway model "${model}" (catalog HTTP ${res.status}). Proceeding.`;
    }
    const data = (await res.json()) as { data?: CatalogEntry[] };
    entries = data.data ?? [];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return `Could not reach the LLM Gateway catalog to verify "${model}" (${msg}). Proceeding.`;
  }

  const match = entries.find((e) => e.model === model);
  if (!match) {
    const activeModels = entries
      .filter(isEntryActive)
      .map((e) => e.model)
      .filter((m): m is string => Boolean(m));
    const shown = activeModels.slice(0, MAX_LISTED_MODELS).join(", ");
    const more =
      activeModels.length > MAX_LISTED_MODELS
        ? ` (…and ${activeModels.length - MAX_LISTED_MODELS} more)`
        : "";
    return `LLM Gateway model "${model}" is not available. Update datarobot_model in config. Available: ${shown}${more}`;
  }

  if (!isEntryActive(match)) {
    return `LLM Gateway model "${model}" is no longer active. Update datarobot_model in config.`;
  }

  const deprecated = match.isDeprecated ?? match.is_deprecated;
  const retire = match.retirementDate ?? match.retirement_date;
  const replacement = match.suggestedReplacement ?? match.suggested_replacement;
  if (deprecated || retire) {
    let msg = `LLM Gateway model "${model}" is deprecated`;
    if (retire) msg += ` (retires ${retire})`;
    msg += ".";
    if (replacement) msg += ` Suggested replacement: ${replacement}.`;
    msg += " Update datarobot_model in config.";
    return msg;
  }

  return null;
}
