"use client";

import Image from "next/image";

type Props = {
  onNewChat: () => void;
};

export default function AppHeader({ onNewChat }: Props) {
  return (
    <header className="flex items-center justify-between px-6 py-4">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-white/5 ring-1 ring-white/10">
          <Image src="/stealth-logo.svg" alt="ProcureFlow logo" width={20} height={20} className="invert opacity-90" />
        </div>
        <span className="text-sm text-zinc-300">ProcureFlow
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          className="rounded-lg bg-white/5 px-3 py-2 text-xs text-zinc-300 ring-1 ring-white/10"
          onClick={onNewChat}
        >
          New chat
        </button>
        <div className="h-8 w-8 rounded-full bg-white/5 ring-1 ring-white/10" />
      </div>
    </header>
  );
}


