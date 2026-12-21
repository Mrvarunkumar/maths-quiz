import { useMemo, useState } from "react";
import { Download, Search, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAdminParticipants, fetchResultsCsvBlob } from "@/hooks/useAdminData";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ParticipantsTab({ token }: { token: string }) {
  const { data: participants = [] } = useAdminParticipants(token);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () => participants.filter((p) => `${p.name} ${p.usn} ${p.participant_code} ${p.phone}`.toLowerCase().includes(search.toLowerCase())),
    [participants, search],
  );

  const exportCsv = async () => downloadBlob(await fetchResultsCsvBlob(token), "mathquest-results.csv");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">PLAYER DIRECTORY</p>
          <h2 className="font-display text-2xl">
            Campus <span className="text-violet-light">explorers.</span>
          </h2>
          <p className="mt-1 text-sm text-white/55">Every participant ID represents one registered player identity.</p>
        </div>
        <Button variant="ghost" onClick={exportCsv}>
          <Download size={16} /> Export CSV
        </Button>
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm">
            <Users size={17} /> <strong>{participants.length} registered participants</strong>
          </span>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
            <Search size={15} className="text-white/40" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, USN, ID or phone"
              className="bg-transparent text-sm outline-none placeholder:text-white/30"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-white/40">
                <th className="pb-2 font-normal">PARTICIPANT</th>
                <th className="pb-2 font-normal">USN</th>
                <th className="pb-2 font-normal">PHONE</th>
                <th className="pb-2 font-normal">QUESTIONS USED</th>
                <th className="pb-2 font-normal">TOTAL SCORE</th>
                <th className="pb-2 font-normal">REGISTERED</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-b border-white/5">
                  <td className="py-3">
                    <strong className="block">{p.name}</strong>
                    <small className="text-xs text-white/40">{p.participant_code}</small>
                  </td>
                  <td className="py-3">{p.usn}</td>
                  <td className="py-3">{p.phone}</td>
                  <td className="py-3">{p.attempts}</td>
                  <td className="py-3">
                    <strong>{p.score} pts</strong>
                  </td>
                  <td className="py-3 text-white/50">{p.registered_at ? new Date(p.registered_at).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-white/40">
                    No matching participants.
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
