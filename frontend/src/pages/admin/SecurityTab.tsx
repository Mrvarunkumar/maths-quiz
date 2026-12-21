import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Activity, AlertTriangle, BadgeCheck, LockKeyhole, MapPin, Save, ShieldAlert, ShieldCheck, Smartphone, Trash2, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAdminSettings, useResetEventData, useSaveSettings } from "@/hooks/useAdminData";
import { settingsSchema, type SettingsFormValues } from "@/schemas/admin";
import type { EventSettings } from "@/types/api";

export function SecurityTab({ token }: { token: string }) {
  const { data: settings } = useAdminSettings(token);
  const saveSettings = useSaveSettings(token);
  const resetEventData = useResetEventData(token);
  const [notice, setNotice] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetConfirm, setResetConfirm] = useState("");
  const [resetNotice, setResetNotice] = useState("");

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { event_open: false, require_fullscreen: false, lock_on_tab_switch: false, geofence_enabled: false, latitude: "", longitude: "", radius_meters: 150 },
  });

  useEffect(() => {
    if (settings) reset({ ...settings, latitude: settings.latitude ?? "", longitude: settings.longitude ?? "" });
  }, [settings, reset]);

  const geofenceEnabled = watch("geofence_enabled");

  const onSubmit = handleSubmit(async (values) => {
    setNotice("");
    try {
      const payload: EventSettings = {
        ...values,
        latitude: values.latitude === "" ? null : Number(values.latitude),
        longitude: values.longitude === "" ? null : Number(values.longitude),
      };
      await saveSettings.mutateAsync(payload);
      setNotice("Security settings saved successfully.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save settings.");
    }
  });

  const onReset = async () => {
    setResetNotice("");
    try {
      const result = await resetEventData.mutateAsync();
      setResetNotice(
        `Deleted ${result.participants_deleted} participants, ${result.questions_deleted} questions, and ${result.attempts_deleted} attempts. Event settings were kept.`,
      );
      setResetOpen(false);
      setResetConfirm("");
    } catch (e) {
      setResetNotice(e instanceof Error ? e.message : "Could not delete event data.");
    }
  };

  if (!settings) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">FAIR PLAY CONFIGURATION</p>
          <h2 className="font-display text-2xl">
            Rules of the <span className="text-violet-light">hunt.</span>
          </h2>
          <p className="mt-1 text-sm text-white/55">Configure event availability, fullscreen behavior, tab-switch penalties, and campus geofencing.</p>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 font-mono text-[11px] text-white/50">
          <ShieldCheck size={16} /> SERVER ENFORCED
        </span>
      </div>

      <form onSubmit={onSubmit} className="rounded-2xl border border-white/10 bg-surface p-6">
        <SettingRow icon={Activity} title="Event availability" desc="Pause the entire hunt without deleting questions or participant history.">
          <Controller control={control} name="event_open" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} />} />
        </SettingRow>
        <Divider />
        <SettingRow icon={ShieldAlert} title="Fullscreen required" desc="Participant must enter fullscreen before the timer starts. Exiting fullscreen forfeits the attempt.">
          <Controller control={control} name="require_fullscreen" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} />} />
        </SettingRow>
        <Divider />
        <SettingRow icon={Smartphone} title="Lock on tab switch" desc="When the browser page becomes hidden, close the active attempt. This detects tab/app switching, not every screenshot.">
          <Controller control={control} name="lock_on_tab_switch" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} />} />
        </SettingRow>
        <Divider />
        <SettingRow icon={MapPin} title="Campus geofence" desc="Require a participant to be near the configured campus coordinates before a question is delivered.">
          <Controller control={control} name="geofence_enabled" render={({ field }) => <Toggle checked={field.value} onChange={field.onChange} />} />
        </SettingRow>

        {geofenceEnabled && (
          <div className="mt-4 grid gap-4 rounded-xl bg-white/[0.02] p-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">CAMPUS LATITUDE</span>
              <input type="number" step="any" placeholder="e.g. 17.3297" className={inputClass} {...register("latitude")} />
              {errors.latitude && <span className="text-xs text-red-400">{errors.latitude.message}</span>}
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">CAMPUS LONGITUDE</span>
              <input type="number" step="any" placeholder="e.g. 76.8343" className={inputClass} {...register("longitude")} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">ALLOWED RADIUS · METRES</span>
              <input type="number" min={50} max={5000} className={inputClass} {...register("radius_meters")} />
            </label>
          </div>
        )}

        <p className="mt-4 flex items-center gap-2 rounded-lg border border-amber/20 bg-amber/5 px-3 py-2.5 text-xs text-amber">
          <AlertTriangle size={15} /> GPS can be inaccurate or spoofed. Geofencing discourages off-campus QR-photo sharing but cannot prove that a QR
          was scanned from its physical poster.
        </p>

        {notice && <p className={`mt-3 text-sm ${notice.includes("success") ? "text-emerald-300" : "text-red-400"}`}>{notice}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <span className="flex items-center gap-2 text-xs text-white/40">
            <LockKeyhole size={14} /> Changes apply to new question starts.
          </span>
          <Button type="submit" disabled={saveSettings.isPending}>
            <Save size={16} /> {saveSettings.isPending ? "Saving…" : "Save security rules"}
          </Button>
        </div>
      </form>

      <Card className="flex items-start gap-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-500/15 text-emerald-300">
          <BadgeCheck size={19} />
        </div>
        <div className="flex-1">
          <h3 className="font-display text-base">One-attempt integrity</h3>
          <p className="mt-1 text-sm text-white/55">
            Enforced by a unique database constraint on (participant_id, question_id). Closing, refreshing, timing out, or leaving a challenge never
            frees the attempt.
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[10px] text-emerald-300">ALWAYS ON</span>
      </Card>

      <Card className="flex flex-wrap items-center gap-4 border-red-500/30 bg-red-500/[0.04]">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-500/15 text-red-400">
          <Trash2 size={19} />
        </div>
        <div className="min-w-[240px] flex-1">
          <h3 className="font-display text-base text-red-300">Reset event data</h3>
          <p className="mt-1 text-sm text-white/55">
            Permanently delete every participant, question, and attempt. QR codes for deleted questions will stop working. Event rules are kept.
          </p>
          {resetNotice && <p className="mt-2 text-xs text-red-300">{resetNotice}</p>}
        </div>
        <Button variant="danger" onClick={() => setResetOpen(true)} disabled={resetEventData.isPending}>
          <Trash2 size={16} /> {resetEventData.isPending ? "Deleting…" : "Delete all participants & questions"}
        </Button>
      </Card>

      {resetOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4" onClick={() => setResetOpen(false)}>
          <div
            className="w-full max-w-md rounded-2xl border border-red-500/30 bg-surface p-6 text-white"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-red-500/15 text-red-400">
                  <AlertTriangle size={20} />
                </span>
                <div>
                  <h2 className="font-display text-lg text-red-300">Delete everything?</h2>
                  <p className="text-xs text-white/50">This cannot be undone.</p>
                </div>
              </div>
              <button onClick={() => setResetOpen(false)} className="text-white/40 hover:text-white" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <p className="mb-4 text-sm text-white/60">
              All participants, questions, attempts, and leaderboard history will be removed from the database. Printed QR codes will no longer work.
            </p>
            <label className="mb-4 flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">TYPE DELETE TO CONFIRM</span>
              <input
                value={resetConfirm}
                onChange={(event) => setResetConfirm(event.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                className={inputClass}
              />
            </label>
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="ghost" onClick={() => setResetOpen(false)} disabled={resetEventData.isPending}>
                Cancel
              </Button>
              <Button variant="danger" onClick={onReset} disabled={resetConfirm !== "DELETE" || resetEventData.isPending}>
                <Trash2 size={16} /> Yes, delete all data
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingRow({ icon: Icon, title, desc, children }: { icon: typeof Activity; title: string; desc: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-4">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/5">
        <Icon size={18} />
      </div>
      <div className="flex-1">
        <h3 className="font-display text-base">{title}</h3>
        <p className="mt-0.5 text-sm text-white/55">{desc}</p>
      </div>
      {children}
    </div>
  );
}

function Divider() {
  return <div className="h-px bg-white/10" />;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-violet" : "bg-white/15"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-cyan";
