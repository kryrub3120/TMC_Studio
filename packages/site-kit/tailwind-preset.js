/**
 * Tailwind preset shared by the Tactics Made Clear content sites.
 * Colours come from the TMC design tokens (packages/ui/src/theme/tokens.css);
 * each site only overrides the --color-accent* variables:
 *   --color-accent        brand colour (buttons, marks, lines in diagrams)
 *   --color-accent-hover  hover state of accent backgrounds
 *   --color-accent-text   brand colour for text on white (contrast AA)
 *   --color-accent-ink    text colour on an accent background
 */
export default {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        surface2: 'var(--color-surface2)',
        border: 'var(--color-border)',
        text: 'var(--color-text)',
        muted: 'var(--color-muted)',
        accent: 'var(--color-accent)',
        'accent-hover': 'var(--color-accent-hover)',
        'accent-text': 'var(--color-accent-text)',
        'accent-ink': 'var(--color-accent-ink)',
        pitch: 'var(--color-pitch)',
        tmc: 'var(--studio-dark-bg)',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
    },
  },
};
