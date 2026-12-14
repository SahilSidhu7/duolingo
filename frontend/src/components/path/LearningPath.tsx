"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { GemIcon } from "@/components/ui/Icons";
import { Mascot } from "@/components/ui/Mascot";
import { useToast } from "@/components/ui/Toast";
import { useInvalidateProgress, useMe } from "@/hooks/queries";
import { api, ApiError } from "@/lib/api";
import { sounds } from "@/lib/sound";
import type { LearningPath as Path, PathSkill, PathUnit } from "@/lib/types";
import { PathNode } from "./PathNode";
import { PATH_OFFSETS, UNIT_THEME } from "./theme";
import { UnitHeader } from "./UnitHeader";

export function LearningPath({ path }: { path: Path }) {
  const [selected, setSelected] = useState<number | null>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center" });
  }, [path.course.id]);

  useEffect(() => {
    const close = () => setSelected(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  return (
    <div className="flex flex-col gap-10">
      {path.units.map((unit) => (
        <section key={unit.id}>
          <UnitHeader unit={unit} />
          <div className="relative mt-12 flex flex-col items-center gap-6">
            {unit.skills.map((skill, i) => (
              <div
                key={skill.id}
                ref={skill.state === "active" ? activeRef : undefined}
                className={selected === skill.id ? "relative z-30" : "relative"}
                style={{ transform: `translateX(${PATH_OFFSETS[i % PATH_OFFSETS.length]}px)` }}
                onClick={(e) => e.stopPropagation()}
              >
                <PathNode
                  skill={skill}
                  color={unit.color}
                  selected={selected === skill.id}
                  onClick={() => setSelected(selected === skill.id ? null : skill.id)}
                />
                <AnimatePresence>
                  {selected === skill.id && (
                    <SkillPopover
                      skill={skill}
                      unit={unit}
                      offset={PATH_OFFSETS[i % PATH_OFFSETS.length]}
                      onClose={() => setSelected(null)}
                    />
                  )}
                </AnimatePresence>
              </div>
            ))}
            {/* Mascot flourish beside the winding path */}
            <div
              className="pointer-events-none absolute top-[150px] hidden sm:block"
              style={unit.position % 2 ? { left: "8%" } : { right: "8%" }}
            >
              <Mascot mood={unit.position % 2 ? "wave" : "think"} size={110} />
            </div>
          </div>
        </section>
      ))}
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <Mascot mood="cheer" size={120} />
        <p className="max-w-xs text-muted">More units are on the way. Keep your streak going!</p>
      </div>
    </div>
  );
}

/**
 * The popover is centered on the path rather than on its node (nodes zig-zag up to
 * 70px off center), so on a phone it never runs into the screen edge; the arrow
 * still points at the node.
 */
function SkillPopover({
  skill,
  unit,
  offset,
  onClose,
}: {
  skill: PathSkill;
  unit: PathUnit;
  offset: number;
  onClose: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const invalidate = useInvalidateProgress();
  const { data: me } = useMe();
  const [busy, setBusy] = useState(false);
  const t = UNIT_THEME[unit.color];
  const locked = skill.state === "locked";

  const start = () => {
    if (skill.kind === "chest") return openChest();
    if (me && me.hearts.count <= 0) {
      toast({ title: "You're out of hearts", body: "Practice or refill to keep learning.", tone: "error" });
      return;
    }
    router.push(`/lesson/?skill=${skill.id}`);
  };

  const openChest = async () => {
    setBusy(true);
    try {
      const res = await api.openChest(skill.id);
      sounds.chest();
      toast({ title: `+${res.gems_earned} gems!`, body: "You opened a chest.", icon: <GemIcon size={32} />, tone: "success" });
      invalidate();
      onClose();
    } catch (e) {
      toast({ title: "Chest locked", body: e instanceof ApiError ? e.message : undefined, tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  const title = skill.kind === "chest" ? "Treasure chest" : skill.title;
  const subtitle = locked
    ? "Complete all levels above to unlock this!"
    : skill.kind === "chest"
      ? skill.state === "completed"
        ? "Already opened"
        : "Open it to collect gems"
      : skill.state === "completed"
        ? "You completed this level! Practice it again for more XP."
        : `Lesson ${skill.lessons_completed + 1} of ${skill.lesson_count}`;

  const cta =
    skill.kind === "chest"
      ? "Open chest"
      : skill.state === "completed"
        ? "Practice +10 XP"
        : skill.kind === "review"
          ? "Start review +10 XP"
          : "Start +10 XP";

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      transition={{ duration: 0.15 }}
      className="absolute top-[108px] z-30 w-[min(300px,calc(100vw-2rem))] -translate-x-1/2"
      style={{ left: `calc(50% - ${offset}px)` }}
    >
      <div
        className="relative rounded-2xl p-4 text-left"
        style={{ background: locked ? "var(--surface-2)" : t.bg, border: locked ? "2px solid var(--line)" : undefined }}
      >
        <span
          className="absolute -top-2 h-4 w-4 -translate-x-1/2 rotate-45"
          style={{ left: `calc(50% + ${offset}px)`, background: locked ? "var(--surface-2)" : t.bg }}
        />
        <h3 className={"text-lg font-black " + (locked ? "text-faint" : "text-white")}>{title}</h3>
        <p className={"mb-3 " + (locked ? "text-faint" : "text-white/90")}>{subtitle}</p>
        {locked ? (
          <Button variant="locked" full disabled>
            Locked
          </Button>
        ) : (
          skill.state !== "completed" || skill.kind !== "chest" ? (
            <Button
              variant="white"
              full
              onClick={start}
              disabled={busy}
              style={{ color: t.bg }}
            >
              {cta}
            </Button>
          ) : null
        )}
      </div>
    </motion.div>
  );
}
