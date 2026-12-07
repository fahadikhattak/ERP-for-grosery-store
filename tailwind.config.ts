import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EAF4F0",
          100: "#D3E9E0",
          200: "#A9D3C2",
          400: "#2E8A6B",
          500: "#0F6B4F",
          600: "#0B5740",
          700: "#094634",
        },
        ink: "#1C1F1D",
        paper: "#FBFAF7",
        line: "#E6E3DC",
        muted: "#6B716C",
        warn: "#B7791F",
        danger: "#C0392B",
        info: "#2563A8",
        good: "#1E8E5A",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        urdu: ["'Noto Naskh Arabic'", "'Noto Nastaliq Urdu'", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 24, 20, 0.04), 0 1px 1px rgba(16, 24, 20, 0.02)",
        pop: "0 18px 50px -12px rgba(16, 24, 20, 0.28)",
      },
      keyframes: {
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        popIn: {
          from: { opacity: "0", transform: "translateY(8px) scale(0.985)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        slideIn: {
          from: { opacity: "0", transform: "translateX(24px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        slideUp: {
          from: { opacity: "0", transform: "translateY(100%)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        fadeIn: "fadeIn 140ms ease-out",
        popIn: "popIn 160ms cubic-bezier(0.22, 1, 0.36, 1)",
        slideIn: "slideIn 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        slideUp: "slideUp 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
