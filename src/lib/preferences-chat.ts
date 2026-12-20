import type { PreferenceKind } from "./types";
import { modelMode } from "./classify";

export type PreferenceDraft = { kind: PreferenceKind; value: string };

export type ChatTurn = {
  reply: string;
  preferences: PreferenceDraft[];
};

export async function interpretChat(message: string, plan: "free" | "plus" | "premium" | "super"): Promise<ChatTurn> {
  const local = interpretLocal(message, plan);
  const mode = modelMode();
  if (mode === "local") return local;
  try {
    const remote = mode === "openai" ? await interpretOpenAI(message) : await interpretAnthropic(message);
    if (remote) return remote;
  } catch {
    // Keep the local reading if the model call fails.
  }
  return local;
}

export function interpretLocal(message: string, plan: "free" | "plus" | "premium" | "super"): ChatTurn {
  const text = message.trim();
  const lower = text.toLowerCase();
  const preferences: PreferenceDraft[] = [];

  const mute = lower.match(/(?:always )?mute (.+)|(?:ignore|hide|don't show|do not show) (.+)/);
  const important = lower.match(/(?:always )?(?:prioritize|keep|surface) (.+)|(.+) (?:is|are) important|important: (.+)/);

  if (mute) {
    const value = cleanValue(mute[1] || mute[2] || "");
    if (value) preferences.push({ kind: senderKind(value, lower, "mute") , value });
  } else if (important) {
    const value = cleanValue(important[1] || important[2] || important[3] || "");
    if (value) preferences.push({ kind: senderKind(value, lower, "important"), value });
  } else if (lower.startsWith("remember ")) {
    preferences.push({ kind: "note", value: text.slice(9).trim().slice(0, 180) });
  }

  if (preferences.length === 0) {
    return {
      reply:
        plan === "free"
          ? "I can save a short preference from that. Try “Mute newsletters” or “Mail from Maya is important.” Free chat is capped each day."
          : "Tell me what to mute or what should always get through. For example: “Always mute LinkedIn” or “Harbor contracts are important.”",
      preferences,
    };
  }

  const saved = preferences
    .map((pref) => `${label(pref.kind)} “${pref.value}”`)
    .join(" and ");
  return {
    reply: `Saved ${saved}. The next scan will use this.`,
    preferences,
  };
}

function senderKind(value: string, message: string, mode: "mute" | "important"): PreferenceKind {
  const sender = value.includes("@") || /\b(from|sender)\b/.test(message);
  if (mode === "mute") return sender ? "mute_sender" : "mute_topic";
  return sender ? "important_sender" : "important_topic";
}

function cleanValue(value: string): string {
  return value.replace(/[.!?]+$/, "").replace(/^(from|the|all)\s+/i, "").trim().slice(0, 80);
}

function label(kind: PreferenceKind): string {
  if (kind === "mute_sender") return "mute sender";
  if (kind === "mute_topic") return "mute topic";
  if (kind === "important_sender") return "important sender";
  if (kind === "important_topic") return "important topic";
  return "note";
}

async function interpretOpenAI(message: string): Promise<ChatTurn | null> {
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: chatPrompt() },
        { role: "user", content: message.slice(0, 1000) },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return parseTurn(body.choices?.[0]?.message?.content ?? "");
}

async function interpretAnthropic(message: string): Promise<ChatTurn | null> {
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
      max_tokens: 400,
      temperature: 0.2,
      system: chatPrompt(),
      messages: [{ role: "user", content: message.slice(0, 1000) }],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  const body = (await response.json()) as { content?: { text?: string }[] };
  return parseTurn(body.content?.[0]?.text ?? "");
}

function chatPrompt(): string {
  return "You help someone set email triage preferences. Reply with JSON only: {\"reply\":\"short helpful sentence\",\"preferences\":[{\"kind\":\"important_sender|mute_sender|important_topic|mute_topic|note\",\"value\":\"...\"}]}. Only include preferences the user clearly asked to save. Never ask for a password.";
}

function parseTurn(raw: string): ChatTurn | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  const parsed = JSON.parse(raw.slice(start, end + 1)) as ChatTurn;
  if (typeof parsed.reply !== "string") return null;
  const allowed = new Set(["important_sender", "mute_sender", "important_topic", "mute_topic", "note"]);
  const preferences = (parsed.preferences ?? [])
    .filter((pref) => allowed.has(pref.kind) && typeof pref.value === "string" && pref.value.trim())
    .slice(0, 4)
    .map((pref) => ({ kind: pref.kind, value: pref.value.trim().slice(0, 80) }));
  return { reply: parsed.reply.slice(0, 500), preferences };
}
