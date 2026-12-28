/** Colours come from CSS variables in src/input.css so light and dark mode share one set of classes. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/js/**/*.js'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), raised: v('raised'), ink: v('ink'), muted: v('muted'),
        line: v('line'), accent: v('accent'), accentink: v('accent-ink'), navy: v('navy'), deep: v('deep'),
        good: v('good'), warn: v('warn'), bad: v('bad'),
        s1: v('s1'), s2: v('s2'), s3: v('s3'), s4: v('s4'), // one colour per stroke, set by each theme
      },
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      borderRadius: { card: '1rem' },
      transitionTimingFunction: { DEFAULT: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.05)',
        lift: '0 8px 24px rgb(0 0 0 / 0.08)',
      },
    },
  },
  plugins: [],
};
