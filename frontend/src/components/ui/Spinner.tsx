import { Mascot } from "./Mascot";

export function PageSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <Mascot mood="think" size={96} className="animate-bob" />
      <p className="text-sm font-extrabold uppercase tracking-wider text-faint">{label}</p>
    </div>
  );
}
