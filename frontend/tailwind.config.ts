import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#080B18",
        surface: "#11172B",
        "surface-2": "#171B38",
        violet: {
          DEFAULT: "#8B5CF6",
          light: "#A78BFA",
        },
        cyan: {
          DEFAULT: "#22D3EE",
          light: "#67E8F9",
        },
        amber: "#FFB86B",
      },
      fontFamily: {
        display: ["Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["DM Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        body: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 30px 80px -40px rgba(139, 92, 246, 0.45)",
      },
    },
  },
  plugins: [],
} satisfies Config;
