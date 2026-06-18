import Link from "next/link";
import { KeyRound } from "lucide-react";

const PROVIDER: Record<string, { provider: string; credential: string }> = {
  PageSpeed: { provider: "Google", credential: "API key" },
  Gemini: { provider: "Google", credential: "API key" },
  GitHub: { provider: "GitHub", credential: "token" },
};

/** Empty state shown when a required key/token is missing — points the user to Settings. */
export function KeysRequired({
  engine,
  compact = false,
}: {
  engine: "PageSpeed" | "Gemini" | "GitHub";
  compact?: boolean;
}) {
  const { provider, credential } = PROVIDER[engine] ?? { provider: engine, credential: "key" };
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${compact ? "py-6" : "panel px-6 py-12"}`}
    >
      <div className="border-primary/30 bg-primary/10 grid size-12 place-items-center rounded-2xl border">
        <KeyRound className="text-primary size-6" strokeWidth={1.6} />
      </div>
      <h2 className="font-display text-ink mt-4 text-lg font-semibold">
        {engine} {credential} required
      </h2>
      <p className="text-muted mt-1.5 max-w-sm text-sm leading-6">
        {`Add your ${engine} ${credential} to use this. It's stored only in your browser and sent directly to ${provider}.`}
      </p>
      <Link
        href="/settings"
        className="bg-primary text-primary-foreground hover:bg-primary/80 mt-4 inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors"
      >
        Add key in Settings
      </Link>
    </div>
  );
}
