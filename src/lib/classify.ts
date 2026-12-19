import type { Preference, Priority } from "./types";
import type { InboxMessage } from "./sample-inbox";

export type Classification = {
  externalId: string;
  priority: Priority;
  reason: string;
};

const HIGH_HINTS = [
  "sign-off",
  "due",
  "deadline",
  "contract",
  "interview",
  "unusual sign-in",
  "forecast",
  "urgent",
  "starts in",
  "asked you to",
];
const LOW_HINTS = [
  "newsletter",
  "digest",
  "appeared in",
  "receipt",
  "off annual",
  "% off",
  "no action",
  "weekly account",
  "promo",
];

export function classifyLocal(message: InboxMessage, preferences: Preference[]): Classification {
  const haystack = `${message.fromName} ${message.fromEmail} ${message.subject} ${message.snippet}`.toLowerCase();
  const sender = message.fromEmail.toLowerCase();

  const muteSender = preferences.find(
    (pref) => pref.kind === "mute_sender" && matches(sender, message.fromName, pref.value),
  );
  if (muteSender) {
    return {
      externalId: message.externalId,
      priority: "low",
      reason: `Muted sender: ${muteSender.value}.`,
    };
  }

  const muteTopic = preferences.find(
    (pref) => pref.kind === "mute_topic" && haystack.includes(pref.value.toLowerCase()),
  );
  if (muteTopic) {
    return {
      externalId: message.externalId,
      priority: "low",
      reason: `Muted topic: ${muteTopic.value}.`,
    };
  }

  const importantSender = preferences.find(
    (pref) => pref.kind === "important_sender" && matches(sender, message.fromName, pref.value),
  );
  if (importantSender) {
    return {
      externalId: message.externalId,
      priority: "high",
      reason: `You asked to keep mail from ${importantSender.value} close.`,
    };
  }

  const importantTopic = preferences.find(
    (pref) => pref.kind === "important_topic" && haystack.includes(pref.value.toLowerCase()),
  );
  if (importantTopic) {
    return {
      externalId: message.externalId,
      priority: "high",
      reason: `Matches something you marked important: ${importantTopic.value}.`,
    };
  }

  if (HIGH_HINTS.some((hint) => haystack.includes(hint))) {
    return {
      externalId: message.externalId,
      priority: "high",
      reason: "Looks time-sensitive or asks you to act.",
    };
  }
  if (LOW_HINTS.some((hint) => haystack.includes(hint))) {
    return {
      externalId: message.externalId,
      priority: "low",
      reason: "Looks like a digest, receipt, or promotion that can wait.",
    };
  }
  return {
    externalId: message.externalId,
    priority: "medium",
    reason: "Worth a look, with no clear deadline.",
  };
}

function matches(email: string, name: string, value: string): boolean {
  const needle = value.toLowerCase();
  return email.includes(needle) || name.toLowerCase().includes(needle);
}

export function modelMode(): "local" | "openai" | "anthropic" {
  if ((process.env.OPENAI_API_KEY?.trim() ?? "") !== "") return "openai";
  if ((process.env.ANTHROPIC_API_KEY?.trim() ?? "") !== "") return "anthropic";
  return "local";
}

export async function classifyMessages(
  messages: InboxMessage[],
  preferences: Preference[],
): Promise<Classification[]> {
  const mode = modelMode();
  if (mode === "local" || messages.length === 0) {
    return messages.map((message) => classifyLocal(message, preferences));
  }
  try {
    const remote = mode === "openai"
      ? await classifyOpenAI(messages, preferences)
      : await classifyAnthropic(messages, preferences);
    if (remote.length === messages.length) return remote;
  } catch {
    // Fall back to the local classifier so a scan still finishes.
  }
  return messages.map((message) => classifyLocal(message, preferences));
}

async function classifyOpenAI(messages: InboxMessage[], preferences: Preference[]): Promise<Classification[]> {
  const key = process.env.OPENAI_API_KEY?.trim() ?? "";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: classifierPrompt(preferences) },
        { role: "user", content: JSON.stringify(messages.map(publicMessage)) },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("openai classification failed");
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return parseClassifications(body.choices?.[0]?.message?.content ?? "", messages);
}

async function classifyAnthropic(messages: InboxMessage[], preferences: Preference[]): Promise<Classification[]> {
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
      max_tokens: 1200,
      temperature: 0,
      system: classifierPrompt(preferences),
      messages: [{ role: "user", content: JSON.stringify(messages.map(publicMessage)) }],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("anthropic classification failed");
  const body = (await response.json()) as { content?: { text?: string }[] };
  return parseClassifications(body.content?.[0]?.text ?? "", messages);
}

function classifierPrompt(preferences: Preference[]): string {
  return [
    "Classify each email as high, medium, or low. Return JSON only: {\"items\":[{\"externalId\":\"\",\"priority\":\"high|medium|low\",\"reason\":\"one short sentence\"}]}",
    "Prefer the user's preferences. Filtered mail is logged, never deleted.",
    `Preferences: ${JSON.stringify(preferences.map((pref) => ({ kind: pref.kind, value: pref.value })))}`,
  ].join("\n");
}

function publicMessage(message: InboxMessage) {
  return {
    externalId: message.externalId,
    fromName: message.fromName,
    fromEmail: message.fromEmail,
    subject: message.subject,
    snippet: message.snippet,
  };
}

function parseClassifications(raw: string, messages: InboxMessage[]): Classification[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no json");
  const parsed = JSON.parse(raw.slice(start, end + 1)) as { items?: Classification[] };
  const byId = new Map((parsed.items ?? []).map((item) => [item.externalId, item]));
  return messages.map((message) => {
    const item = byId.get(message.externalId);
    const priority = item?.priority;
    if (priority !== "high" && priority !== "medium" && priority !== "low") {
      return classifyLocal(message, []);
    }
    return {
      externalId: message.externalId,
      priority,
      reason: (item?.reason || "Classified from the message and your preferences.").slice(0, 240),
    };
  });
}
