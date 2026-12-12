"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { BoltIcon, CrownIcon, FlameIcon, Flag, NavLeague, StarIcon, TargetIcon } from "@/components/ui/Icons";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { PageSpinner } from "@/components/ui/Spinner";
import { useMe, useProfile } from "@/hooks/queries";
import type { Achievement, Profile } from "@/lib/types";

const ACH_COLORS: Record<string, string> = {
  red: "#FF4B4B",
  green: "#58CC02",
  purple: "#CE82FF",
  blue: "#1CB0F6",
  gold: "#FFC800",
};

function ProfileView() {
  const params = useSearchParams();
  const { data: me } = useMe();
  const username = params.get("u") ?? me?.username;
  const { data: profile } = useProfile(username);
  if (!profile) return <PageSpinner />;
  return <ProfileContent profile={profile} />;
}

function ProfileContent({ profile }: { profile: Profile }) {
  const joined = new Date(profile.joined).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const s = profile.stats;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-6 border-b-2 border-line pb-8">
        <div className="flex-1">
          <h1 className="text-[28px] font-black text-ink-strong">{profile.display_name}</h1>
          <p className="text-muted">@{profile.username}</p>
          <p className="mt-2 text-muted">Joined {joined}</p>
          <div className="mt-3 flex gap-2">
            {profile.courses.map((c) => (
              <Flag key={c.id} code={c.flag} size={32} />
            ))}
          </div>
        </div>
        <Avatar name={profile.display_name} color={profile.avatar_color} size={112} />
      </div>

      <section>
        <h2 className="mb-4 text-2xl font-black text-ink-strong">Statistics</h2>
        <div className="grid grid-cols-2 gap-4">
          <Stat icon={<FlameIcon size={30} />} value={s.streak} label="Day streak" />
          <Stat icon={<BoltIcon size={30} />} value={s.xp_total} label="Total XP" />
          <Stat icon={<NavLeague size={30} />} value={s.league.replace(" League", "")} label="Current league" />
          <Stat icon={<CrownIcon size={30} />} value={s.skills_completed} label="Levels completed" />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-black text-ink-strong">This week</h2>
        <WeekChart days={profile.week_xp} />
      </section>

      {profile.courses.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-black text-ink-strong">Courses</h2>
          <div className="flex flex-col gap-3">
            {profile.courses.map((c) => (
              <div key={c.id} className="flex items-center gap-4 rounded-2xl border-2 border-line p-4">
                <Flag code={c.flag} size={40} />
                <span className="flex-1 text-lg font-extrabold text-ink-strong">{c.title}</span>
                <span className="text-muted">{c.xp} XP</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {profile.achievements.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-black text-ink-strong">Achievements</h2>
          <div className="overflow-hidden rounded-2xl border-2 border-line">
            {profile.achievements.map((a) => (
              <AchievementRow key={a.key} a={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border-2 border-line px-4 py-3">
      {icon}
      <div>
        <p className="text-xl font-black text-ink-strong">{value}</p>
        <p className="text-sm text-muted">{label}</p>
      </div>
    </div>
  );
}

function WeekChart({ days }: { days: { date: string; xp: number }[] }) {
  const max = Math.max(20, ...days.map((d) => d.xp));
  return (
    <div className="rounded-2xl border-2 border-line p-5">
      <div className="flex h-40 items-end justify-between gap-2">
        {days.map((d) => (
          <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-xs font-extrabold text-muted">{d.xp || ""}</span>
            <div
              className="w-full max-w-10 rounded-t-lg bg-gold transition-[height] duration-700"
              style={{ height: `${Math.max(4, (d.xp / max) * 110)}px`, opacity: d.xp ? 1 : 0.25 }}
            />
            <span className="text-xs font-extrabold uppercase text-faint">
              {new Date(d.date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short" })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const ACH_ICON: Record<string, React.ReactNode> = {
  flame: <FlameIcon size={40} />,
  sage: <BoltIcon size={40} />,
  scholar: <CrownIcon size={40} />,
  target: <TargetIcon size={40} />,
  globe: <StarIcon size={40} />,
};

function AchievementRow({ a }: { a: Achievement }) {
  const color = ACH_COLORS[a.color] ?? "#FFC800";
  return (
    <div className="flex items-center gap-4 border-b-2 border-line p-4 last:border-b-0">
      <div
        className="relative flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-xl"
        style={{ background: a.tier ? color : "var(--locked)", boxShadow: `0 4px 0 ${a.tier ? "rgba(0,0,0,.18)" : "var(--locked-dark)"}` }}
      >
        <span className={a.tier ? "" : "opacity-40 grayscale"}>{ACH_ICON[a.icon]}</span>
        <span className="text-[11px] font-black uppercase text-white">Level {Math.max(1, a.tier)}</span>
      </div>
      <div className="flex-1">
        <h3 className="text-lg font-black text-ink-strong">{a.title}</h3>
        <div className="my-1 flex items-center gap-3">
          <ProgressBar value={a.progress} max={a.goal} color="bg-gold" height={14} />
          <span className="shrink-0 text-sm text-muted">
            {a.progress}/{a.goal}
          </span>
        </div>
        <p className="text-muted">{a.description}</p>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <ProfileView />
    </Suspense>
  );
}
