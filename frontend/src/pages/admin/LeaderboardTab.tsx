import { Download } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAdminLeaderboard, fetchResultsCsvBlob } from "@/hooks/useAdminData";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const PODIUM_ORDER = [1, 0, 2]; // 2nd, 1st, 3rd — classic podium layout
const PODIUM_MARK = ["◈", "✦", "✧"];

export function LeaderboardTab({ token }: { token: string }) {
  const { data: leaderboard = [] } = useAdminLeaderboard(token);
  const exportCsv = async () => downloadBlob(await fetchResultsCsvBlob(token), "mathquest-results.csv");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">LIVE COMPETITION</p>
          <h2 className="font-display text-2xl">
            Hall of <span className="text-violet-light">brains.</span>
          </h2>
          <p className="mt-1 text-sm text-white/55">Ranked by points, then correct answers. Refreshed every six seconds.</p>
        </div>
        <Button variant="ghost" onClick={exportCsv}>
          <Download size={16} /> Export
        </Button>
      </div>

      {leaderboard.length > 0 && (
        <div className="grid grid-cols-3 items-end gap-4">
          {PODIUM_ORDER.map((i, slot) => {
            const entry = leaderboard[i];
            if (!entry) return <div key={slot} />;
            const height = slot === 1 ? "pt-0" : "pt-6";
            return (
              <Card key={entry.participant_code} className={`text-center ${height}`}>
                <div className="mb-2 text-2xl text-amber">{PODIUM_MARK[slot]}</div>
                <div className="mb-1 font-mono text-xs text-white/40">0{i + 1}</div>
                <strong className="block">{entry.name}</strong>
                <small className="text-xs text-white/40">{entry.participant_code}</small>
                <div className="my-3 font-display text-2xl text-cyan-light">
                  {entry.score}
                  <small className="ml-1 text-xs text-white/40">PTS</small>
                </div>
                <div className="font-mono text-[10px] tracking-[0.5px] text-white/40">
                  {entry.correct} CORRECT · {entry.attempted} ATTEMPTS
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="font-mono text-[11px] tracking-[1px] text-white/40">ALL PLAYERS</span>
            <h3 className="font-display text-lg">Complete rankings</h3>
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-white/40">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> LIVE SYNC
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-white/40">
                <th className="pb-2 font-normal">RANK</th>
                <th className="pb-2 font-normal">PARTICIPANT</th>
                <th className="pb-2 font-normal">CORRECT</th>
                <th className="pb-2 font-normal">ATTEMPTS</th>
                <th className="pb-2 font-normal">SCORE</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((p) => (
                <tr key={p.participant_code} className="border-b border-white/5">
                  <td className="py-3">
                    <strong className="text-violet-light">#{p.rank}</strong>
                  </td>
                  <td className="py-3">
                    <strong className="block">{p.name}</strong>
                    <small className="text-xs text-white/40">{p.participant_code}</small>
                  </td>
                  <td className="py-3">{p.correct}</td>
                  <td className="py-3">{p.attempted}</td>
                  <td className="py-3">
                    <strong>{p.score} pts</strong>
                  </td>
                </tr>
              ))}
              {leaderboard.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-white/40">
                    Leaderboard will appear after the first participant scores.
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
