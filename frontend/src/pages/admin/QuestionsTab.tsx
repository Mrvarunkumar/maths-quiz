import { forwardRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowUpRight, Clock3, Plus, QrCode, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAdminQuestions, useCreateQuestion, useToggleQuestion } from "@/hooks/useAdminData";
import { questionSchema, type QuestionFormValues } from "@/schemas/admin";
import type { Question } from "@/types/api";
import { EmptyState } from "./OverviewTab";

const DEFAULT_VALUES: QuestionFormValues = {
  title: "Mathematics challenge",
  prompt: "",
  option_a: "",
  option_b: "",
  option_c: "",
  option_d: "",
  correct_option: "A",
  timer_seconds: 45,
  points: 10,
};

interface QuestionsTabProps {
  token: string;
  creating: boolean;
  onToggleCreating: (open: boolean) => void;
  onViewQr: (question: Question) => void;
}

export function QuestionsTab({ token, creating, onToggleCreating, onViewQr }: QuestionsTabProps) {
  const { data: questions = [] } = useAdminQuestions(token);
  const createQuestion = useCreateQuestion(token);
  const toggleQuestion = useToggleQuestion(token);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<QuestionFormValues>({ resolver: zodResolver(questionSchema), defaultValues: DEFAULT_VALUES });

  const onSubmit = handleSubmit(async (values) => {
    setFormError("");
    try {
      await createQuestion.mutateAsync(values);
      reset(DEFAULT_VALUES);
      onToggleCreating(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not save this question.");
    }
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">CHECKPOINT MANAGEMENT</p>
          <h2 className="font-display text-2xl">
            Question <span className="text-violet-light">studio.</span>
          </h2>
          <p className="mt-1 text-sm text-white/55">Create a challenge, set its timer, and print its unique QR marker.</p>
        </div>
        <Button onClick={() => onToggleCreating(!creating)}>
          <Plus size={17} /> {creating ? "Close editor" : "New question"}
        </Button>
      </div>

      {creating && (
        <form onSubmit={onSubmit} noValidate className="rounded-2xl border border-white/10 bg-surface p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">NEW CHECKPOINT</span>
              <h3 className="font-display text-lg">Build a question</h3>
            </div>
            <span className="rounded-full bg-violet/15 px-3 py-1 font-mono text-[10px] text-violet-light">QR WILL BE GENERATED</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField className="sm:col-span-2" label="QUESTION LABEL" error={errors.title?.message} {...register("title")} />
            <TextAreaField className="sm:col-span-2" label="QUESTION PROMPT" rows={3} placeholder="Enter the mathematical challenge…" error={errors.prompt?.message} {...register("prompt")} />
            <TextField label="OPTION A" error={errors.option_a?.message} {...register("option_a")} />
            <TextField label="OPTION B" error={errors.option_b?.message} {...register("option_b")} />
            <TextField label="OPTION C" error={errors.option_c?.message} {...register("option_c")} />
            <TextField label="OPTION D" error={errors.option_d?.message} {...register("option_d")} />
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[1px] text-white/40">CORRECT OPTION</span>
              <select className={selectClass} {...register("correct_option")}>
                {(["A", "B", "C", "D"] as const).map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <TextField label="TIMER · SECONDS" type="number" error={errors.timer_seconds?.message} {...register("timer_seconds")} />
            <TextField label="POINTS" type="number" error={errors.points?.message} {...register("points")} />
          </div>
          {formError && <p className="mt-4 text-sm text-red-400">{formError}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
            <span className="flex items-center gap-2 text-xs text-white/40">
              <ShieldCheck size={14} /> Correct answer stays on the server.
            </span>
            <Button type="submit" disabled={createQuestion.isPending}>
              {createQuestion.isPending ? "Saving…" : "Save & generate QR"} <ArrowUpRight size={15} />
            </Button>
          </div>
        </form>
      )}

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="font-mono text-[11px] tracking-[1px] text-white/40">ALL CHECKPOINTS</span>
            <h3 className="font-display text-lg">{questions.length} questions configured</h3>
          </div>
          <span className="font-mono text-[11px] text-white/40">UNIQUE QR PER QUESTION</span>
        </div>
        {questions.length === 0 ? (
          <EmptyState icon={QrCode} title="No questions yet" note="Create the first challenge to generate a QR marker." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-white/40">
                  <th className="pb-2 font-normal">CHECKPOINT</th>
                  <th className="pb-2 font-normal">TIMER</th>
                  <th className="pb-2 font-normal">POINTS</th>
                  <th className="pb-2 font-normal">STATUS</th>
                  <th className="pb-2 font-normal">QR POSTER</th>
                  <th className="pb-2 font-normal">CONTROL</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id} className="border-b border-white/5">
                    <td className="max-w-xs py-3">
                      <strong className="block">
                        QR / {String(q.id).padStart(2, "0")} · {q.title}
                      </strong>
                      <small className="block truncate text-xs text-white/40">{q.prompt}</small>
                    </td>
                    <td className="py-3">
                      <Clock3 size={13} className="mr-1 inline" />
                      {q.timer_seconds}s
                    </td>
                    <td className="py-3">{q.points} pts</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${q.active ? "bg-emerald-500/15 text-emerald-300" : "bg-white/5 text-white/40"}`}>
                        {q.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3">
                      <button onClick={() => onViewQr(q)} className="flex items-center gap-1.5 text-xs text-cyan-light hover:underline">
                        <QrCode size={14} /> View / print
                      </button>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => toggleQuestion.mutate(q)}
                        className={`text-xs hover:underline ${q.active ? "text-red-400" : "text-emerald-300"}`}
                      >
                        {q.active ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-cyan";
const selectClass = inputClass;

interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  className?: string;
}

/**
 * React Hook Form passes a ref through {...register(...)}. A plain function
 * component cannot receive refs, so forwardRef is required here—otherwise
 * RHF never sees the input and reports "Required" even when it is filled.
 */
const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, error, className = "", ...rest }, ref) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-mono text-[11px] tracking-[1px] text-white/40">{label}</span>
      <input ref={ref} className={inputClass} {...rest} />
      {error && <span className="text-xs text-red-400">{error}</span>}
    </label>
  );
});

interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  className?: string;
}

const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(function TextAreaField({ label, error, className = "", ...rest }, ref) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="font-mono text-[11px] tracking-[1px] text-white/40">{label}</span>
      <textarea ref={ref} className={inputClass} {...rest} />
      {error && <span className="text-xs text-red-400">{error}</span>}
    </label>
  );
});
