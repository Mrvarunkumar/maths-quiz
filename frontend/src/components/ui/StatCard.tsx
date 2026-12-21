import type { LucideIcon } from "lucide-react";
import { Card } from "./Card";

interface StatCardProps {
  label: string;
  value: number | string | undefined;
  note: string;
  icon: LucideIcon;
  accent?: "violet" | "cyan" | "amber" | "emerald";
}

const ACCENT_CLASSES: Record<NonNullable<StatCardProps["accent"]>, string> = {
  violet: "bg-violet/15 text-violet-light",
  cyan: "bg-cyan/15 text-cyan-light",
  amber: "bg-amber/15 text-amber",
  emerald: "bg-emerald-500/15 text-emerald-300",
};

export function StatCard({ label, value, note, icon: Icon, accent = "violet" }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-3">
      <div className={`grid h-9 w-9 place-items-center rounded-lg ${ACCENT_CLASSES[accent]}`}>
        <Icon size={18} />
      </div>
      <span className="font-mono text-[11px] tracking-[1.2px] text-white/50">{label}</span>
      <strong className="font-display text-2xl">{value ?? "—"}</strong>
      <small className="text-xs text-white/40">{note}</small>
    </Card>
  );
}
