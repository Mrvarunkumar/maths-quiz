import type { LucideIcon } from "lucide-react";
import { FileQuestion, LayoutDashboard, ShieldCheck, Trophy, Users } from "lucide-react";

export type TabId = "overview" | "questions" | "participants" | "leaderboard" | "security";

export const NAV: Array<[TabId, string, LucideIcon]> = [
  ["overview", "Overview", LayoutDashboard],
  ["questions", "Question studio", FileQuestion],
  ["participants", "Participants", Users],
  ["leaderboard", "Leaderboard", Trophy],
  ["security", "Security & rules", ShieldCheck],
];
