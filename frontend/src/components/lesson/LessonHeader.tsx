"use client";

import { AnimatePresence, motion } from "motion/react";
import { CloseIcon, HeartIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";

export function LessonHeader({
  progress,
  hearts,
  showHearts,
  combo,
  onQuit,
}: {
  progress: number;
  hearts: number;
  showHearts: boolean;
  combo: number;
  onQuit: () => void;
}) {
  return (
    <header className="mx-auto flex w-full max-w-[1000px] items-center gap-4 px-4 pt-6 sm:pt-10">
      <button aria-label="Quit lesson" onClick={onQuit} className="text-faint hover:text-muted">
        <CloseIcon size={28} />
      </button>
      <div className="relative flex-1">
        <AnimatePresence>
          {combo >= 3 && (
            <motion.span
              key={combo}
              initial={{ opacity: 0, y: 6, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute -top-6 left-2 text-sm font-black uppercase tracking-wider text-orange"
            >
              {combo} in a row
            </motion.span>
          )}
        </AnimatePresence>
        <ProgressBar value={progress} max={1} glow={combo >= 3} color={combo >= 3 ? "bg-orange" : "bg-green"} />
      </div>
      {showHearts && (
        <motion.div key={hearts} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="flex items-center gap-1.5">
          <HeartIcon size={30} empty={hearts === 0} />
          <span className={"text-lg font-black " + (hearts ? "text-red" : "text-faint")}>{hearts}</span>
        </motion.div>
      )}
    </header>
  );
}
