"use client";

import { useState, useCallback, useRef } from "react";
import type { CartItem, ChatMessage } from "../lib/types";

export type ChatMode = "landing" | "chat";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = sessionStorage.getItem("chatSessionId");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem("chatSessionId", sessionId);
  }
  return sessionId;
}

export function useChatState() {
  const [mode, setMode] = useState<ChatMode>("landing");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const startNewSession = () => {
    if (typeof window !== "undefined") {
      const current = sessionStorage.getItem("chatSessionId");
      try {
        const stored = localStorage.getItem("chatSessions");
        const sessions: Array<{ id: string; createdAt: string }> = stored ? JSON.parse(stored) : [];
        if (current) {
          // Only store if not already present
          if (!sessions.some((s) => s.id === current)) {
            sessions.push({ id: current, createdAt: new Date().toISOString() });
            localStorage.setItem("chatSessions", JSON.stringify(sessions));
          }
        }
      } catch {
        // ignore localStorage JSON errors
      }
      const nextId = crypto.randomUUID();
      sessionStorage.setItem("chatSessionId", nextId);
    }
  };

  const reset = () => {
    setMode("landing");
    setMessages([]);
    setInput("");
    setDrawerOpen(false);
    setItems([]);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    startNewSession();
  };

  const refreshCart = useCallback(async (sessionId: string) => {
    try {
      const response = await fetch(`/api/cart?sessionId=${sessionId}`);
      if (response.ok) {
        const cart = await response.json() as { items?: Array<{ id: string; product: { name: string }; quantity: number }> };
        if (cart.items) {
          setItems(
            cart.items.map((item) => ({
              id: item.id,
              title: item.product.name,
              quantity: item.quantity,
            }))
          );
        } else {
          setItems([]);
        }
      }
    } catch (error) {
      console.error("Error refreshing cart:", error);
    }
  }, []);

  const refreshCartNow = useCallback(async () => {
    const sessionId = getSessionId();
    if (sessionId) {
      await refreshCart(sessionId);
    }
  }, [refreshCart]);

  const send = useCallback(async (message?: string) => {
    const messageToSend = message?.trim() || input.trim();
    if (!messageToSend || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: messageToSend,
    };

    setMessages((prev) => [...prev, userMessage]);
    const currentInput = messageToSend;
    setInput("");
    if (mode !== "chat") setMode("chat");
    if (!drawerOpen) setDrawerOpen(true);
    setIsLoading(true);
    setIsTyping(true);

    const assistantMessageId = crypto.randomUUID();

    const sessionId = getSessionId();
    const chatHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: currentInput,
          sessionId,
          chatHistory,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error("No response body");
      }

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === "content" && data.content) {
                setMessages((prev) => {
                  const exists = prev.some((m) => m.id === assistantMessageId);
                  if (!exists) {
                    return [
                      ...prev,
                      { id: assistantMessageId, role: "assistant", content: String(data.content) },
                    ];
                  }
                  return prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? { ...msg, content: msg.content + String(data.content) }
                      : msg
                  );
                });
              } else if (data.type === "error") {
                throw new Error(data.error || "Unknown error");
              } else if (data.type === "done") {
                await refreshCart(sessionId);
                setIsTyping(false);
              }
            } catch (e) {
              console.error("Error parsing SSE data:", e);
            }
          }
        }
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      const errorMsg = error instanceof Error ? error.message : "Failed to send message";
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? { ...msg, content: msg.content || `Error: ${errorMsg}` }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      setIsTyping(false);
      abortControllerRef.current = null;
    }
  }, [input, isLoading, messages, mode, drawerOpen, refreshCart]);

  return {
    mode,
    setMode,
    messages,
    setMessages,
    input,
    setInput,
    drawerOpen,
    setDrawerOpen,
    items,
    setItems,
    isLoading,
    isTyping,
    startNewSession,
    reset,
    send,
    refreshCart: refreshCartNow,
  } as const;
}
