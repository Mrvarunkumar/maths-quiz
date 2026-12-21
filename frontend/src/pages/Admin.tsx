import { useState } from "react";
import { Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowUpRight, ChevronRight, KeyRound, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import Brand from "@/components/Brand";
import { Button } from "@/components/ui/Button";
import { useAdminLogin } from "@/hooks/useAdminLogin";
import { fetchQrCodeBlob } from "@/hooks/useAdminData";
import { clearAdminSession, getAdminToken, getAdminUsername } from "@/lib/device";
import { adminLoginSchema, type AdminLoginFormValues } from "@/schemas/admin";
import type { Question } from "@/types/api";
import { NAV, type TabId } from "@/pages/admin/types";
import { OverviewTab } from "@/pages/admin/OverviewTab";
import { QuestionsTab } from "@/pages/admin/QuestionsTab";
import { ParticipantsTab } from "@/pages/admin/ParticipantsTab";
import { LeaderboardTab } from "@/pages/admin/LeaderboardTab";
import { SecurityTab } from "@/pages/admin/SecurityTab";
import { QrModal } from "@/pages/admin/QrModal";

export default function Admin() {
  const [token, setToken] = useState<string | null>(getAdminToken());
  const [username, setUsername] = useState(getAdminUsername());
  const [tab, setTab] = useState<TabId>("overview");
  const [creating, setCreating] = useState(false);
  const [qrPreview, setQrPreview] = useState<{ question: Question; url: string } | null>(null);
  const queryClient = useQueryClient();

  const logout = () => {
    clearAdminSession();
    setToken(null);
    queryClient.removeQueries({ queryKey: ["admin"] });
  };

  const login = useAdminLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginFormValues>({ resolver: zodResolver(adminLoginSchema) });
  const [loginError, setLoginError] = useState("");

  const onLogin = handleSubmit(async (values) => {
    setLoginError("");
    try {
      const data = await login.mutateAsync(values);
      setUsername(data.username);
      setToken(data.token);
    } catch (e) {
      setLoginError(e instanceof Error ? e.message : "Could not sign in.");
    }
  });

  const viewQr = async (question: Question) => {
    try {
      const blob = await fetchQrCodeBlob(token, question.id);
      if (qrPreview?.url) URL.revokeObjectURL(qrPreview.url);
      setQrPreview({ question, url: URL.createObjectURL(blob) });
    } catch {
      // surfaced via the shared alert banner on next data refresh
    }
  };

  const closeQr = () => {
    if (qrPreview) URL.revokeObjectURL(qrPreview.url);
    setQrPreview(null);
  };

  const refreshAll = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

  if (!token) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-bg px-4 text-white">
        <div className="absolute -z-10 h-[420px] w-[420px] rounded-full bg-violet/20 blur-[120px]" />
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <Brand />
          <div className="w-full rounded-2xl border border-white/10 bg-surface p-7">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-violet/15 text-violet-light">
              <KeyRound size={24} />
            </div>
            <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">CONTROL ROOM / RESTRICTED</p>
            <h1 className="mb-4 font-display text-2xl">
              Welcome
              <br />
              <span className="text-violet-light">back, admin.</span>
            </h1>
            <p className="mb-6 text-sm text-white/55">Sign in to manage checkpoints, question timers, participants, and live rankings.</p>
            <form onSubmit={onLogin} noValidate className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[11px] tracking-[1px] text-white/40">ADMIN USERNAME</span>
                <input autoComplete="username" className={inputClass} {...register("username")} />
                {errors.username && <span className="text-xs text-red-400">{errors.username.message}</span>}
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[11px] tracking-[1px] text-white/40">ACCESS PASSWORD</span>
                <input type="password" autoComplete="current-password" className={inputClass} {...register("password")} />
                {errors.password && <span className="text-xs text-red-400">{errors.password.message}</span>}
              </label>
              {loginError && <p className="text-sm text-red-400">{loginError}</p>}
              <Button type="submit" full disabled={login.isPending}>
                {login.isPending ? "Authenticating…" : "Enter control room"} <ArrowUpRight size={17} />
              </Button>
            </form>
            <p className="mt-5 flex items-center gap-2 font-mono text-[11px] text-white/35">
              <ShieldCheck size={14} /> Admin access is protected by a server-side credential.
            </p>
          </div>
          <Link to="/" className="flex items-center gap-1 text-sm text-white/50 hover:text-white">
            <ArrowLeft size={14} /> Return to event site
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen bg-bg text-white">
      <aside className="flex w-64 shrink-0 flex-col border-r border-white/10 p-5">
        <div className="mb-6 flex flex-col gap-3">
          <Brand />
          <span className="w-fit rounded-full bg-violet/15 px-2.5 py-1 font-mono text-[10px] text-violet-light">CONTROL ROOM</span>
        </div>
        <div className="mb-6 rounded-xl border border-white/10 p-4">
          <span className="mb-2 flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" /> EVENT CONTROL
          </span>
          <strong className="block font-display">
            MathQuest
            <br />
            2026
          </strong>
          <small className="font-mono text-[10px] text-white/40">MATHEMATICS DAY</small>
        </div>
        <span className="mb-2 font-mono text-[10px] tracking-[1px] text-white/30">WORKSPACE</span>
        <nav className="flex flex-col gap-1">
          {NAV.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                tab === id ? "bg-violet/15 text-white" : "text-white/55 hover:bg-white/5"
              }`}
            >
              <Icon size={17} />
              <span className="flex-1">{label}</span>
              {tab === id && <ChevronRight size={15} />}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan/15 font-display text-sm text-cyan-light">
              {username.slice(0, 1).toUpperCase()}
            </span>
            <div className="flex-1">
              <strong className="block text-sm">{username}</strong>
              <small className="text-[10px] text-white/40">SUPER ADMIN</small>
            </div>
            <button onClick={logout} title="Log out" className="text-white/40 hover:text-red-400">
              <LogOut size={16} />
            </button>
          </div>
          <Link to="/" className="flex items-center gap-1 text-xs text-white/40 hover:text-white">
            <ArrowUpRight size={14} /> View public website
          </Link>
        </div>
      </aside>

      <section className="flex-1 overflow-y-auto p-7">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <span className="font-mono text-[11px] text-white/40">
              MATHQUEST <b className="text-white/20">/</b> {tab.toUpperCase()}
            </span>
            <h1 className="font-display text-2xl">{NAV.find((x) => x[0] === tab)?.[1] ?? "Overview"}</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" /> SYSTEM OPERATIONAL
            </span>
            <button onClick={refreshAll} title="Refresh data" className="text-white/50 hover:text-white">
              <RefreshCw size={16} />
            </button>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-violet/15 font-display text-sm text-violet-light">
              {username.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>

        {tab === "overview" && (
          <OverviewTab
            token={token}
            onNavigate={setTab}
            onCreateQuestion={() => {
              setTab("questions");
              setCreating(true);
            }}
          />
        )}
        {tab === "questions" && <QuestionsTab token={token} creating={creating} onToggleCreating={setCreating} onViewQr={viewQr} />}
        {tab === "participants" && <ParticipantsTab token={token} />}
        {tab === "leaderboard" && <LeaderboardTab token={token} />}
        {tab === "security" && <SecurityTab token={token} />}

        <div className="mt-8 flex justify-between font-mono text-[10px] tracking-[1px] text-white/25">
          <span>MATHQUEST CONTROL ROOM · 2026</span>
          <span className="flex items-center gap-1.5">
            DATA REFRESHES AUTOMATICALLY <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          </span>
        </div>
      </section>

      {qrPreview && <QrModal question={qrPreview.question} imageUrl={qrPreview.url} onClose={closeQr} />}
    </main>
  );
}

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-cyan";
