"use client";

import clsx from "clsx";
import { useCallback, useEffect, useState } from "react";
import { speak } from "@/lib/speech";
import { sounds } from "@/lib/sound";
import type { PairItem } from "@/lib/types";
import { KeyBadge, Prompt, useNumberKeys } from "./shared";
import type { ExerciseProps } from "./types";

type Side = "left" | "right";

/** Tap the matching pairs. Finishes itself once every pair is matched. */
export function MatchPairs({ exercise, locked, onAutoSubmit }: ExerciseProps<"match_pairs">) {
  const { left, right } = exercise.payload;
  const [pick, setPick] = useState<{ left?: PairItem; right?: PairItem }>({});
  const [matched, setMatched] = useState<[number, number][]>([]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [flash, setFlash] = useState<number[]>([]);

  const isMatched = (id: number) => matched.some(([l, r]) => l === id || r === id);

  useEffect(() => {
    if (matched.length === left.length && !locked) onAutoSubmit({ pairs: matched });
  }, [matched, left.length, locked, onAutoSubmit]);

  const tap = useCallback(
    (side: Side, item: PairItem) => {
      if (locked || isMatched(item.id)) return;
      if (side === "left") speak(item.text, exercise.tts_lang ?? undefined);
      const next = { ...pick, [side]: item };
      if (!next.left || !next.right) {
        sounds.tap();
        setPick(next);
        return;
      }
      if (next.left.pair === next.right.pair) {
        sounds.correct();
        const pair: [number, number] = [next.left.id, next.right.id];
        setFlash(pair);
        setTimeout(() => setFlash([]), 350);
        setMatched((m) => [...m, pair]);
      } else {
        sounds.wrong();
        setWrong([next.left.id, next.right.id]);
        setTimeout(() => setWrong([]), 500);
      }
      setPick({});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locked, pick, matched, exercise.tts_lang],
  );

  const all = [...left.map((i) => ["left", i] as const), ...right.map((i) => ["right", i] as const)];
  useNumberKeys(!locked, (n) => {
    const entry = all[n - 1];
    if (entry) tap(entry[0], entry[1]);
  });

  const cell = (side: Side, item: PairItem, n: number) => {
    const selected = pick[side]?.id === item.id;
    const done = isMatched(item.id);
    return (
      <button
        key={item.id}
        disabled={locked || done}
        onClick={() => tap(side, item)}
        className={clsx(
          "tile flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg",
          flash.includes(item.id) && "border-green-light bg-ok-bg text-green-dark",
          !flash.includes(item.id) && done && "border-line text-locked-dark opacity-60",
          wrong.includes(item.id) && "animate-shake border-red bg-bad-bg text-red",
          !done && !wrong.includes(item.id) && selected && "border-sel-line bg-sel-bg text-sel-ink",
          !done && !wrong.includes(item.id) && !selected && "text-ink-strong hover:bg-surface-2",
        )}
      >
        <KeyBadge n={n} active={selected} />
        <span className="flex-1 text-center font-bold">{item.text}</span>
      </button>
    );
  };

  return (
    <div>
      <Prompt>{exercise.prompt}</Prompt>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:gap-x-8">
        <div className="flex flex-col gap-3">{left.map((it, i) => cell("left", it, i + 1))}</div>
        <div className="flex flex-col gap-3">{right.map((it, i) => cell("right", it, left.length + i + 1))}</div>
      </div>
    </div>
  );
}
