"use client";

import clsx from "clsx";
import { useCallback, useState } from "react";
import { MascotSays } from "@/components/ui/Mascot";
import { speak } from "@/lib/speech";
import { sounds } from "@/lib/sound";
import { KeyBadge, Prompt, SpeakButton, useNumberKeys } from "./shared";
import type { ExerciseProps } from "./types";

export function MultipleChoice({ exercise, locked, onChange }: ExerciseProps<"multiple_choice">) {
  const { variant, options, text } = exercise.payload;
  const [selected, setSelected] = useState<number | null>(null);

  const choose = useCallback(
    (id: number) => {
      if (locked) return;
      setSelected(id);
      onChange({ option_id: id });
      sounds.tap();
      // Picture cards show target-language words: say them aloud when tapped.
      if (variant === "picture") speak(options.find((o) => o.id === id)?.text, exercise.tts_lang ?? undefined);
    },
    [locked, onChange, options, variant, exercise.tts_lang],
  );
  useNumberKeys(!locked, (n) => options[n - 1] && choose(options[n - 1].id));

  const ttsLang = variant === "picture" ? null : exercise.tts_lang;

  return (
    <div>
      <Prompt>{exercise.prompt}</Prompt>
      {variant === "sentence" && text && (
        <div className="mb-8">
          <MascotSays>
            <span className="flex items-center gap-3 text-lg">
              <SpeakButton text={exercise.tts_text} lang={ttsLang} size="sm" />
              {text}
            </span>
          </MascotSays>
        </div>
      )}
      {variant === "picture" ? (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {options.map((o, i) => (
            <button
              key={o.id}
              disabled={locked}
              onClick={() => choose(o.id)}
              className={clsx(
                "tile flex flex-col items-center justify-between rounded-2xl p-2 text-left sm:p-4",
                selected === o.id ? "border-sel-line bg-sel-bg text-sel-ink" : "text-ink hover:bg-surface-2",
              )}
            >
              <span className="flex flex-1 items-center py-4 text-[48px] leading-none sm:text-[80px]">{o.emoji}</span>
              <span className="flex w-full items-center justify-between gap-2">
                <span className="text-base font-extrabold sm:text-lg">{o.text}</span>
                <KeyBadge n={i + 1} active={selected === o.id} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {options.map((o, i) => (
            <button
              key={o.id}
              disabled={locked}
              onClick={() => choose(o.id)}
              className={clsx(
                "tile flex items-center gap-4 rounded-2xl px-4 py-3 text-left text-lg",
                selected === o.id ? "border-sel-line bg-sel-bg text-sel-ink" : "text-ink hover:bg-surface-2",
              )}
            >
              <KeyBadge n={i + 1} active={selected === o.id} />
              <span className="font-bold">{o.text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
