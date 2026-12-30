import colors from 'tailwindcss/colors';
import { paper } from './app/palette.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        white: paper,
        accent: '#ff4035',
        'paper-muted': '#c1c1b9',
        'paper-body': '#c6c6c2',
        gray: colors.neutral,
      },
      fontFamily: {
        display: ['"Helvetica Neue"', 'Arial', 'sans-serif'],
        times: ['"Times New Roman"', 'serif'],
        brier: ['Brier', '"Times New Roman"', 'serif'],
        condensed: ['Teko', 'Impact', 'sans-serif'],
        'jakarta': ['Plus Jakarta Sans', 'sans-serif'],
        'teko': ['Teko', 'sans-serif']
      },
      fontSize: {
        'p2': ['16px', '1.5']
      },
      screens: {
        'tablet': '768px',
        'desktop': '1024px'
      }
    },
  },
  plugins: [],
}
