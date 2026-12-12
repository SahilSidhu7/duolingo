import clsx from "clsx";
import type { ButtonHTMLAttributes, CSSProperties } from "react";

export type Variant = "primary" | "secondary" | "danger" | "outline" | "ghost" | "super" | "gold" | "locked" | "white";

const VARIANTS: Record<Variant, { cls: string; shadow: string }> = {
  primary: { cls: "bg-green text-white", shadow: "#58A700" },
  secondary: { cls: "bg-blue text-white", shadow: "#1899D6" },
  danger: { cls: "bg-red text-white", shadow: "#EA2B2B" },
  super: { cls: "bg-purple text-white", shadow: "#A568CC" },
  gold: { cls: "bg-gold text-white", shadow: "#E5A000" },
  outline: { cls: "bg-bg text-sel-ink border-2 border-line", shadow: "var(--line)" },
  white: { cls: "bg-white text-green-dark", shadow: "rgba(0,0,0,.15)" },
  locked: { cls: "bg-locked text-faint", shadow: "var(--locked-dark)" },
  ghost: { cls: "bg-transparent text-sel-ink", shadow: "transparent" },
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  full?: boolean;
};

export function Button({ variant = "primary", size = "md", full, className, disabled, style, ...rest }: Props) {
  const v = disabled ? VARIANTS.locked : VARIANTS[variant];
  return (
    <button
      {...rest}
      disabled={disabled}
      style={{ ...style, "--btn-shadow": v.shadow } as CSSProperties}
      className={clsx(
        "btn-3d inline-flex select-none items-center justify-center gap-2 rounded-2xl font-extrabold uppercase tracking-wide",
        variant !== "ghost" && "mb-1",
        size === "sm" && "h-10 px-4 text-sm",
        size === "md" && "h-12 px-6 text-[15px]",
        size === "lg" && "h-[52px] px-8 text-[17px]",
        full && "w-full",
        disabled ? "cursor-default" : "cursor-pointer",
        v.cls,
        className,
      )}
    />
  );
}
