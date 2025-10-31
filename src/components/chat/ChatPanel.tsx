"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "../../lib/types";

type ChatProps = {
  messages: ChatMessage[];
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  isTyping?: boolean;
};

export default function ChatPanel({ messages, input, onInputChange, onSend, isTyping }: ChatProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  return (
    <section className="p-px relative mx-auto flex h-[calc(100dvh-140px)] w-full max-w-4xl flex-col gap-4">
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto rounded-2xl bg-white/5 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)] ring-1 ring-white/10 backdrop-blur-xl">
        {messages.length === 0 ? (
          <div className="pointer-events-none flex h-full items-center justify-center text-zinc-500">Start chatting…</div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className={
                "max-w-[80%] rounded-2xl px-4 py-2 text-sm " +
                (m.role === "user"
                  ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-200"
                  : "bg-white/10 text-zinc-100 ring-1 ring-white/10")
              }>
                {m.content}
              </div>
            </div>
          ))
        )}
        {isTyping ? (
          <div className="flex justify-start">
            <div
              className="flex items-center gap-1.5 rounded-2xl bg-white/10 px-3 py-1.5 text-xs text-zinc-100 ring-1 ring-white/10"
              aria-live="polite"
              aria-label="Assistant is typing"
            >
              <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300 [animation-delay:-0.2s]"></span>
              <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300 [animation-delay:-0.1s]"></span>
              <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300"></span>
            </div>
          </div>
        ) : null}
      </div>
      <div className="relative">
        <div className="relative rounded-[20px] bg-[linear-gradient(180deg,rgba(42,42,42,0.35),rgba(58,58,58,0.2))] p-px">
          <input
            className="h-12 w-full rounded-[19px] bg-[rgba(255,255,255,0.06)] px-4 pr-24 text-sm text-zinc-100 placeholder-zinc-500 outline-none backdrop-blur-md ring-1 ring-white/10 focus:ring-(--accent)/40"
            placeholder="Ask anything about your shopping list…"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
          />
          <button
            className="absolute right-1.5 top-1.5 h-9 rounded-xl bg-white/10 px-4 text-sm font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/20 hover:ring-(--accent)/40"
            onClick={onSend}
          >
            Send
          </button>
        </div>
      </div>
    </section>
  );
}


