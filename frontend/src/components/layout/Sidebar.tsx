"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMe } from "@/hooks/queries";
import { NavHome, NavLeague, NavMore, NavPractice, NavProfile, NavQuests, NavSettings, NavShop } from "@/components/ui/Icons";

export const NAV = [
  { href: "/learn/", label: "Learn", Icon: NavHome },
  { href: "/practice/", label: "Practice", Icon: NavPractice },
  { href: "/leaderboard/", label: "Leaderboards", Icon: NavLeague },
  { href: "/quests/", label: "Quests", Icon: NavQuests },
  { href: "/shop/", label: "Shop", Icon: NavShop },
  { href: "/profile/", label: "Profile", Icon: NavProfile },
  { href: "/more/", label: "More", Icon: NavMore },
];

export function isActive(pathname: string, href: string) {
  const p = pathname.endsWith("/") ? pathname : pathname + "/";
  return p === href || (href === "/learn/" && p === "/");
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx("select-none text-[32px] font-black lowercase tracking-tight text-green", className)}>duolingo</span>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  useMe();
  return (
    <aside className="sticky top-0 hidden h-screen w-[88px] shrink-0 flex-col border-r-2 border-line px-3 py-6 md:flex lg:w-64 lg:px-4">
      <Link href="/learn/" className="mb-6 flex h-12 items-center px-2 lg:px-4">
        <Logo className="hidden lg:block" />
        <span className="text-3xl font-black text-green lg:hidden">l</span>
      </Link>
      <nav className="flex flex-col gap-2">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex h-[52px] items-center gap-5 rounded-xl border-2 px-3 text-[15px] font-extrabold uppercase tracking-wide transition-colors lg:px-4",
                active ? "border-sel-line bg-sel-bg text-sel-ink" : "border-transparent text-muted hover:bg-surface-2",
              )}
            >
              <Icon size={32} />
              <span className="hidden lg:inline">{label}</span>
            </Link>
          );
        })}
      </nav>
      <Link
        href="/settings/"
        className={clsx(
          "mt-auto flex h-[52px] items-center gap-5 rounded-xl border-2 px-3 text-[15px] font-extrabold uppercase tracking-wide lg:px-4",
          isActive(pathname, "/settings/") ? "border-sel-line bg-sel-bg text-sel-ink" : "border-transparent text-muted hover:bg-surface-2",
        )}
      >
        <NavSettings size={32} />
        <span className="hidden lg:inline">Settings</span>
      </Link>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  // Every section, More included (it links to Settings), so nothing is desktop-only.
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t-2 border-line bg-bg px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
      {NAV.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          className={clsx(
            "flex h-12 min-w-0 max-w-14 flex-1 items-center justify-center rounded-xl border-2",
            isActive(pathname, href) ? "border-sel-line bg-sel-bg" : "border-transparent",
          )}
        >
          <Icon size={28} />
        </Link>
      ))}
    </nav>
  );
}
