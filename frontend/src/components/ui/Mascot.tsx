// "Pip" — the app's original mascot: a round lime-green sprout creature.
import clsx from "clsx";

export type Mood = "happy" | "cheer" | "sad" | "think" | "wave";

export function Mascot({ mood = "happy", size = 120, className }: { mood?: Mood; size?: number; className?: string }) {
  const arms = {
    happy: { l: "M22 70 12 78", r: "M98 70l10 8" },
    cheer: { l: "M24 62 10 42", r: "M96 62l14-20" },
    wave: { l: "M22 70 12 78", r: "M96 62l16-16" },
    sad: { l: "M24 72l-6 12", r: "M96 72l6 12" },
    think: { l: "M22 70 12 78", r: "M96 66l-14-6" },
  }[mood];
  return (
    <svg viewBox="0 0 120 130" width={size} height={(size * 130) / 120} className={className} aria-hidden>
      {/* leaf sprout */}
      <path d="M60 22c-2-10 4-18 14-20-1 10-6 17-14 20Z" fill="#58A700" />
      <path d="M60 22c0-8-6-14-14-15 0 8 6 14 14 15Z" fill="#89E219" />
      <path d="M60 30V20" stroke="#58A700" strokeWidth="4" strokeLinecap="round" />
      {/* arms */}
      <path d={arms.l} stroke="#58A700" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d={arms.r} stroke="#58A700" strokeWidth="9" strokeLinecap="round" fill="none" />
      {/* feet */}
      <ellipse cx="44" cy="118" rx="11" ry="6" fill="#FF9600" />
      <ellipse cx="76" cy="118" rx="11" ry="6" fill="#FF9600" />
      {/* body */}
      <ellipse cx="60" cy="72" rx="40" ry="44" fill="#58CC02" />
      <ellipse cx="60" cy="86" rx="25" ry="24" fill="#D7FFB8" />
      {/* eyes */}
      <circle cx="45" cy="58" r="12" fill="#fff" />
      <circle cx="75" cy="58" r="12" fill="#fff" />
      {mood === "sad" ? (
        <>
          <path d="M38 60q7 5 14 0M68 60q7 5 14 0" stroke="#3C3C3C" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M83 66c2 4 2 7 0 9-2-2-2-5 0-9Z" fill="#84D8FF" />
        </>
      ) : (
        <>
          <circle cx={mood === "think" ? 49 : 47} cy={mood === "think" ? 54 : 59} r="5.5" fill="#3C3C3C" />
          <circle cx={mood === "think" ? 79 : 77} cy={mood === "think" ? 54 : 59} r="5.5" fill="#3C3C3C" />
          <circle cx="49" cy="56" r="1.8" fill="#fff" />
          <circle cx="79" cy="56" r="1.8" fill="#fff" />
        </>
      )}
      {/* beak / mouth */}
      {mood === "sad" ? (
        <path d="M52 82q8-6 16 0" stroke="#E08600" strokeWidth="5" fill="none" strokeLinecap="round" />
      ) : mood === "cheer" ? (
        <path d="M50 75q10 14 20 0Z" fill="#FF9600" />
      ) : (
        <path d="M53 74h14l-7 8Z" fill="#FF9600" />
      )}
      {/* cheeks */}
      <circle cx="33" cy="74" r="5" fill="#FF86D0" opacity=".45" />
      <circle cx="87" cy="74" r="5" fill="#FF86D0" opacity=".45" />
    </svg>
  );
}

/** Mascot with a speech bubble, used above exercises. */
export function MascotSays({ children, mood = "happy" }: { children: React.ReactNode; mood?: Mood }) {
  return (
    <div className="flex items-end gap-3">
      <Mascot mood={mood} size={96} className={clsx("shrink-0")} />
      <div className="relative mb-10 rounded-2xl border-2 border-line px-4 py-3 text-ink-strong">
        <span className="absolute -left-[9px] bottom-4 h-4 w-4 rotate-45 border-b-2 border-l-2 border-line bg-bg" />
        {children}
      </div>
    </div>
  );
}
