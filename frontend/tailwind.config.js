/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        space: { 950: "#03050d", 900: "#060a17", 850: "#080d1f", 800: "#0b1226", 700: "#101a35", 600: "#162345" },
        cyan: { 400: "#3ee6ff", 500: "#17d4f2", 600: "#0ab8d6" },
        accent: { violet: "#8b6bff", magenta: "#ff4fd8", amber: "#ffb454", emerald: "#3ee6a8", rose: "#ff5c7a" },
      },
      fontFamily: {
        display: ["Sora", "Inter", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(62,230,255,0.15), 0 0 40px -8px rgba(62,230,255,0.35)",
        "glow-violet": "0 0 0 1px rgba(139,107,255,0.18), 0 0 40px -8px rgba(139,107,255,0.4)",
        card: "0 8px 30px -12px rgba(0,0,0,0.6)",
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
        "fade-up": "fade-up 0.5s ease-out both",
      },
      keyframes: {
        float: { "0%, 100%": { transform: "translateY(0px)" }, "50%": { transform: "translateY(-8px)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
        "fade-up": { "0%": { opacity: 0, transform: "translateY(12px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};
