/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // The values live in src/styles/tokens.css.
      colors: {
        desk: { DEFAULT: "var(--desk)", raised: "var(--desk-raised)" },
        ink: { DEFAULT: "var(--ink)", quiet: "var(--ink-quiet)" },
        sheet: { DEFAULT: "var(--sheet)", ink: "var(--sheet-ink)", quiet: "var(--sheet-quiet)" },
        card: "var(--card)",
      },
      fontFamily: {
        head: "var(--font-head)",
        text: "var(--font-text)",
      },
    },
  },
  plugins: [],
};
