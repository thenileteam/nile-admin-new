/**
 * Nile design tokens.
 *
 * `ui.*` is the admin console palette from the Nile design system. It is the only
 * palette new work uses. `ink.*` and `brand.*` are the legacy tokens: they stay
 * unchanged until each screen moves to `ui.*`, so no screen changes in this PR.
 *
 * The storefront palette and the breakpoints are untouched. The builder's
 * `editor-*` tokens mirror these values from its own config.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Legacy tokens — unchanged.
        ink: {
          50: "#f7f7f8",
          100: "#eceef1",
          200: "#d6dae1",
          400: "#8a93a3",
          600: "#4a5261",
          800: "#232833",
          900: "#151922",
        },
        brand: {
          50: "#eef7f1",
          100: "#d7ebdf",
          200: "#b7dac3",
          500: "#2f8f5b",
          600: "#004324",
          700: "#00331b",
          800: "#002516",
        },

        // Nile design system.
        ui: {
          bg: "#F7F7F8", // page background
          surface: "#FFFFFF", // cards, panels, inputs
          border: "#E4E4E7", // hairline
          text: "#18181B", // primary text
          muted: "#52525B", // secondary text, 4.5:1 on surface
          ink: "#00040F", // sidebar, dark toast
          forest: "#004324", // pressed action, brand green
          action: "#007F31", // buttons and links
          accent: "#00A63D", // focus ring, chart series. Never small text.
          leaf: "#8ED06C", // on ink only
          cyan: "#00F6FF", // on ink only
          danger: { DEFAULT: "#DC2626", text: "#B91C1C", tint: "#FEF2F2" },
          success: { DEFAULT: "#006B29", tint: "#E6F6EC" },
          warning: { DEFAULT: "#92400E", tint: "#FEF3C7" },
          info: { DEFAULT: "#1D4ED8", tint: "#E8EFFD" },
        },
      },
      fontFamily: {
        // Poppins 400/500/600, self-hosted in public/fonts.
        sans: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Full scale: 12, 14, 16, 18, 28, 40. The first four are the Tailwind
        // defaults xs/sm/base/lg. 28 and 40 are named here. Nothing under 12px.
        page: ["28px", { lineHeight: "36px", letterSpacing: "-0.02em" }],
        display: ["40px", { lineHeight: "48px", letterSpacing: "-0.02em" }],
      },
      borderRadius: {
        // 6 controls, 8 cards and tiles, 12 panels and modals. Chips use rounded-full.
        control: "6px",
        card: "8px",
        panel: "12px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(21, 25, 34, 0.06), 0 1px 3px rgba(21, 25, 34, 0.04)",
        panel: "0 1px 2px rgba(0, 4, 15, 0.04)",
        dialog: "0 12px 32px rgba(0, 4, 15, 0.18)",
        popover: "0 4px 16px rgba(0, 4, 15, 0.12)",
        sidebar: "0 24px 48px -12px rgba(0, 4, 15, 0.35), 0 4px 12px rgba(0, 4, 15, 0.18)",
      },
    },
  },
  plugins: [],
};
