/** @type {import('tailwindcss').Config} */

// Each colour reads a CSS variable, so one class (e.g. `text-fg`) works in BOTH themes.
// The actual values for dark and light live at the top of src/index.css.
// `<alpha-value>` lets you still write things like `bg-fg/10` (10% opacity).
const themed = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  // Tailwind scans these files and only ships the classes you actually use.
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: themed('bg'), // page background
        surface: themed('surface'), // cards / dialogs
        line: themed('line'), // HUD frame lines and dividers
        glitch: themed('glitch'), // magenta, used ONLY in the glitch effect
        fg: {
          DEFAULT: themed('fg'), // headings, strongest text
          soft: themed('fg-soft'), // body text
          muted: themed('fg-muted'), // secondary text
          faint: themed('fg-faint'), // least important text
        },
        accent: themed('accent'), // the one bold colour (cyan)
        'on-accent': themed('on-accent'), // text placed ON an accent background
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
