"use client";

import clsx from "clsx";
import { useEffect } from "react";
import { SpeakerIcon } from "@/components/ui/Icons";
import { speak } from "@/lib/speech";

export function Prompt({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-6 text-2xl font-black text-ink-strong sm:text-[32px] sm:leading-tight">{children}</h1>;
}

export function SpeakButton({ text, lang, size = "md" }: { text: string | null; lang: string | null; size?: "sm" | "md" }) {
  if (!text) return null;
  return (
    <button
      type="button"
      aria-label="Play audio"
      onClick={(e) => {
        e.stopPropagation();
        speak(text, lang);
      }}
      className={clsx(
        "btn-3d flex shrink-0 items-center justify-center rounded-xl bg-blue text-white",
        size === "md" ? "h-11 w-11" : "h-8 w-8",
      )}
      style={{ ["--btn-shadow" as string]: "#1899D6" }}
    >
      <SpeakerIcon size={size === "md" ? 24 : 18} />
    </button>
  );
}

/** Calls `onKey(n)` for number keys 1-9, and 10 for "0" (option shortcuts). */
export function useNumberKeys(enabled: boolean, onKey: (n: number) => void) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (!/^[0-9]$/.test(e.key)) return;
      onKey(e.key === "0" ? 10 : Number(e.key));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enabled, onKey]);
}

export function KeyBadge({ n, active }: { n: number; active?: boolean }) {
  return (
    <span
      className={clsx(
        "hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-sm font-extrabold sm:flex",
        active ? "border-sel-line text-sel-ink" : "border-line text-faint",
      )}
    >
      {n % 10}
    </span>
  );
}
