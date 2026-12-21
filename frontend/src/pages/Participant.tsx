import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, ArrowLeft, Atom, Check, Clock3, LockKeyhole, MapPin, ShieldAlert, ShieldCheck, X } from "lucide-react";
import Brand from "@/components/Brand";
import MathScene from "@/components/three/MathScene";
import { Button } from "@/components/ui/Button";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import { useRegisterParticipant } from "@/hooks/useRegisterParticipant";
import { useStartAttempt, useSubmitAttempt, reportViolation } from "@/hooks/useAttempt";
import { getParticipant, getParticipantToken } from "@/lib/device";
import { registerSchema, type RegisterFormValues } from "@/schemas/participant";
import type { AttemptQuestion, OptionLetter, SubmitAttemptResponse, ViolationReason } from "@/types/api";

type Phase = "register" | "ready" | "question" | "result" | "locked";

export default function Participant() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const { data: config } = usePublicConfig();
  const registerMutation = useRegisterParticipant();
  const token = getParticipantToken();
  const startAttempt = useStartAttempt(token);
  const submitAttempt = useSubmitAttempt(token);

  const [phase, setPhase] = useState<Phase>(getParticipantToken() ? "ready" : "register");
  const [person, setPerson] = useState(getParticipant());
  const [question, setQuestion] = useState<AttemptQuestion | null>(null);
  const [selected, setSelected] = useState<OptionLetter | "">("");
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<SubmitAttemptResponse | null>(null);
  const [error, setError] = useState("");
  const [geoNote, setGeoNote] = useState("");
  const [watermarkTime, setWatermarkTime] = useState(new Date().toLocaleTimeString());

  const attemptIdRef = useRef<number | null>(null);
  const secretRef = useRef<string | null>(null);
  const deadlineRef = useRef<string | null>(null);
  const closedRef = useRef(false);
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema) });

  const closeAttempt = useCallback(
    (reason: ViolationReason = "visibility_change") => {
      if (!attemptIdRef.current || !secretRef.current || closedRef.current || submittingRef.current) return;
      closedRef.current = true;
      const id = attemptIdRef.current;
      const secret = secretRef.current;
      setQuestion(null);
      setPhase("locked");
      setError(
        reason === "timer_expired"
          ? "Time is up. This question has been consumed."
          : "You left the active challenge. Your one attempt has been permanently closed.",
      );
      reportViolation(token, id, { attempt_secret: secret, reason });
      secretRef.current = null;
    },
    [token],
  );

  // Tab switch / fullscreen exit / page unload enforcement
  useEffect(() => {
    if (phase !== "question") return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && config?.lock_on_tab_switch) closeAttempt("tab_switch");
    };
    const onFullscreen = () => {
      if (config?.require_fullscreen && !document.fullscreenElement) closeAttempt("fullscreen_exit");
    };
    const onPageHide = () => {
      if (!submittingRef.current) closeAttempt("page_exit");
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [phase, config, closeAttempt]);

  // Watermark refresh
  useEffect(() => {
    if (phase !== "question") return;
    const stamp = window.setInterval(() => setWatermarkTime(new Date().toLocaleTimeString()), 5000);
    return () => window.clearInterval(stamp);
  }, [phase]);

  // Countdown
  useEffect(() => {
    if (phase !== "question" || !deadlineRef.current) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((new Date(deadlineRef.current as string).getTime() - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining <= 0) closeAttempt("timer_expired");
    };
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [phase, closeAttempt]);

  const onRegister = handleSubmit(async (values) => {
    setError("");
    try {
      const data = await registerMutation.mutateAsync(values);
      setPerson(data.participant);
      setPhase("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not register.");
    }
  });

  const getPosition = (): Promise<{ latitude?: number; longitude?: number }> =>
    new Promise((resolve, reject) => {
      if (!config?.geofence_enabled) return resolve({});
      setGeoNote("Checking campus location…");
      if (!navigator.geolocation) return reject(new Error("Location verification is not supported on this device."));
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGeoNote("Campus location received.");
          resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        },
        () => reject(new Error("Campus location permission is required to start this question.")),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
      );
    });

  const start = async () => {
    setError("");
    try {
      if (config?.require_fullscreen) {
        if (!document.documentElement.requestFullscreen) {
          throw new Error("Fullscreen is not supported in this browser. Open the challenge in Chrome or another supported browser.");
        }
        await document.documentElement.requestFullscreen();
      }
      const location = await getPosition();
      const data = await startAttempt.mutateAsync({ qr_token: qrToken ?? "", ...location });
      attemptIdRef.current = data.attempt_id;
      secretRef.current = data.attempt_secret;
      const serverOffset = new Date(data.server_now).getTime() - Date.now();
      deadlineRef.current = new Date(new Date(data.deadline_at).getTime() - serverOffset).toISOString();
      closedRef.current = false;
      submittingRef.current = false;
      setQuestion(data.question);
      setSeconds(data.timer_seconds);
      setSelected("");
      setResult(null);
      setPhase("question");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not start this question.";
      if (msg.includes("ATTEMPT_USED") || msg.includes("already been consumed") || msg.includes("already closed")) setPhase("locked");
      setError(msg);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  };

  const submit = async () => {
    if (!selected || !attemptIdRef.current || !secretRef.current) return;
    submittingRef.current = true;
    setError("");
    try {
      const data = await submitAttempt.mutateAsync({
        attemptId: attemptIdRef.current,
        payload: { attempt_secret: secretRef.current, selected_option: selected },
      });
      closedRef.current = true;
      secretRef.current = null;
      setQuestion(null);
      setResult(data);
      setPhase("result");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (e) {
      closedRef.current = true;
      secretRef.current = null;
      setQuestion(null);
      setError(e instanceof Error ? e.message : "Could not submit your answer.");
      setPhase("locked");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } finally {
      submittingRef.current = false;
    }
  };

  const busy = registerMutation.isPending || startAttempt.isPending || submitAttempt.isPending;
  const title = config?.event_name || "MathQuest 2026";

  return (
    <main className="relative min-h-screen bg-bg text-white">
      <MathScene compact />
      <div className="relative z-10 mx-auto flex w-[92%] max-w-xl items-center justify-between py-6">
        <Brand />
        <span className="flex items-center gap-1.5 rounded-full border border-cyan/30 px-3 py-1.5 font-mono text-[11px] text-cyan-light">
          <ShieldCheck size={13} /> SECURE CHALLENGE
        </span>
      </div>

      <div className="relative z-10 mx-auto w-[92%] max-w-xl pb-16">
        <p className="mb-6 flex items-center gap-2 font-mono text-xs tracking-[1px] text-white/50">
          <span className="h-[7px] w-[7px] rounded-full bg-cyan" /> CAMPUS CHECKPOINT <span className="text-white/30">/ QR ACCESS</span>
        </p>

        <AnimatePresence mode="wait">
          {phase === "register" && (
            <motion.section key="register" {...fade} className="rounded-2xl border border-white/10 bg-surface p-7">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-violet/15 text-violet-light">
                <Atom size={24} />
              </div>
              <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">WELCOME, EXPLORER</p>
              <h1 className="mb-4 font-display text-3xl">
                Before the
                <br />
                <span className="text-violet-light">first move.</span>
              </h1>
              <p className="mb-6 text-sm text-white/55">
                Enter your details to create your unique MathQuest identity. Keep using this same browser and device throughout the hunt.
              </p>
              <form onSubmit={onRegister} className="flex flex-col gap-4">
                <Field label="FULL NAME" error={errors.name?.message}>
                  <input autoComplete="name" placeholder="Your name" className={inputClass} {...register("name")} />
                </Field>
                <Field label="USN" error={errors.usn?.message}>
                  <input autoComplete="off" placeholder="e.g. 1XX23CS045" className={`${inputClass} uppercase`} {...register("usn")} />
                </Field>
                <Field label="MOBILE NUMBER" error={errors.phone?.message}>
                  <input autoComplete="tel" inputMode="tel" placeholder="10-digit mobile number" className={inputClass} {...register("phone")} />
                </Field>
                {error && <ErrorBanner message={error} />}
                <Button type="submit" full disabled={busy}>
                  {busy ? "Creating identity…" : "Create participant ID"} <span>→</span>
                </Button>
              </form>
              <p className="mt-5 flex items-center gap-2 font-mono text-[11px] text-white/35">
                <LockKeyhole size={13} /> Your phone number and USN are used to keep one participant identity.
              </p>
            </motion.section>
          )}

          {phase === "ready" && (
            <motion.section key="ready" {...fade} className="rounded-2xl border border-white/10 bg-surface p-7">
              <div className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-violet to-cyan text-bg">
                <Atom size={28} />
              </div>
              <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">IDENTITY VERIFIED</p>
              <h1 className="mb-5 font-display text-3xl">
                Ready to
                <br />
                <span className="text-violet-light">think fast?</span>
              </h1>
              <div className="mb-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div>
                  <small className="block font-mono text-[10px] tracking-[1px] text-white/40">PARTICIPANT ID</small>
                  <strong>{person?.participant_code || "MATHQUEST PLAYER"}</strong>
                </div>
                <span className="rounded-full bg-cyan/15 px-2.5 py-1 font-mono text-[10px] text-cyan-light">VERIFIED</span>
              </div>
              <p className="mb-5 text-sm text-white/55">
                {title} challenge is ready. The moment you start, your timer begins and this QR question is permanently consumed for your participant
                ID.
              </p>
              {config?.require_fullscreen && (
                <Notice icon={ShieldAlert}>Fullscreen is required. Leaving fullscreen will forfeit this attempt.</Notice>
              )}
              {config?.geofence_enabled && <Notice icon={MapPin}>Campus location verification is enabled.</Notice>}
              {geoNote && <p className="mb-3 text-xs text-white/40">{geoNote}</p>}
              {error && <ErrorBanner message={error} />}
              <Button full onClick={start} disabled={busy}>
                {busy ? "Verifying checkpoint…" : "Start one-time challenge"} <span>↗</span>
              </Button>
              <p className="mt-5 text-center font-mono text-[11px] tracking-[1px] text-white/35">ONE QUESTION · ONE ATTEMPT · NO RESET</p>
            </motion.section>
          )}

          {phase === "question" && question && (
            <motion.section key="question" {...fade} className="rounded-2xl border border-white/10 bg-surface p-7">
              <div className="mb-5 flex items-center justify-between">
                <span className="flex items-center gap-2 font-mono text-[11px] text-amber">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber" /> LIVE CHALLENGE
                </span>
                <span className="font-mono text-[11px] text-white/40">CHECKPOINT / {String(attemptIdRef.current).padStart(3, "0")}</span>
              </div>
              <div
                className={`mb-5 flex items-center gap-2 rounded-xl border p-3 font-mono ${
                  seconds <= 10 ? "border-red-500/40 text-red-400" : "border-white/10 text-white/70"
                }`}
              >
                <Clock3 size={18} />
                <strong className="text-lg">
                  {String(Math.floor(seconds / 60)).padStart(2, "0")}:{String(seconds % 60).padStart(2, "0")}
                </strong>
                <small className="text-[10px] tracking-[1px] text-white/40">REMAINING</small>
              </div>
              <p className="mb-2 font-mono text-[11px] tracking-[1px] text-cyan-light">{question.title}</p>
              <h2 className="mb-5 font-display text-xl">{question.prompt}</h2>
              <div className="mb-5 flex flex-col gap-2.5">
                {(Object.entries(question.options) as [OptionLetter, string][]).map(([letter, text]) => (
                  <button
                    key={letter}
                    type="button"
                    disabled={busy}
                    onClick={() => setSelected(letter)}
                    className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                      selected === letter ? "border-violet bg-violet/10" : "border-white/10 hover:border-white/25"
                    }`}
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/5 font-mono text-xs">{letter}</span>
                    <span className="flex-1 text-sm">{text}</span>
                    {selected === letter && <Check size={17} className="text-cyan" />}
                  </button>
                ))}
              </div>
              {error && <ErrorBanner message={error} />}
              <Button full disabled={!selected || busy} onClick={submit}>
                {busy ? "Submitting answer…" : "Lock in my answer"} <span>→</span>
              </Button>
              <p className="mt-4 flex items-center gap-2 font-mono text-[11px] text-amber/80">
                <ShieldAlert size={14} /> Switching tabs, leaving fullscreen, or closing this page permanently forfeits the attempt.
              </p>
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl opacity-[0.04]">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="mb-6 block whitespace-nowrap font-mono text-xs">
                    {person?.participant_code || "MATHQUEST"} · {String(attemptIdRef.current).padStart(4, "0")} · {watermarkTime}
                  </span>
                ))}
              </div>
            </motion.section>
          )}

          {phase === "result" && (
            <motion.section key="result" {...fade} className="rounded-2xl border border-white/10 bg-surface p-7 text-center">
              <div
                className={`mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full ${
                  result?.is_correct ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-400"
                }`}
              >
                {result?.is_correct ? <Check size={30} /> : <X size={30} />}
              </div>
              <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">ATTEMPT CLOSED</p>
              <h1 className="mb-3 font-display text-3xl">{result?.is_correct ? "Brilliant." : "Not this time."}</h1>
              <p className="mb-5 text-sm text-white/55">{result?.message}</p>
              <div className="mb-5 inline-flex flex-col items-center rounded-xl border border-white/10 px-6 py-4">
                <small className="font-mono text-[10px] tracking-[1px] text-white/40">POINTS EARNED</small>
                <strong className="font-display text-3xl text-cyan-light">+{result?.points_awarded ?? 0}</strong>
              </div>
              <p className="mb-6 text-sm text-white/55">You have used your one attempt for this question. Continue exploring the campus for another checkpoint.</p>
              <Link to="/">
                <Button variant="ghost" full>
                  Return to MathQuest <ArrowLeft size={16} />
                </Button>
              </Link>
            </motion.section>
          )}

          {phase === "locked" && (
            <motion.section key="locked" {...fade} className="rounded-2xl border border-white/10 bg-surface p-7 text-center">
              <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-red-500/15 text-red-400">
                <LockKeyhole size={28} />
              </div>
              <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">CHECKPOINT CLOSED</p>
              <h1 className="mb-3 font-display text-3xl">
                No second
                <br />
                <span className="text-red-400">chances.</span>
              </h1>
              <p className="mb-5 text-sm text-white/55">{error || "This question has already been attempted or its session has ended."}</p>
              <p className="mb-6 flex items-center justify-center gap-2 font-mono text-xs text-red-400">
                <ShieldAlert size={17} /> ATTEMPT PERMANENTLY CONSUMED
              </p>
              <Link to="/">
                <Button variant="ghost" full>
                  Back to event home <ArrowLeft size={16} />
                </Button>
              </Link>
            </motion.section>
          )}
        </AnimatePresence>

        <div className="mt-8 flex justify-between font-mono text-[10px] tracking-[1px] text-white/30">
          <span>MATHEMATICS DAY · 2026</span>
          <span>PLAY FAIR. THINK DEEP.</span>
        </div>
      </div>
    </main>
  );
}

const fade = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.25 },
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-cyan";

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-[11px] tracking-[1px] text-white/40">{label}</span>
      {children}
      {error && <span className="text-xs text-red-400">{error}</span>}
    </label>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-300">
      <AlertTriangle size={15} /> {message}
    </div>
  );
}

function Notice({ icon: Icon, children }: { icon: typeof ShieldAlert; children: React.ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-2 rounded-lg border border-amber/20 bg-amber/5 px-3 py-2.5 text-xs text-amber">
      <Icon size={16} /> {children}
    </p>
  );
}
