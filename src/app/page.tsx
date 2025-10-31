"use client";

import { useMemo } from "react";
import AppHeader from "../components/header/AppHeader";
import ChatPanel from "../components/chat/ChatPanel";
import CartPanel from "../components/cart/CartPanel";
import HeroLanding from "../components/HeroLanding";
import { useChatState } from "../hooks/useChatState";

export default function Home() {
  const { mode, messages, input, setInput, drawerOpen, setDrawerOpen, items, isTyping, reset, send, refreshCart } = useChatState();

  const handleSend = (message?: string) => {
    if (message) {
      setInput(message);
    }
    send(message);
  };

  const background = useMemo(
    () => (
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(800px_360px_at_50%_-10%,rgba(255,255,255,0.06),transparent),radial-gradient(500px_260px_at_80%_5%,rgba(0,200,150,0.12),transparent),#0f0f0f]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),transparent_35%),linear-gradient(to_top,rgba(0,0,0,0.5),transparent_25%)]" />
        <div className="absolute inset-x-0 top-0 h-24 bg-linear-to-b from-white/5 to-transparent" />
      </div>
    ),
    []
  );

  return (
    <div className="relative min-h-dvh w-full text-zinc-100">
      {background}
      <AppHeader onNewChat={reset} />

      {mode === "landing" ? (
        <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-4xl items-center justify-center px-4">
          <main className="w-full">
            <HeroLanding value={input} onChange={setInput} onSubmit={handleSend} />
          </main>
        </div>
      ) : (
        <div className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-6xl gap-6 px-4">
          <main className="flex-1 overflow-y-auto">
            <ChatPanel messages={messages} input={input} onInputChange={setInput} onSend={handleSend} isTyping={isTyping} />
          </main>
          <div className="sticky top-[72px]">
            <CartPanel
              items={items}
              isOpen={drawerOpen}
              onToggle={() => setDrawerOpen((v) => !v)}
              onAdded={() => {
                // Immediately refresh cart contents after manual add
                refreshCart();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
