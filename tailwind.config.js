/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: "#E6F2FF",
          100: "#B3D7FF",
          200: "#80BCFF",
          300: "#4DA1FF",
          400: "#1A86FF",
          500: "#0066CC",
          600: "#0052A3",
          700: "#003D7A",
          800: "#002952",
          900: "#001429",
        },
        warning: {
          500: "#FF8C00",
          600: "#E67E00",
        },
        danger: {
          500: "#E53935",
          600: "#D32F2F",
        },
        success: {
          500: "#43A047",
          600: "#388E3C",
        },
        dark: {
          50: "#F1F5F9",
          100: "#E2E8F0",
          200: "#CBD5E1",
          300: "#94A3B8",
          400: "#64748B",
          500: "#475569",
          600: "#334155",
          700: "#1E293B",
          800: "#0F172A",
          900: "#020617",
        },
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', '"Source Han Sans SC"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', '"Fira Code"', "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          "0%": { boxShadow: "0 0 5px rgba(0, 102, 204, 0.3), 0 0 10px rgba(0, 102, 204, 0.2)" },
          "100%": { boxShadow: "0 0 15px rgba(0, 102, 204, 0.6), 0 0 30px rgba(0, 102, 204, 0.4)" },
        },
      },
      boxShadow: {
        "glow-primary": "0 0 15px rgba(0, 102, 204, 0.4), 0 0 30px rgba(0, 102, 204, 0.2)",
        "glow-danger": "0 0 15px rgba(229, 57, 53, 0.4), 0 0 30px rgba(229, 57, 53, 0.2)",
        "glow-warning": "0 0 15px rgba(255, 140, 0, 0.4), 0 0 30px rgba(255, 140, 0, 0.2)",
      },
    },
  },
  plugins: [],
};
