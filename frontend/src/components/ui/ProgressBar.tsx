import clsx from "clsx";

/** Rounded bar with the glossy highlight stripe used in lessons and goal cards. */
export function ProgressBar({
  value,
  max = 1,
  color = "bg-green",
  height = 16,
  className,
  glow = false,
}: {
  value: number;
  max?: number;
  color?: string;
  height?: number;
  className?: string;
  glow?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={clsx("relative w-full overflow-hidden rounded-full bg-line", className)} style={{ height }}>
      <div
        className={clsx("relative h-full rounded-full transition-[width] duration-500 ease-out", color, glow && "shadow-[0_0_12px_#FFC800]")}
        style={{ width: `${pct}%`, minWidth: pct > 0 ? height : 0 }}
      >
        <div className="absolute left-2 right-2 top-[22%] h-[26%] rounded-full bg-white/30" />
      </div>
    </div>
  );
}
