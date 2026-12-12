const COLORS: Record<string, string> = {
  green: "#58CC02",
  blue: "#1CB0F6",
  purple: "#CE82FF",
  orange: "#FF9600",
  red: "#FF4B4B",
  pink: "#FF86D0",
  teal: "#2BDCC5",
  gold: "#FFC800",
};

export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-black text-white"
      style={{ width: size, height: size, background: COLORS[color] ?? COLORS.green, fontSize: size * 0.42 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}
