import Image from "next/image";

type HeroLandingProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (message?: string) => void;
};

const examplePrompts = [
  "I want to buy 7 AeroBuds ANC",
  "How many products I have in my cart?",
  "List all products existing in my database",
];

export default function HeroLanding({ value, onChange, onSubmit }: HeroLandingProps) {
  const handlePromptClick = (prompt: string) => {
    onSubmit(prompt);
  };

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-72px)] w-full max-w-3xl flex-col items-center justify-center gap-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <Image src="/stealth-logo.svg" alt="ProcureFlow" width={28} height={28} className="invert opacity-90" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold text-zinc-100">Welcome to ProcureFlow</h1>
        <p className="text-sm text-zinc-400">How can I be an assistance?</p>
      </div>
      <div className="w-full max-w-2xl">
        <div className="relative">
          <div className="rounded-[20px] bg-[linear-gradient(180deg,rgba(42,42,42,0.35),rgba(58,58,58,0.2))] p-px">
            <input
              className="h-12 w-full rounded-[19px] bg-[rgba(255,255,255,0.06)] px-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none backdrop-blur-md ring-1 ring-white/10 focus:ring-(--accent)/40"
              placeholder="Ask anything …"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  onSubmit();
                }
              }}
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
          {examplePrompts.map((prompt, index) => (
            <button
              key={index}
              onClick={() => handlePromptClick(prompt)}
              className="rounded-full bg-white/5 px-3 py-1 text-zinc-400 ring-1 ring-white/10 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition hover:bg-white/10 hover:text-zinc-300"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}


