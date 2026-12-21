import { modelMode } from "./classify";
import type { LogCheckMatch, LogItem, PreferenceKind, Priority } from "./types";

export type ParsedLogQuery = {
  intent: "search" | "low" | "high" | "spam";
  terms: string[];
  watchKind: PreferenceKind;
  watchValue: string;
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "for",
  "from",
  "about",
  "with",
  "any",
  "anything",
  "check",
  "logs",
  "log",
  "tartarus",
  "hermes",
  "please",
  "look",
  "search",
  "find",
  "show",
  "me",
  "my",
  "did",
  "get",
  "got",
  "was",
  "were",
  "been",
  "into",
  "that",
  "this",
  "recent",
  "recently",
  "mail",
  "email",
  "emails",
  "items",
  "item",
]);

export function isLogCheckRequest(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    /\b(check|search|look(?:ing)?(?:\s+in|\s+through)?|scan)\b[\s\S]{0,40}\b(logs?|tartarus)\b/.test(lower) ||
    /\b(logs?|tartarus)\b[\s\S]{0,40}\b(for|about|from)\b/.test(lower) ||
    /\b(did|was|were)\b[\s\S]{0,60}\b(filtered|buried|missed|muted|logged)\b/.test(lower) ||
    /\bask hermes\b/.test(lower) ||
    /\b(low[- ]priority|spam|filtered[- ]out)\b/.test(lower)
  );
}

export function extractLogCheckQuery(message: string): string {
  return message
    .replace(/^(please\s+)?(ask hermes to\s+)?(check|search|look(?:\s+in|\s+through)?)\s+(the\s+)?(logs?|tartarus)\s*(for|about)?\s*/i, "")
    .trim() || message.trim();
}

export async function parseLogQuery(query: string): Promise<ParsedLogQuery> {
  const local = parseLogQueryLocal(query);
  const mode = modelMode();
  if (mode === "local") return local;
  try {
    const remote = mode === "openai" ? await parseOpenAI(query) : await parseAnthropic(query);
    if (remote) return remote;
  } catch {
    // Keep deterministic matching if the model call fails.
  }
  return local;
}

export function parseLogQueryLocal(query: string): ParsedLogQuery {
  const text = query.trim().slice(0, 180);
  const lower = text.toLowerCase();
  const intent: ParsedLogQuery["intent"] = /\bspam\b/.test(lower)
    ? "spam"
    : /\b(low[- ]priority|filtered|buried|muted)\b/.test(lower)
      ? "low"
      : /\b(high[- ]priority|important|urgent)\b/.test(lower)
        ? "high"
        : "search";
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const quoted = text.match(/"([^"]+)"/)?.[1] ?? "";
  const fromMatch = text.match(/\bfrom\s+([^,.!?]+)/i)?.[1] ?? "";
  const terms = unique(
    [email, quoted, fromMatch, ...tokenize(text)]
      .map((term) => term.trim().toLowerCase().replace(/-/g, " "))
      .flatMap((term) => term.split(/\s+/))
      .filter((term) => term.length > 1 && !STOP_WORDS.has(term) && !isIntentWord(term)),
  );
  const watchValue = (email || quoted || fromMatch || readableWatchValue(text, terms) || text).slice(0, 80);
  const watchKind: PreferenceKind =
    email || fromMatch || /\b(sender|from)\b/.test(lower) ? "important_sender" : "important_topic";
  return { intent, terms, watchKind, watchValue };
}

export function matchLogItems(items: LogItem[], parsed: ParsedLogQuery): LogCheckMatch[] {
  return items
    .filter((item) => itemMatches(item, parsed))
    .slice(0, 20)
    .map((item) => ({
      id: item.id,
      fromName: item.fromName,
      fromEmail: item.fromEmail,
      subject: item.subject,
      snippet: item.snippet,
      priority: item.correctedPriority ?? item.priority,
      reason: item.reason,
      receivedAt: item.receivedAt,
    }));
}

export function summarizeLogCheck(query: string, matches: LogCheckMatch[], parsed: ParsedLogQuery): string {
  if (matches.length === 0) {
    return `No Tartarus items matched “${query}”. Automatic rules still watch what you already saved.`;
  }
  const low = matches.filter((item) => item.priority === "low").length;
  const high = matches.filter((item) => item.priority === "high").length;
  const focus =
    parsed.intent === "low" || parsed.intent === "spam"
      ? `${low} of them ${low === 1 ? "is" : "are"} low priority.`
      : `${high} high, ${matches.length - high - low} medium, ${low} low.`;
  return `Found ${matches.length} Tartarus item${matches.length === 1 ? "" : "s"} for “${query}”. ${focus}`;
}

function itemMatches(item: LogItem, parsed: ParsedLogQuery): boolean {
  const priority = item.correctedPriority ?? item.priority;
  if ((parsed.intent === "low" || parsed.intent === "spam") && priority !== "low") return false;
  if (parsed.intent === "high" && priority !== "high") return false;
  if (parsed.terms.length === 0) return parsed.intent !== "search";
  const haystack = `${item.fromName} ${item.fromEmail} ${item.subject} ${item.snippet} ${item.reason}`.toLowerCase();
  return parsed.terms.every((term) => haystack.includes(term)) || parsed.terms.some((term) => haystack.includes(term));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/-/g, " ")
    .replace(/[^a-z0-9@._+\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function isIntentWord(term: string): boolean {
  return ["low", "high", "priority", "spam", "filtered", "buried", "muted", "important", "urgent", "out"].includes(term);
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function readableWatchValue(text: string, terms: string[]): string {
  if (terms.length === 0) return text.replace(/\b(low[- ]priority|spam|filtered(?:[- ]out)?|buried|muted)\b/gi, "").trim();
  const lower = text.toLowerCase();
  const start = lower.indexOf(terms[0]);
  if (start === -1) return terms.slice(0, 4).join(" ");
  return text.slice(start).trim();
}

async function parseOpenAI(query: string): Promise<ParsedLogQuery | null> {
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: parserPrompt() },
        { role: "user", content: query.slice(0, 400) },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return parseRemote(body.choices?.[0]?.message?.content ?? "", query);
}

async function parseAnthropic(query: string): Promise<ParsedLogQuery | null> {
  const key = process.env.ANTHROPIC_API_KEY?.trim() ?? "";
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 300,
      temperature: 0,
      system: parserPrompt(),
      messages: [{ role: "user", content: query.slice(0, 400) }],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { content?: { text?: string }[] };
  return parseRemote(body.content?.[0]?.text ?? "", query);
}

function parserPrompt(): string {
  return 'Extract a Tartarus search. Reply with JSON only: {"intent":"search|low|high|spam","terms":["keyword"],"watchKind":"important_sender|important_topic","watchValue":"short phrase"}. Use low or spam when the user wants filtered or buried mail. Never ask for a password.';
}

function parseRemote(raw: string, fallbackQuery: string): ParsedLogQuery | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  const parsed = JSON.parse(raw.slice(start, end + 1)) as {
    intent?: string;
    terms?: unknown;
    watchKind?: string;
    watchValue?: string;
  };
  const local = parseLogQueryLocal(fallbackQuery);
  const intent =
    parsed.intent === "low" || parsed.intent === "high" || parsed.intent === "spam" || parsed.intent === "search"
      ? parsed.intent
      : local.intent;
  const terms = Array.isArray(parsed.terms)
    ? parsed.terms.filter((term): term is string => typeof term === "string").map((term) => term.toLowerCase().slice(0, 40)).slice(0, 8)
    : local.terms;
  const watchKind = parsed.watchKind === "important_sender" ? "important_sender" : "important_topic";
  const watchValue = (parsed.watchValue || local.watchValue).trim().slice(0, 80);
  return { intent, terms: terms.length > 0 ? terms : local.terms, watchKind, watchValue };
}

export function priorityLabel(priority: Priority): string {
  if (priority === "high") return "High";
  if (priority === "medium") return "Medium";
  return "Low";
}
