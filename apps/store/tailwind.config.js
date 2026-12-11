import preset from '@tmc/site-kit/tailwind-preset';

/** @type {import('tailwindcss').Config} */
export default {
  presets: [preset],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/site-kit/src/**/*.{js,ts,jsx,tsx}',
  ],
};
