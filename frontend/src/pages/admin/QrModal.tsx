import { ArrowDownToLine, ShieldCheck, X } from "lucide-react";
import type { Question } from "@/types/api";

interface QrModalProps {
  question: Question;
  imageUrl: string;
  onClose: () => void;
}

export function QrModal({ question, imageUrl, onClose }: QrModalProps) {
  const qrUrl = question.qr_url || "";
  const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(qrUrl);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-surface p-6 text-center" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute right-4 top-4 text-white/50 hover:text-white">
          <X size={18} />
        </button>
        <p className="mb-2 font-mono text-xs tracking-[1px] text-white/40">PRINTABLE CHECKPOINT</p>
        <h2 className="font-display text-xl">QR / {String(question.id).padStart(2, "0")}</h2>
        <p className="mt-1 text-sm text-white/55">{question.title}</p>
        <div className="my-5 grid place-items-center rounded-xl bg-white p-4">
          <img src={imageUrl} alt={`QR code for question ${question.id}`} className="h-48 w-48" />
        </div>
        {qrUrl && <p className="mb-2 break-all font-mono text-xs text-white/40">{qrUrl}</p>}
        {pointsToLocalhost && (
          <p className="mb-4 rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-xs text-amber">
            This QR uses <strong>localhost</strong>, which only works on this computer. Set <code>FRONTEND_ORIGIN</code> in <code>backend/.env</code> to your LAN IP or public URL, restart the backend, then re-download the QR.
          </p>
        )}
        <a
          href={imageUrl}
          download={`mathquest-qr-${String(question.id).padStart(2, "0")}.png`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet to-violet-light py-3 text-sm font-bold text-white"
        >
          <ArrowDownToLine size={16} /> Download QR poster
        </a>
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/40">
          <ShieldCheck size={14} /> Keep the QR token private until the event. Consider a separate in-person checkpoint code.
        </p>
      </div>
    </div>
  );
}
