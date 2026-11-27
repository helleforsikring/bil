import type { Config } from "tailwindcss";

/** Farver og former aflæst fra Helles egne beregnere på helleforsikring.dk */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"DM Sans"', "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: {
        blomme: { DEFAULT: "#321134", daempet: "#6E5A70" },
        pink: "#F4B0F9",
        creme: "#F5F3F0",
        lavendel: "#F3E8F5",
        linje: "#E6DFE7",
        fejl: "#B42318",
        ok: "#1E7A4C",
      },
      borderRadius: { pille: "999px", kort: "1.75rem" },
      fontSize: {
        h2: ["2.75rem", { lineHeight: "3.125rem", fontWeight: "700" }],
        lead: ["1.3125rem", { lineHeight: "2rem" }],
        knap: ["1.0625rem", { lineHeight: "1.25rem", fontWeight: "500" }],
        brod: ["1.125rem", { lineHeight: "1.75rem" }],
      },
      boxShadow: {
        fokus: "0 0 0 .125rem #fff, 0 0 0 .25rem #321134",
      },
    },
  },
  plugins: [],
} satisfies Config;
