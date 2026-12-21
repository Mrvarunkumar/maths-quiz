import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, BrainCircuit, ScanLine, ShieldCheck, Trophy, type LucideIcon } from "lucide-react";
import Brand from "@/components/Brand";
import MathScene from "@/components/three/MathScene";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface Step {
  n: string;
  icon: LucideIcon;
  title: string;
  desc: string;
}

const STEPS: Step[] = [
  { n: "01", icon: ScanLine, title: "Find a signal", desc: "Spot a MathQuest QR marker at a campus checkpoint and scan it with your phone camera." },
  { n: "02", icon: BrainCircuit, title: "Solve under pressure", desc: "A unique mathematical challenge appears with its own countdown and a single attempt." },
  { n: "03", icon: Trophy, title: "Climb the ranks", desc: "Every correct answer adds points. Watch the campus leaderboard come alive." },
];

const RULES = [
  { n: "01", title: "One attempt only", desc: "A wrong answer, a timer running out, or leaving the quiz closes that question for good." },
  { n: "02", title: "Stay in the challenge", desc: "Where enabled, leaving fullscreen or switching tabs forfeits the active attempt." },
  { n: "03", title: "Play on your own device", desc: "Your participant session is tied to the browser and device you register with." },
];

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0 },
};

export default function Home() {
  return (
    <main className="relative overflow-hidden bg-bg text-white">
      <section className="relative min-h-screen">
        <MathScene />
        <nav className="relative z-10 border-b border-white/5">
          <div className="mx-auto flex w-[92%] max-w-6xl items-center justify-between py-5">
            <Brand />
            <div className="flex items-center gap-7 text-sm text-white/60">
              <a href="#how" className="hover:text-white">
                How it works
              </a>
              <a href="#rules" className="hover:text-white">
                Game rules
              </a>
              <Link to="/admin" className="flex items-center gap-1 text-white hover:text-cyan">
                Admin portal <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </nav>

        <div className="relative z-10 mx-auto grid w-[92%] max-w-6xl items-center gap-12 py-20 md:grid-cols-[1.1fr_0.9fr]">
          <motion.div initial="hidden" animate="show" variants={fadeUp} transition={{ duration: 0.5 }}>
            <p className="mb-5 flex items-center gap-2 font-mono text-xs tracking-[1.2px] text-cyan-light">
              <span className="h-[7px] w-[7px] rounded-full bg-cyan shadow-[0_0_0_4px_rgba(34,211,238,0.18)]" />
              Campus mathematics challenge · MMXXVI
            </p>
            <h1 className="font-display text-5xl font-semibold leading-[1.05] md:text-7xl">
              Math is everywhere.
              <br />
              <span className="text-violet-light">Find it.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/60">
              A campus-wide QR treasure hunt where curiosity meets the clock. Discover hidden questions, solve them once, and make your mark.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="#how">
                <Button variant="primary">
                  Explore the challenge <ArrowRight size={17} />
                </Button>
              </a>
              <Link to="/admin">
                <Button variant="ghost">
                  Admin access <ArrowUpRight size={16} />
                </Button>
              </Link>
            </div>
            <p className="mt-6 flex items-center gap-2 font-mono text-xs text-white/40">
              <ShieldCheck size={16} /> One participant. One question. One chance.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="rounded-[20px] border border-white/10 bg-gradient-to-br from-surface-2 to-surface p-7 shadow-glow"
          >
            <div className="mb-5 flex items-center justify-between font-mono text-[11px] tracking-[1.3px] text-white/50">
              <span>THE HUNT IS ON</span>
              <span className="h-2 w-2 rounded-full bg-amber shadow-[0_0_0_4px_rgba(255,184,107,0.2)]" />
            </div>
            <div className="mb-3 font-display text-xl">
              ∫<sub>0</sub>
              <sup>∞</sup> e<sup>−x²</sup> dx = <span className="text-cyan-light">√π⁄2</span>
            </div>
            <p className="mb-5 font-mono text-[11px] tracking-[1.3px] text-white/50">THE BEAUTY OF THE UNKNOWN</p>
            <div className="flex justify-between border-t border-white/10 pt-4 font-mono text-[11px] text-white/50">
              <span>01 · SCAN</span>
              <span>02 · SOLVE</span>
              <span>03 · SCORE</span>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="border-y border-white/5 bg-white/[0.015]">
        <div className="mx-auto grid w-[92%] max-w-6xl grid-cols-1 text-center sm:grid-cols-3">
          {[
            ["01", "Attempt per question"],
            ["∞", "Ways to think"],
            ["1×", "Campus adventure"],
          ].map(([big, label], i) => (
            <div key={label} className={`py-9 ${i > 0 ? "sm:border-l sm:border-white/10" : ""}`}>
              <strong className="block font-display text-3xl text-cyan-light">{big}</strong>
              <small className="font-mono text-[11px] tracking-[1px] text-white/50">{label}</small>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="py-24">
        <div className="mx-auto w-[92%] max-w-6xl">
          <div className="mb-12 max-w-xl">
            <h2 className="font-display text-3xl md:text-4xl">Three steps. One big adventure.</h2>
            <p className="mt-3 text-white/60">Every QR marker is a checkpoint. Every question is a fresh test of logic, speed and mathematical instinct.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map(({ n, icon: Icon, title, desc }, i) => (
              <motion.div
                key={n}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <Card>
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-mono text-xs text-cyan-light">{n}</span>
                    <Icon size={20} />
                  </div>
                  <h3 className="font-display text-lg">{title}</h3>
                  <p className="mt-2 text-sm text-white/55">{desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="rules" className="bg-gradient-to-b from-transparent to-violet/[0.06] py-24">
        <div className="mx-auto grid w-[92%] max-w-6xl gap-12 md:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h2 className="font-display text-3xl md:text-4xl">One chance. Make it count.</h2>
            <p className="mt-3 max-w-sm text-white/60">
              The challenge is fair by design. Your first scan starts the clock and permanently consumes that question for your participant ID.
            </p>
          </div>
          <div className="flex flex-col gap-6">
            {RULES.map((rule) => (
              <div key={rule.n} className="flex gap-4">
                <span className="shrink-0 pt-0.5 font-mono text-xs text-cyan-light">{rule.n}</span>
                <div>
                  <strong className="block">{rule.title}</strong>
                  <p className="mt-1 text-sm text-white/55">{rule.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex w-[92%] max-w-6xl flex-wrap items-center justify-between gap-3">
          <Brand />
          <span className="font-mono text-[11px] tracking-[1px] text-white/40">MATHEMATICS DAY · THINK BEYOND THE OBVIOUS</span>
          <Link to="/admin" className="flex items-center gap-1 font-mono text-[11px] tracking-[1px] text-white/50 hover:text-cyan">
            ADMIN DASHBOARD <ArrowUpRight size={13} />
          </Link>
        </div>
      </footer>
    </main>
  );
}
