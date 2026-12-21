import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Atom, ArrowUpRight } from "lucide-react";

interface BrandProps {
  light?: boolean;
}

export default function Brand({ light = false }: BrandProps) {
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5">
      <span
        className={`grid h-9 w-9 place-items-center rounded-xl ${
          light ? "bg-white text-bg" : "bg-gradient-to-br from-violet to-cyan text-bg"
        }`}
      >
        <Atom size={20} strokeWidth={1.8} />
      </span>
      <span>
        <strong className={`block font-display text-[17px] leading-none ${light ? "text-bg" : "text-white"}`}>
          math<span className="text-cyan">quest</span>
        </strong>
        <small className={`block font-mono text-[10px] tracking-[1.4px] ${light ? "text-bg/60" : "text-white/50"}`}>
          MATHEMATICS DAY · 2026
        </small>
      </span>
      <motion.span
        initial={{ opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        className="text-cyan opacity-0 transition-opacity group-hover:opacity-100"
      >
        <ArrowUpRight size={13} />
      </motion.span>
    </Link>
  );
}
