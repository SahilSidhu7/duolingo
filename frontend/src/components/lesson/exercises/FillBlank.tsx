"use client";

import clsx from "clsx";
import { useCallback, useState } from "react";
import { sounds } from "@/lib/sound";
import { KeyBadge, Prompt, SpeakButton, useNumberKeys } from "./shared";
import type { ExerciseProps } from "./types";

export function FillBlank({ exercise, locked, onChange }: ExerciseProps<"fill_blank">) {
  const { before, after, options, translation } = exercise.payload;
  const [choice, setChoice] = useState<string | null>(null);

  const choose = useCallback(
    (word: string) => {
      if (locked) return;
      sounds.tap();
      setChoice(word);
      onChange({ text: word });
    },
    [locked, onChange],
  );
  useNumberKeys(!locked, (n) => options[n - 1] && choose(options[n - 1]));

  return (
    <div>
      <Prompt>{exercise.prompt}</Prompt>
      <div className="mb-2 flex items-start gap-3">
        <SpeakButton text={exercise.tts_text} lang={exercise.tts_lang} size="sm" />
        <p className="text-2xl leading-[2.4rem] text-ink-strong">
          {before}
          <span
            className={clsx(
              "mx-1 inline-block min-w-[90px] rounded-xl border-2 border-b-4 px-3 text-center align-middle leading-9",
              choice ? "border-sel-line bg-sel-bg text-sel-ink" : "border-dashed border-line text-transparent",
            )}
          >
            {choice ?? "____"}
          </span>
          {after}
        </p>
      </div>
      <p className="mb-10 text-muted">{translation}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {options.map((o, i) => (
          <button
            key={o}
            disabled={locked}
            onClick={() => choose(o)}
            className={clsx(
              "tile flex items-center gap-3 rounded-2xl px-5 py-3 text-lg",
              choice === o ? "border-sel-line bg-sel-bg text-sel-ink" : "text-ink-strong hover:bg-surface-2",
            )}
          >
            <KeyBadge n={i + 1} active={choice === o} />
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
