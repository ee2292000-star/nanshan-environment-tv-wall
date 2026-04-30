import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: "#f2f8f0",
          100: "#e1efdc",
          300: "#9ec58d",
          500: "#527f45",
          700: "#31522f",
          900: "#1e3421"
        },
        rice: "#f6f0df",
        ink: "#2d2f2b"
      },
      boxShadow: {
        soft: "0 14px 38px rgba(45, 47, 43, 0.14)"
      }
    }
  },
  plugins: []
};

export default config;
