import type { UnitColor } from "@/lib/types";

export const UNIT_THEME: Record<UnitColor, { bg: string; shadow: string; light: string; text: string }> = {
  green: { bg: "#58CC02", shadow: "#58A700", light: "#D7FFB8", text: "text-green" },
  purple: { bg: "#CE82FF", shadow: "#A568CC", light: "#F3DFFF", text: "text-purple" },
  blue: { bg: "#1CB0F6", shadow: "#1899D6", light: "#DDF4FF", text: "text-blue" },
};

/** Horizontal offsets (px) that give the path its winding shape. */
export const PATH_OFFSETS = [0, 45, 70, 45, 0, -45, -70, -45];
