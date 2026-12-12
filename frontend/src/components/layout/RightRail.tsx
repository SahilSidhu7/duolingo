"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { BoltIcon, ChestIcon, NavLeague, TargetIcon, BookIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useLeaderboard, useMe, useQuests } from "@/hooks/queries";
import { TopStats } from "./TopStats";

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border-2 border-line p-5">{children}</section>;
}

export const QUEST_ICON: Record<string, React.ReactNode> = {
  bolt: <BoltIcon size={36} />,
  book: <BookIcon size={36} />,
  target: <TargetIcon size={36} />,
};

export function QuestList({ compact = false }: { compact?: boolean }) {
  const { data: quests } = useQuests();
  return (
    <div className="flex flex-col gap-5">
      {quests?.map((q) => (
        <div key={q.key} className="flex items-center gap-3">
          {QUEST_ICON[q.icon]}
          <div className="flex-1">
            <p className={compact ? "mb-2 font-extrabold text-ink-strong" : "mb-2 text-lg font-extrabold text-ink-strong"}>
              {q.title}
            </p>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <ProgressBar value={q.progress} max={q.goal} color="bg-gold" height={18} />
                <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-faint mix-blend-difference">
                  {q.progress} / {q.goal}
                </span>
              </div>
              <ChestIcon size={28} open={q.progress >= q.goal} muted={q.progress < q.goal} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RightRail() {
  const { data: me } = useMe();
  const { data: board } = useLeaderboard();
  const mine = board?.entries.find((e) => e.is_me);
  return (
    <aside className="sticky top-0 hidden h-screen w-[368px] shrink-0 flex-col gap-6 overflow-y-auto px-6 py-6 no-scrollbar xl:flex">
      <TopStats />

      <section className="rounded-2xl border-2 border-line bg-gradient-to-br from-purple/15 to-blue/15 p-5">
        <span className="rounded-md bg-gradient-to-r from-purple to-blue px-2 py-0.5 text-xs font-black uppercase tracking-wider text-white">
          Super
        </span>
        <h3 className="mt-3 text-xl font-black text-ink-strong">Try Super for free</h3>
        <p className="mb-4 mt-1 text-muted">No ads, unlimited hearts and personalized practice. Coming soon!</p>
        <Link href="/more/">
          <Button variant="super" full>
            Learn more
          </Button>
        </Link>
      </section>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-black text-ink-strong">{board?.league.name ?? "League"}</h3>
          <Link href="/leaderboard/" className="text-sm font-extrabold uppercase text-blue">
            View league
          </Link>
        </div>
        <div className="flex items-center gap-4">
          <NavLeague size={56} />
          <p className="text-muted">
            {mine ? (
              <>
                You&apos;re ranked <span className="font-black text-ink-strong">#{mine.rank}</span> with{" "}
                <span className="font-black text-ink-strong">{mine.xp} XP</span> this week.
              </>
            ) : (
              "Complete a lesson to join this week's leaderboard."
            )}
          </p>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-black text-ink-strong">Daily Quests</h3>
          <Link href="/quests/" className="text-sm font-extrabold uppercase text-blue">
            View all
          </Link>
        </div>
        <QuestList compact />
      </Card>

      {me && (
        <Card>
          <h3 className="mb-3 text-xl font-black text-ink-strong">Daily goal</h3>
          <div className="flex items-center gap-3">
            <BoltIcon size={36} />
            <div className="flex-1">
              <ProgressBar value={me.daily_goal.today_xp} max={me.daily_goal.goal} color="bg-gold" height={18} />
              <p className="mt-1 text-sm text-muted">
                {me.daily_goal.today_xp}/{me.daily_goal.goal} XP today
              </p>
            </div>
          </div>
        </Card>
      )}

      <footer className="flex flex-wrap justify-center gap-x-4 gap-y-1 pb-4 text-xs font-extrabold uppercase text-faint">
        <span>About</span>
        <span>Help</span>
        <span>Privacy</span>
        <span className="w-full text-center normal-case">Unofficial educational clone, not affiliated with Duolingo, Inc.</span>
      </footer>
    </aside>
  );
}
