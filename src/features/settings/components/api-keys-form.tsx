"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useHydrated } from "@/src/lib/use-hydrated";
import { useKeysStore } from "../store";

type Field = {
  id: "pagespeedKey" | "geminiKey" | "githubToken";
  label: string;
  hint: string;
  link: string;
};

const FIELDS: Field[] = [
  {
    id: "pagespeedKey",
    label: "Google PageSpeed API key",
    hint: "Used for website audits.",
    link: "https://developers.google.com/speed/docs/insights/v5/get-started",
  },
  {
    id: "geminiKey",
    label: "Gemini API key",
    hint: "Used for AI analysis, Architecture, System Design, and Code Review.",
    link: "https://aistudio.google.com/apikey",
  },
  {
    id: "githubToken",
    label: "GitHub token (optional)",
    hint: "Read-only PAT for the Pipeline — list repos and PRs. Needs `repo` (or public_repo) scope.",
    link: "https://github.com/settings/tokens/new?scopes=repo&description=DevLens",
  },
];

export function ApiKeysForm() {
  const pagespeedKey = useKeysStore((s) => s.pagespeedKey);
  const geminiKey = useKeysStore((s) => s.geminiKey);
  const githubToken = useKeysStore((s) => s.githubToken);
  const setKeys = useKeysStore((s) => s.setKeys);
  const clearKeys = useKeysStore((s) => s.clearKeys);
  // Persisted values are absent from server HTML — show empty (server default) until
  // hydrated so the controlled inputs don't diverge and trip React #418 on /settings.
  const hydrated = useHydrated();
  const values = hydrated
    ? { pagespeedKey, geminiKey, githubToken }
    : { pagespeedKey: "", geminiKey: "", githubToken: "" };
  const [reveal, setReveal] = useState<Record<string, boolean>>({});

  return (
    <SectionPanel title="API Keys" eyebrow="Bring your own key">
      <div className="space-y-5">
        <p className="text-muted text-sm leading-6">
          Keys are stored only in this browser and sent{" "}
          <strong className="text-ink">directly to Google</strong> — they never pass through our servers.
          Saved automatically. Both are required — audits and AI features stay disabled until their key is
          added.
        </p>

        {FIELDS.map((field) => (
          <div key={field.id} className="space-y-1.5">
            <label htmlFor={field.id} className="text-ink text-sm font-medium">
              {field.label}
            </label>
            <div className="relative min-w-0">
              <KeyRound className="text-faint absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
              <Input
                id={field.id}
                type={reveal[field.id] ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                placeholder="Paste your key…"
                className="h-10 px-8 font-mono text-xs"
                value={values[field.id]}
                onChange={(event) => setKeys({ [field.id]: event.target.value })}
              />
              <button
                type="button"
                aria-label={reveal[field.id] ? "Hide key" : "Show key"}
                onClick={() => setReveal((r) => ({ ...r, [field.id]: !r[field.id] }))}
                className="text-faint hover:text-ink absolute top-1/2 right-2 -translate-y-1/2"
              >
                {reveal[field.id] ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <p className="text-faint text-xs">
              {field.hint}{" "}
              <a
                href={field.link}
                target="_blank"
                rel="noreferrer"
                className="text-accent underline underline-offset-2"
              >
                Get a key →
              </a>
            </p>
          </div>
        ))}

        <Button variant="outline" onClick={clearKeys}>
          Clear keys
        </Button>
      </div>
    </SectionPanel>
  );
}
