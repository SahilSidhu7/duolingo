import Link from "next/link";
import { BookIcon } from "@/components/ui/Icons";
import type { PathUnit } from "@/lib/types";
import { UNIT_THEME } from "./theme";

export function UnitHeader({ unit }: { unit: PathUnit }) {
  const t = UNIT_THEME[unit.color];
  return (
    <div
      className="sticky top-[62px] z-20 flex items-center justify-between gap-4 rounded-2xl px-5 py-4 text-white xl:top-4"
      style={{ background: t.bg, boxShadow: `0 4px 0 ${t.shadow}` }}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-extrabold uppercase tracking-wider opacity-80">Section 1, Unit {unit.position}</p>
        <h2 className="truncate text-[22px] font-black leading-tight">{unit.title}</h2>
        <p className="hidden text-sm opacity-90 sm:block">{unit.description}</p>
      </div>
      <Link
        href="/more/"
        className="flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-3 text-sm font-extrabold uppercase tracking-wide"
        style={{ borderColor: t.shadow, boxShadow: `0 4px 0 ${t.shadow}` }}
      >
        <BookIcon size={22} />
        <span className="hidden sm:inline">Guidebook</span>
      </Link>
    </div>
  );
}
