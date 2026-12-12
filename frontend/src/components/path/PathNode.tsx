"use client";

import clsx from "clsx";
import { motion } from "motion/react";
import { CheckIcon, ChestIcon, CrownIcon, StarIcon, TrophyIcon } from "@/components/ui/Icons";
import type { PathSkill, UnitColor } from "@/lib/types";
import { UNIT_THEME } from "./theme";

const RING = 100;
const STROKE = 9;

/** One circular level on the path (or a chest). */
export function PathNode({
  skill,
  color,
  selected,
  onClick,
}: {
  skill: PathSkill;
  color: UnitColor;
  selected: boolean;
  onClick: () => void;
}) {
  const t = UNIT_THEME[color];
  const locked = skill.state === "locked";
  const active = skill.state === "active";
  const done = skill.state === "completed";

  if (skill.kind === "chest") {
    return (
      <button onClick={onClick} aria-label="Chest" className="relative flex h-[100px] w-[100px] items-center justify-center">
        {active && <StartBubble label="Open" color={t.bg} />}
        <motion.div whileTap={{ scale: 0.92 }} className={active ? "animate-bob" : undefined}>
          <ChestIcon size={78} open={done} muted={locked} />
        </motion.div>
      </button>
    );
  }

  const bg = locked ? "var(--locked)" : done && skill.crowns >= 2 ? "#FFC800" : t.bg;
  const shadow = locked ? "var(--locked-dark)" : done && skill.crowns >= 2 ? "#E5A000" : t.shadow;
  const progress = skill.lesson_count ? skill.lessons_completed / skill.lesson_count : 0;
  const r = (RING - STROKE) / 2;
  const circ = 2 * Math.PI * r;

  const icon =
    skill.kind === "review" ? (
      <TrophyIcon size={36} muted={locked} />
    ) : done ? (
      <CheckIcon size={38} />
    ) : (
      <StarIcon size={36} color={locked ? "var(--locked-dark)" : "#fff"} />
    );

  return (
    <div className="relative flex h-[100px] w-[100px] items-center justify-center">
      {active && <StartBubble label={skill.lessons_completed ? "Jump in" : "Start"} color={t.bg} />}
      {active && (
        <svg width={RING} height={RING} className="absolute inset-0 -rotate-90">
          <circle cx={RING / 2} cy={RING / 2} r={r} stroke="var(--line)" strokeWidth={STROKE} fill="none" />
          <circle
            cx={RING / 2}
            cy={RING / 2}
            r={r}
            stroke={t.bg}
            strokeWidth={STROKE}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-700"
          />
        </svg>
      )}
      <button
        onClick={onClick}
        aria-label={skill.title}
        className={clsx(
          "relative flex h-[62px] w-[70px] items-center justify-center rounded-[50%] transition-transform active:translate-y-[6px]",
          selected && "translate-y-[2px]",
        )}
        style={{ background: bg, boxShadow: `0 ${selected ? 6 : 8}px 0 ${shadow}` }}
      >
        <span className="absolute left-[18%] top-[12%] h-[22%] w-[30%] rounded-full bg-white/25" />
        {icon}
      </button>
      {done && skill.crowns > 0 && skill.kind === "lesson" && (
        <span className="absolute -bottom-1 right-1 flex items-center gap-0.5 rounded-full bg-bg px-1 text-xs font-black text-gold-dark">
          <CrownIcon size={16} />
          {skill.crowns}
        </span>
      )}
    </div>
  );
}

function StartBubble({ label, color }: { label: string; color: string }) {
  return (
    <div className="pointer-events-none absolute -top-12 left-1/2 z-10 -translate-x-1/2 animate-bob">
      <div
        className="relative whitespace-nowrap rounded-xl border-2 border-line bg-bg px-3 py-2 text-[15px] font-extrabold uppercase tracking-wide"
        style={{ color }}
      >
        {label}
        <span className="absolute -bottom-[9px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-line bg-bg" />
      </div>
    </div>
  );
}
