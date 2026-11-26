/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#000000",
        foreground: "#f8fafc",
        card: "#07111F",
        "card-foreground": "#f8fafc",
        border: "rgba(255, 255, 255, 0.12)",
        input: "rgba(7, 17, 31, 0.7)",
        ring: "#0099ff",

        // Cosmic Brand Colors directly matching reference image
        cosmic: {
          black: "#000000",
          deep: "#020408",
          navy: "#07111F",
          navyDark: "#030811",
          navyLight: "#0C1B30",
          card: "rgba(7, 17, 31, 0.65)",
          border: "rgba(255, 255, 255, 0.12)",
          borderHover: "rgba(255, 255, 255, 0.22)",
        },

        // Primary interactive accent: Vivid Electric Blue
        electric: {
          blue: "#0099ff",
          blueHover: "#0088ee",
          cyan: "#38bdf8",
          indigo: "#2563eb",
          glow: "rgba(0, 153, 255, 0.35)",
        },

        // Secondary prestige accent: Warm Academic Gold
        academic: {
          gold: "#fbbf24",
          goldHover: "#f59e0b",
          amber: "#f59e0b",
          goldGlow: "rgba(251, 191, 36, 0.35)",
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'monospace'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      animation: {
        aurora: "aurora 60s linear infinite",
        spotlight: "spotlight 2s ease .75s 1 forwards",
        scroll: "scroll var(--animation-duration, 40s) var(--animation-direction, forwards) linear infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "shimmer 2.5s linear infinite",
      },
      keyframes: {
        aurora: {
          from: { backgroundPosition: "50% 50%, 50% 50%" },
          to: { backgroundPosition: "350% 50%, 350% 50%" },
        },
        spotlight: {
          "0%": { opacity: "0", transform: "translate(-72%, -62%) scale(0.5)" },
          "100%": { opacity: "1", transform: "translate(-50%,-40%) scale(1)" },
        },
        scroll: {
          to: { transform: "translate(calc(-50% - 0.5rem))" },
        },
        shimmer: {
          from: { backgroundPosition: "0 0" },
          to: { backgroundPosition: "-200% 0" },
        },
      },
    },
  },
  plugins: [],
}
