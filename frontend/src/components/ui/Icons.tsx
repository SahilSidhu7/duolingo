// Original SVG icon set (hand-drawn shapes, no third-party assets).
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
const box = (size = 24) => ({ width: size, height: size });

export function FlameIcon({ size, active = true, ...p }: P & { active?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path
        d="M12 2c.6 3.2 4.8 5.6 4.8 11.1A4.9 4.9 0 0 1 12 22a5 5 0 0 1-5-5.2c0-2.3 1.3-3.6 2.2-4.7.3 1.3 1 2.2 2 2.5-.6-3.9.2-8 .8-12.6Z"
        fill={active ? "#FF9600" : "var(--locked)"}
      />
      <path
        d="M12.2 12.5c.4 1.8 2.6 2.7 2.6 5.2A2.8 2.8 0 0 1 12 20.5a2.8 2.8 0 0 1-2.8-2.8c0-1.4.9-2.3 1.5-2.9.2.6.6 1 1.1 1.1-.2-1.3.1-2.3.4-3.4Z"
        fill={active ? "#FFC800" : "var(--locked-dark)"}
      />
    </svg>
  );
}

export function GemIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M6 3h12l4 6-10 12L2 9l4-6Z" fill="#1CB0F6" />
      <path d="M2 9h20L12 21 2 9Z" fill="#1899D6" />
      <path d="M8 9l4 12 4-12H8Z" fill="#49C0F8" />
      <path d="M6 3l2 6h8l2-6H6Z" fill="#84D8FF" />
    </svg>
  );
}

export function HeartIcon({ size, empty = false, ...p }: P & { empty?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path
        d="M12 21s-8.5-5.1-9.6-10.6C1.6 6.6 4 4 7 4c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3 0 5.4 2.6 4.6 6.4C20.5 15.9 12 21 12 21Z"
        fill={empty ? "var(--locked)" : "#FF4B4B"}
      />
      {!empty && <ellipse cx="7.6" cy="8.4" rx="1.8" ry="1.2" fill="#fff" opacity=".55" transform="rotate(-30 7.6 8.4)" />}
    </svg>
  );
}

export function BoltIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6L13.5 2Z" fill="#FFC800" stroke="#E5A000" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function StarIcon({ size, color = "#fff", ...p }: P & { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path
        d="m12 2.8 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8L12 2.8Z"
        fill={color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon({ size, color = "#fff", ...p }: P & { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} fill="none" {...p}>
      <path d="m4.5 12.5 4.8 4.8L19.5 7" stroke={color} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LockIcon({ size, color = "var(--locked-dark)", ...p }: P & { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <rect x="4.5" y="10" width="15" height="11" rx="3" fill={color} />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke={color} strokeWidth="2.6" fill="none" />
    </svg>
  );
}

export function ChestIcon({ size, open = false, muted = false, ...p }: P & { open?: boolean; muted?: boolean }) {
  const body = muted ? "var(--locked)" : "#CE82FF";
  const dark = muted ? "var(--locked-dark)" : "#A568CC";
  const metal = muted ? "var(--locked-dark)" : "#FFC800";
  return (
    <svg viewBox="0 0 48 48" {...box(size)} {...p}>
      <rect x="5" y="21" width="38" height="21" rx="4" fill={body} />
      <rect x="5" y="34" width="38" height="8" rx="3" fill={dark} />
      {open ? (
        <path d="M7 20 10 7h28l3 13H7Z" fill={dark} transform="rotate(-12 8 20)" />
      ) : (
        <path d="M5 21c0-7 5-12 12-12h14c7 0 12 5 12 12H5Z" fill={body} />
      )}
      <rect x="20" y="18" width="8" height="10" rx="2" fill={metal} />
      {open && <circle cx="24" cy="16" r="5" fill="#FFC800" opacity=".9" />}
    </svg>
  );
}

export function TrophyIcon({ size, muted = false, ...p }: P & { muted?: boolean }) {
  const c = muted ? "var(--locked-dark)" : "#FFC800";
  const d = muted ? "var(--locked-dark)" : "#E5A000";
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M7 3h10v6a5 5 0 0 1-10 0V3Z" fill={c} />
      <path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" stroke={d} strokeWidth="2" fill="none" />
      <rect x="10.5" y="13.5" width="3" height="4" fill={d} />
      <rect x="7" y="17.5" width="10" height="3.5" rx="1.2" fill={c} />
    </svg>
  );
}

export function SpeakerIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M3 9.5h4l5-4.5v14l-5-4.5H3v-5Z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} fill="none" {...p}>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CrownIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z" fill="#FFC800" stroke="#E5A000" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function SnowflakeIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} fill="none" {...p}>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#84D8FF" />
      <path d="M12 5v14M6 8.5l12 7M18 8.5l-12 7" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function TargetIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <circle cx="12" cy="12" r="10" fill="#FF4B4B" />
      <circle cx="12" cy="12" r="6.5" fill="#fff" />
      <circle cx="12" cy="12" r="3.2" fill="#FF4B4B" />
    </svg>
  );
}

export function BookIcon({ size, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" {...box(size)} {...p}>
      <path d="M3 5c3-1.5 6-1.5 9 .5v14c-3-2-6-2-9-.5V5Z" fill="#1CB0F6" />
      <path d="M21 5c-3-1.5-6-1.5-9 .5v14c3-2 6-2 9-.5V5Z" fill="#49C0F8" />
    </svg>
  );
}

// ----- navigation icons (multi-colour, Duolingo-style chunky shapes) -----
export function NavHome({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <path d="M4 14 16 4l12 10v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V14Z" fill="#FF9600" />
      <path d="M2.5 15 16 3.5 29.5 15" stroke="#E08600" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="12.5" y="17" width="7" height="11" rx="1.5" fill="#FFC800" />
    </svg>
  );
}
export function NavPractice({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <rect x="3" y="11" width="5" height="10" rx="2" fill="#1CB0F6" />
      <rect x="24" y="11" width="5" height="10" rx="2" fill="#1CB0F6" />
      <rect x="7" y="8" width="5" height="16" rx="2" fill="#1899D6" />
      <rect x="20" y="8" width="5" height="16" rx="2" fill="#1899D6" />
      <rect x="12" y="14" width="8" height="4" rx="1" fill="#AFAFAF" />
    </svg>
  );
}
export function NavLeague({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <path d="M16 3 27 7v8c0 7-5 12-11 14C10 27 5 22 5 15V7l11-4Z" fill="#FFC800" />
      <path d="M16 6.5 24 9.5v5.8c0 5-3.5 8.8-8 10.4-4.5-1.6-8-5.4-8-10.4V9.5l8-3Z" fill="#FFDE59" />
      <path d="m16 10.5 1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.6 3.8-.5 1.7-3.5Z" fill="#E5A000" />
    </svg>
  );
}
export function NavQuests({ size = 32 }: P) {
  return <ChestIcon size={size} />;
}
export function NavShop({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <rect x="5" y="12" width="22" height="16" rx="3" fill="#FF4B4B" />
      <path d="M3 8h26l-2 6H5L3 8Z" fill="#FF86D0" />
      <rect x="12.5" y="18" width="7" height="10" rx="1.5" fill="#fff" />
    </svg>
  );
}
export function NavProfile({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <circle cx="16" cy="11" r="6.5" fill="#CE82FF" />
      <path d="M4.5 28c1-6 5.5-9.5 11.5-9.5S26.5 22 27.5 28H4.5Z" fill="#A568CC" />
    </svg>
  );
}
export function NavMore({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      {[8, 16, 24].map((x) => (
        <circle key={x} cx={x} cy="16" r="3.2" fill="#CE82FF" />
      ))}
    </svg>
  );
}
export function NavSettings({ size = 32 }: P) {
  return (
    <svg viewBox="0 0 32 32" {...box(size)}>
      <path
        d="M14 3h4l.7 3.4 2.4 1 2.9-1.9 2.8 2.8-1.9 2.9 1 2.4L29 14v4l-3.4.7-1 2.4 1.9 2.9-2.8 2.8-2.9-1.9-2.4 1L18 29h-4l-.7-3.4-2.4-1-2.9 1.9-2.8-2.8 1.9-2.9-1-2.4L3 18v-4l3.4-.7 1-2.4-1.9-2.9 2.8-2.8 2.9 1.9 2.4-1L14 3Z"
        fill="#AFAFAF"
      />
      <circle cx="16" cy="16" r="4.5" fill="var(--bg)" />
    </svg>
  );
}

// ----- course flags (simple geometric renditions) -----
export function Flag({ code, size = 32 }: { code: string; size?: number }) {
  const h = Math.round(size * 0.75);
  const common = { width: size, height: h, viewBox: "0 0 32 24", className: "rounded-md overflow-hidden" };
  if (code === "fr") {
    return (
      <svg {...common}>
        <rect width="32" height="24" rx="4" fill="#fff" />
        <path d="M4 0h7v24H4a4 4 0 0 1-4-4V4a4 4 0 0 1 4-4Z" fill="#1E50A0" />
        <path d="M21 0h7a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4h-7V0Z" fill="#E63946" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect width="32" height="24" rx="4" fill="#1E3A8A" />
      <path d="M0 0 32 24M32 0 0 24" stroke="#fff" strokeWidth="5" />
      <path d="M0 0 32 24M32 0 0 24" stroke="#E63946" strokeWidth="1.8" />
      <path d="M16 0v24M0 12h32" stroke="#fff" strokeWidth="7" />
      <path d="M16 0v24M0 12h32" stroke="#E63946" strokeWidth="4" />
    </svg>
  );
}
