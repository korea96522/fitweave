import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F4EF",
        surface: "#FFFDFA",
        ink: "#16120F",
        muted: "#6B635C",
        line: "#E3DCD1",
        accent: "#B2542C",
        forest: "#3A554A",
        sand: "#EFE7DA",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "Apple SD Gothic Neo", "sans-serif"],
        display: ["Instrument Serif", "ui-serif", "Georgia", "serif"],
      },
      letterSpacing: {
        tightest: "-0.045em",
      },
      boxShadow: {
        card: "0 1px 2px rgba(22,18,15,0.04), 0 12px 32px -18px rgba(22,18,15,0.28)",
        lift: "0 2px 4px rgba(22,18,15,0.05), 0 26px 60px -28px rgba(22,18,15,0.38)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        sweep: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(240%)" },
        },
      },
      animation: {
        rise: "rise 520ms cubic-bezier(0.22,1,0.36,1) both",
        sweep: "sweep 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
