import { Activity, Download, FileQuestion, Gauge, Plus, Settings2, Trophy, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { useAdminAttempts, useAdminLeaderboard, useAdminOverview } from "@/hooks/useAdminData";
import { fetchResultsCsvBlob } from "@/hooks/useAdminData";
import type { TabId } from "./types";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface OverviewTabProps {
  token: string;
  onNavigate: (tab: TabId) => void;
  onCreateQuestion: () => void;
}

export function OverviewTab({ token, onNavigate, onCreateQuestion }: OverviewTabProps) {
  const { data: overview, dataUpdatedAt } = useAdminOverview(token);
  const { data: leaderboard = [] } = useAdminLeaderboard(token);
  const { data: attempts = [] } = useAdminAttempts(token);

  const exportCsv = async () => downloadBlob(await fetchResultsCsvBlob(token), "mathquest-results.csv");

  const activePct = overview?.attempts ? Math.min(100, (overview.active_attempts / overview.attempts) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">LIVE EVENT SNAPSHOT</p>
          <h2 className="font-display text-2xl">
            The numbers <span className="text-violet-light">are moving.</span>
          </h2>
          <p className="mt-1 text-sm text-white/55">Monitor the hunt as participants move through campus checkpoints.</p>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 font-mono text-[11px] text-white/50">
          <Activity size={14} /> Updated {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="PARTICIPANTS" value={overview?.participants ?? 0} note="Unique registered identities" icon={Users} accent="violet" />
        <StatCard label="QUESTIONS" value={overview?.questions ?? 0} note="QR checkpoints created" icon={FileQuestion} accent="cyan" />
        <StatCard label="ATTEMPTS USED" value={overview?.attempts ?? 0} note="Includes abandoned sessions" icon={Gauge} accent="amber" />
        <StatCard label="POINTS AWARDED" value={overview?.points_awarded ?? 0} note="Correct responses only" icon={Trophy} accent="emerald" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">LIVE RANKINGS</span>
              <h3 className="font-display text-lg">Top performers</h3>
            </div>
            <button onClick={() => onNavigate("leaderboard")} className="text-xs text-cyan-light hover:underline">
              Full leaderboard →
            </button>
          </div>
          {leaderboard.length === 0 ? (
            <EmptyState icon={Trophy} title="No scores yet" note="Rankings will appear when the first answer is submitted." />
          ) : (
            <div className="flex flex-col gap-2">
              {leaderboard.slice(0, 5).map((p, i) => (
                <div key={p.participant_code} className="flex items-center gap-3 rounded-lg bg-white/[0.02] px-3 py-2.5">
                  <span className="font-mono text-sm text-violet-light">{String(i + 1).padStart(2, "0")}</span>
                  <div className="flex-1">
                    <strong className="block text-sm">{p.name}</strong>
                    <small className="text-xs text-white/40">
                      {p.participant_code} · {p.correct} correct
                    </small>
                  </div>
                  <strong className="font-display text-sm text-cyan-light">
                    {p.score} <small className="text-white/40">PTS</small>
                  </strong>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">EVENT CONTROL</span>
              <h3 className="font-display text-lg">Hunt pulse</h3>
            </div>
            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" /> LIVE
            </span>
          </div>
          <div>
            <strong className="font-display text-3xl">{overview?.active_attempts ?? 0}</strong>
            <small className="ml-2 text-xs text-white/40">active sessions</small>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
            <span className="block h-full rounded-full bg-gradient-to-r from-violet to-cyan" style={{ width: `${activePct}%` }} />
          </div>
          <div className="flex justify-between text-xs text-white/40">
            <span>{overview?.attempts ?? 0} total attempts</span>
            <span>{overview?.correct_answers ?? 0} correct</span>
          </div>
          <div className="mt-2 flex flex-col gap-2 border-t border-white/10 pt-4">
            <QuickAction icon={Plus} label="Create question" onClick={onCreateQuestion} />
            <QuickAction icon={Settings2} label="Event settings" onClick={() => onNavigate("security")} />
            <QuickAction icon={Download} label="Export results" onClick={exportCsv} />
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="font-mono text-[11px] tracking-[1px] text-white/40">RECENT ACTIVITY</span>
            <h3 className="font-display text-lg">Latest attempts</h3>
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-white/40">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> AUTO-REFRESH 6S
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-white/40">
                <th className="pb-2 font-normal">PARTICIPANT</th>
                <th className="pb-2 font-normal">CHECKPOINT</th>
                <th className="pb-2 font-normal">STATUS</th>
                <th className="pb-2 font-normal">POINTS</th>
                <th className="pb-2 font-normal">TIME</th>
              </tr>
            </thead>
            <tbody>
              {attempts.slice(0, 6).map((a) => (
                <tr key={a.id} className="border-b border-white/5">
                  <td className="py-2.5">
                    <strong className="block">{a.participant_name}</strong>
                    <small className="text-xs text-white/40">{a.participant_code}</small>
                  </td>
                  <td className="py-2.5">QR / {String(a.question_id).padStart(2, "0")}</td>
                  <td className="py-2.5">
                    <StatusTag status={a.status} />
                  </td>
                  <td className="py-2.5">{a.points_awarded}</td>
                  <td className="py-2.5 text-white/50">{new Date(a.started_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</td>
                </tr>
              ))}
              {attempts.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-white/40">
                    No attempts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function QuickAction({ icon: Icon, label, onClick }: { icon: typeof Plus; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-white/70 hover:bg-white/5 hover:text-white">
      <Icon size={16} /> {label}
    </button>
  );
}

export function EmptyState({ icon: Icon, title, note }: { icon: typeof Trophy; title: string; note: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/10 py-10 text-center">
      <Icon size={26} className="text-white/30" />
      <strong className="text-sm">{title}</strong>
      <span className="max-w-xs text-xs text-white/40">{note}</span>
    </div>
  );
}

export function StatusTag({ status }: { status: string }) {
  const tone =
    status === "correct" ? "bg-emerald-500/15 text-emerald-300" : status === "incorrect" ? "bg-red-500/15 text-red-300" : "bg-amber/15 text-amber";
  return <span className={`rounded-full px-2.5 py-1 font-mono text-[11px] capitalize ${tone}`}>{status}</span>;
}
