"use client";

import { useState } from "react";
import { useFocus } from "@/components/focus/provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function ChatPage() {
  return <ChatScreen />;
}

function ChatScreen() {
  const { state, busy, run } = useFocus();
  const [message, setMessage] = useState("");
  if (!state) return null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <h1 className="text-4xl">Assistant</h1>
        <p className="mt-2 text-muted-foreground">
          Say what to mute or what should always reach you. You can also ask Hermes to check Tartarus.{" "}
          {state.usage.chatsRemaining} of {state.usage.chatsLimit} messages left today. Tartarus checks:{" "}
          {state.usage.logChecksUnlimited
            ? "Unlimited"
            : `${state.usage.logChecksRemaining} ${state.usage.logCheckWindow === "week" ? "left this week" : "left today"}`}
          .
        </p>
      </div>

      <div className="flex min-h-72 flex-col gap-3 rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
        {state.chat.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Try “Mute newsletters”, “Mail from Maya is important.”, or “Check Tartarus for low-priority mail.”
          </p>
        ) : (
          state.chat.map((item) => (
            <div
              key={item.id}
              className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                item.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"
              }`}
            >
              {item.content}
            </div>
          ))
        )}
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const next = await run("/api/chat", { message });
          if (next) setMessage("");
        }}
      >
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Check Tartarus for Maya, or always mute LinkedIn"
          rows={3}
        />
        <Button
          type="submit"
          disabled={
            busy ||
            !message.trim() ||
            (state.usage.chatsRemaining <= 0 &&
              !state.usage.logChecksUnlimited &&
              (state.usage.logChecksRemaining ?? 0) <= 0)
          }
        >
          Send
        </Button>
      </form>

      {state.preferences.length > 0 ? (
        <section>
          <h2 className="text-xl">Saved preferences</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {state.preferences.map((pref) => (
              <li key={pref.id} className="rounded-full bg-secondary px-3 py-1 text-sm">
                {pref.kind.replace("_", " ")}: {pref.value}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
