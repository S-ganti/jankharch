/** @type {import('tailwindcss').Config} */
// Bahi-khata design tokens: handmade paper, iron-gall ink, one red ("sindoor")
// accent taken from the traditional red-bound Indian account ledger. Colours
// resolve through CSS variables (src/index.css) so dark and high-contrast
// modes swap the whole palette without per-class overrides.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: v("paper"),
        leaf: v("leaf"), // raised paper
        ink: v("ink"),
        ink2: v("ink2"),
        ink3: v("ink3"),
        rule: v("rule"),
        sindoor: v("sindoor"),
      },
      fontFamily: {
        serif: ['"EB Garamond"', '"Iowan Old Style"', "Georgia", "serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "Consolas", "monospace"],
        kn: ['"Noto Serif Kannada"', '"EB Garamond"', "serif"],
      },
      fontSize: {
        folio: ["10.5px", { lineHeight: "1.4", letterSpacing: "0.14em" }],
      },
      maxWidth: {
        page: "1280px",
        measure: "38rem",
      },
      animation: {
        ink: "ink 0.6s cubic-bezier(0.22,1,0.36,1) both",
        stamp: "stamp 0.7s cubic-bezier(0.2,1.4,0.4,1) both",
        pulse: "pulse 1.6s ease-in-out infinite",
      },
      keyframes: {
        ink: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        stamp: {
          "0%": { opacity: "0", transform: "scale(1.35) rotate(-18deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(-8deg)" },
        },
        pulse: {
          "0%,100%": { opacity: "0.45" },
          "50%": { opacity: "0.85" },
        },
      },
    },
  },
  plugins: [],
};
