import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        asphalt: "#050608",
        "concrete": "#94A3B8",
        "signal-orange": "#F97316",
        "hazard-red": "#EF4444",
        "utility-blue": "#2563EB",
        "repair-green": "#22C55E",
        "warning-amber": "#F59E0B",
        "steel": "#111827",
        "survey-white": "#F8FAFC",
        "grid-cyan": "#22D3EE",
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
