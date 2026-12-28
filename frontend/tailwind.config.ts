import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#173F32",
          50: "#EEF4F1",
          100: "#D8E6DF",
          200: "#B1CEC0",
          300: "#7FA996",
          400: "#4A7D68",
          500: "#265947",
          600: "#173F32",
          700: "#123228",
          800: "#0D241D",
          900: "#081712",
        },
        cream: {
          DEFAULT: "#F7F3E9",
          50: "#FCFBF7",
          100: "#F7F3E9",
          200: "#EFE8D6",
          300: "#E3D7BC",
          400: "#D1BFA0",
        },
        gold: {
          DEFAULT: "#C5A878",
          soft: "#DFCEA9",
          dark: "#9C7E4D",
        },
        charcoal: "#1C2320",
        muted: "#5A635E",
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.75rem",
      },
      boxShadow: {
        soft: "0 10px 40px -12px rgba(23, 63, 50, 0.08)",
        card: "0 4px 24px -8px rgba(23, 63, 50, 0.07)",
        lift: "0 18px 44px -16px rgba(23, 63, 50, 0.14)",
      },
    },
  },
  plugins: [],
};
export default config;
