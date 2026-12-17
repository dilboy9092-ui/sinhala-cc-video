/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0a0a0f",
        panel: "#14141c",
        panel2: "#1c1c28",
        accent: "#8b5cf6",
        accent2: "#06b6d4",
      },
      fontFamily: {
        sinhala: ['"Noto Sans Sinhala"', '"Iskoola Pota"', "sans-serif"],
        ui: ['"Inter"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};