import type { Config } from "tailwindcss";

/**
 * ANLYTICS design tokens.
 *
 * Colours are CSS variables (see app/globals.css) so dark and light surfaces
 * share one vocabulary. The type scale is fluid (clamp) so headings never jump
 * between breakpoints, and the radius scale is deliberately tight: this is a
 * consultancy, not a toy.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./content/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "rgb(var(--ink-rgb) / <alpha-value>)",
          2: "rgb(var(--ink-2-rgb) / <alpha-value>)",
          3: "rgb(var(--ink-3-rgb) / <alpha-value>)",
        },
        paper: {
          DEFAULT: "rgb(var(--paper-rgb) / <alpha-value>)",
          2: "rgb(var(--paper-2-rgb) / <alpha-value>)",
        },
        // Legacy aliases kept so older class names keep working.
        base: "rgb(var(--ink-rgb) / <alpha-value>)",
        elevated: "rgb(var(--ink-2-rgb) / <alpha-value>)",
        light: "rgb(var(--paper-rgb) / <alpha-value>)",
        line: {
          DEFAULT: "rgb(var(--line-rgb) / <alpha-value>)",
          dark: "var(--line-dark)",
          strong: "rgb(var(--line-strong-rgb) / <alpha-value>)",
        },
        "border-light": "rgb(var(--line-rgb) / <alpha-value>)",
        "border-dark": "var(--line-dark)",
        fg: {
          DEFAULT: "rgb(var(--fg-rgb) / <alpha-value>)",
          muted: "rgb(var(--fg-muted-rgb) / <alpha-value>)",
          subtle: "rgb(var(--fg-subtle-rgb) / <alpha-value>)",
          inverse: "rgb(var(--fg-inverse-rgb) / <alpha-value>)",
          "inverse-muted": "rgb(var(--fg-inverse-muted-rgb) / <alpha-value>)",
        },
        "text-on-dark": "rgb(var(--fg-inverse-rgb) / <alpha-value>)",
        "text-on-light": "rgb(var(--fg-rgb) / <alpha-value>)",
        "muted-dark": "rgb(var(--fg-inverse-muted-rgb) / <alpha-value>)",
        "muted-light": "rgb(var(--fg-muted-rgb) / <alpha-value>)",
        accent: {
          DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
          strong: "rgb(var(--accent-ink-rgb) / <alpha-value>)",
          ink: "rgb(var(--accent-ink-rgb) / <alpha-value>)",
          wash: "rgb(var(--accent-wash-rgb) / <alpha-value>)",
          soft: "rgb(var(--accent-wash-rgb) / <alpha-value>)",
        },
        data: {
          1: "rgb(var(--data-1-rgb) / <alpha-value>)",
          2: "rgb(var(--data-2-rgb) / <alpha-value>)",
          3: "rgb(var(--data-3-rgb) / <alpha-value>)",
          muted: "rgb(var(--data-muted-rgb) / <alpha-value>)",
        },
        success: "rgb(var(--success-rgb) / <alpha-value>)",
        warning: "rgb(var(--warning-rgb) / <alpha-value>)",
        danger: "rgb(var(--danger-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "SF Mono", "Menlo", "Consolas", "monospace"],
      },
      fontSize: {
        label: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.08em", fontWeight: "500" }],
        eyebrow: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.08em", fontWeight: "500" }],
        lead: ["clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)", { lineHeight: "1.6" }],
        "title-sm": ["1.0625rem", { lineHeight: "1.45", letterSpacing: "-0.01em", fontWeight: "600" }],
        title: ["1.25rem", { lineHeight: "1.35", letterSpacing: "-0.015em", fontWeight: "600" }],
        "title-lg": ["clamp(1.375rem, 1.2rem + 0.6vw, 1.625rem)", { lineHeight: "1.25", letterSpacing: "-0.02em", fontWeight: "600" }],
        "display-sm": ["clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)", { lineHeight: "1.12", letterSpacing: "-0.025em", fontWeight: "600" }],
        "display-md": ["clamp(2rem, 1.45rem + 2vw, 3rem)", { lineHeight: "1.06", letterSpacing: "-0.03em", fontWeight: "600" }],
        "display-lg": ["clamp(2.375rem, 1.5rem + 3.2vw, 4rem)", { lineHeight: "1.02", letterSpacing: "-0.035em", fontWeight: "600" }],
        "display-xl": ["clamp(2.625rem, 1.4rem + 4.6vw, 5rem)", { lineHeight: "0.98", letterSpacing: "-0.04em", fontWeight: "600" }],
        "display-hero": ["clamp(2.25rem, 1.45rem + 2.9vw, 3.75rem)", { lineHeight: "1.02", letterSpacing: "-0.035em", fontWeight: "600" }],
      },
      borderRadius: {
        xs: "4px",
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "14px",
        xl: "18px",
        "2xl": "22px",
      },
      boxShadow: {
        card: "0 1px 0 rgba(11,12,14,0.04), 0 12px 32px -18px rgba(11,12,14,0.22)",
        lift: "0 1px 0 rgba(11,12,14,0.04), 0 22px 44px -22px rgba(11,12,14,0.32)",
        "card-dark": "0 1px 0 rgba(255,255,255,0.04) inset, 0 24px 48px -24px rgba(0,0,0,0.7)",
        panel: "0 0 0 1px rgba(255,255,255,0.06), 0 30px 80px -30px rgba(0,0,0,0.85)",
      },
      transitionTimingFunction: {
        "out-soft": "cubic-bezier(0.23, 1, 0.32, 1)",
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        "in-out": "cubic-bezier(0.77, 0, 0.175, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      maxWidth: {
        content: "1240px",
        prose: "68ch",
      },
      spacing: {
        section: "clamp(4.5rem, 3rem + 6vw, 8.5rem)",
        "section-tight": "clamp(3rem, 2rem + 4vw, 5.5rem)",
      },
    },
  },
  plugins: [],
};

export default config;
