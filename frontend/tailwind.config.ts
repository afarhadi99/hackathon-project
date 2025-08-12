import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: { DEFAULT: "#05060a", soft: "#0b0d14" },
        fg: { DEFAULT: "#e6e9ef", muted: "#8a90a2" },
        neon: {
          blue: "#6ae4ff",
          purple: "#b388ff",
          pink: "#ff7ac6",
          green: "#4dffb5",
          yellow: "#ffe36a"
        },
      },
      boxShadow: {
        neon: "0 0 20px rgba(106, 228, 255, 0.35)",
        "neon-strong": "0 0 40px rgba(106, 228, 255, 0.5)",
        "neon-purple": "0 0 24px rgba(179, 136, 255, 0.4)"
      },
      backdropBlur: { xs: "2px" },
      backgroundImage: {
        "radial-neon": "radial-gradient(1000px 600px at 10% -10%, rgba(106, 228, 255, 0.15) 0%, rgba(0,0,0,0) 70%), radial-gradient(800px 500px at 100% 10%, rgba(179, 136, 255, 0.12) 0%, rgba(0,0,0,0) 70%)",
        grid: "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)"
      },
      backgroundSize: { grid: "32px 32px" },
      keyframes: {
        "gradient-pan": { "0%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" }, "100%": { backgroundPosition: "0% 50%" } }
      },
      animation: { "gradient-pan": "gradient-pan 12s ease infinite" }
    },
  },
  plugins: [],
} satisfies Config;