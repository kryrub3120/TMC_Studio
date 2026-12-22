/**
 * A token as a Tailwind colour. A plain `var()` cannot take an opacity, so
 * classes such as `text-text/80` were dropped and the browser fell back to black
 * icons and white borders.
 */
const token = (name) => ({ opacityValue }) =>
  opacityValue === undefined || String(opacityValue).startsWith('var(')
    ? `var(--color-${name})`
    : `color-mix(in srgb, var(--color-${name}) ${Number(opacityValue) * 100}%, transparent)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Design token colors via CSS variables
        bg: token('bg'),
        surface: token('surface'),
        surface2: token('surface2'),
        border: token('border'),
        text: token('text'),
        muted: token('muted'),
        accent: token('accent'),
        'accent-hover': token('accent-hover'),
        pitch: token('pitch'),
        'pitch-lines': token('pitch-lines'),
        
        // Team colors (static)
        'team-home': '#e63946',
        'team-away': '#457b9d',
        'team-home-light': '#f87171',
        'team-away-light': '#60a5fa',
        ball: '#ffffff',
        selection: '#ffd60a',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        canvas: 'var(--shadow-canvas)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      spacing: {
        xs: 'var(--spacing-xs)',
        sm: 'var(--spacing-sm)',
        md: 'var(--spacing-md)',
        lg: 'var(--spacing-lg)',
        xl: 'var(--spacing-xl)',
      },
      zIndex: {
        canvas: 'var(--z-canvas)',
        inspector: 'var(--z-inspector)',
        topbar: 'var(--z-topbar)',
        bottombar: 'var(--z-bottombar)',
        cheatsheet: 'var(--z-cheatsheet)',
        sidebar: 'var(--z-sidebar)',
        floating: 'var(--z-floating)',
        tutorial: 'var(--z-tutorial)',
        toast: 'var(--z-toast)',
        modal: 'var(--z-modal)',
        palette: 'var(--z-palette)',
      },
      transitionDuration: {
        fast: '150ms',
        normal: '200ms',
        slow: '300ms',
      },
      fontFamily: {
        sans: ['Inter Variable', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'monospace'],
      },
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.8125rem', { lineHeight: '1.25rem' }],
        base: ['0.875rem', { lineHeight: '1.5rem' }],
        lg: ['1rem', { lineHeight: '1.75rem' }],
        xl: ['1.125rem', { lineHeight: '1.75rem' }],
      },
      animation: {
        'fade-in': 'fadeIn 200ms ease',
        'slide-up': 'slideUp 200ms ease',
        'slide-down': 'slideDown 200ms ease',
        'toast': 'toastSlide 1.2s ease forwards',
      },
    },
  },
  plugins: [],
};
