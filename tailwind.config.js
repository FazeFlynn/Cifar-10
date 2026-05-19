/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#6C63FF",
        secondary: "#2D2B55",
        accent: "#A29BFE",
        surface: "#1A1832",
        background: "#0F0E1A",
        osm: "#1d1c23"
      },
    },
  },
  plugins: [],
};

