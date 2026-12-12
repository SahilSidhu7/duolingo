"use client";

import clsx from "clsx";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { NavLeague } from "@/components/ui/Icons";
import { PageSpinner } from "@/components/ui/Spinner";
import { useLeaderboard } from "@/hooks/queries";

function daysLeft(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

const MEDAL = ["#FFC800", "#C0C8D0", "#E08A4E"];

export default function LeaderboardPage() {
  const { data } = useLeaderboard();
  if (!data) return <PageSpinner />;
  const promoteEnd = data.promote_top;
  const demoteStart = data.entries.length - data.demote_bottom;
  return (
    <div>
      <div className="flex flex-col items-center border-b-2 border-line pb-6 text-center">
        <div className="mb-3 flex items-end gap-3">
          {["#CD7F32", "#C0C8D0", "#FFC800", "#CE82FF", "#FF4B4B"].map((c, i) => (
            <div key={c} className={clsx("rounded-xl", i === 0 ? "h-16 w-14" : "h-12 w-10 opacity-30")} style={{ background: c }}>
              {i === 0 && <NavLeague size={56} />}
            </div>
          ))}
        </div>
        <h1 className="text-2xl font-black text-ink-strong">{data.league.name}</h1>
        <p className="text-muted">Top {data.promote_top} advance to the next league</p>
        <p className="mt-1 font-extrabold text-gold-dark">{daysLeft(data.ends_at)} days left</p>
      </div>
      <ol className="py-2">
        {data.entries.map((e, i) => (
          <li key={e.user_id}>
            {i === promoteEnd && <ZoneDivider label="Promotion zone" color="text-green" />}
            {i === demoteStart && <ZoneDivider label="Demotion zone" color="text-red" />}
            <Link
              href={`/profile/?u=${e.username}`}
              className={clsx(
                "flex items-center gap-4 rounded-2xl px-4 py-3",
                e.is_me ? "border-2 border-sel-line bg-sel-bg" : "hover:bg-surface-2",
              )}
            >
              <span
                className={clsx(
                  "w-8 text-center text-lg font-black",
                  e.zone === "promotion" ? "text-green" : e.zone === "demotion" ? "text-red" : "text-muted",
                )}
              >
                {e.rank <= 3 ? (
                  <span
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white"
                    style={{ background: MEDAL[e.rank - 1] }}
                  >
                    {e.rank}
                  </span>
                ) : (
                  e.rank
                )}
              </span>
              <Avatar name={e.display_name} color={e.avatar_color} size={44} />
              <span className={clsx("flex-1 truncate text-lg font-extrabold", e.is_me ? "text-sel-ink" : "text-ink-strong")}>
                {e.display_name}
                {e.is_me && " (you)"}
              </span>
              <span className="text-muted">{e.xp} XP</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ZoneDivider({ label, color }: { label: string; color: string }) {
  return (
    <div className={clsx("my-2 flex items-center gap-3 px-4 text-sm font-black uppercase tracking-wider", color)}>
      <span className="h-0.5 flex-1 bg-current opacity-40" />
      {label}
      <span className="h-0.5 flex-1 bg-current opacity-40" />
    </div>
  );
}
