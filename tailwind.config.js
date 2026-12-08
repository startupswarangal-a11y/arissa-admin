/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50: '#eef7f6',
          100: '#d7ecea',
          200: '#b0d9d5',
          300: '#7dbfba',
          400: '#4a9f9b',
          500: '#2b827f',
          600: '#1f6866',
          700: '#1b5352',
          800: '#174242',
          900: '#132f2f',
          950: '#0a1f1f',
        },
        ink: {
          50: '#f7f8f8',
          100: '#eef0f1',
          200: '#dce0e3',
          300: '#bcc3c9',
          400: '#8e99a1',
          500: '#67727c',
          600: '#4d5761',
          700: '#3a434c',
          800: '#282f36',
          900: '#171c21',
          950: '#0e1114',
        },
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgb(23 28 33 / 0.05), 0 1px 3px 0 rgb(23 28 33 / 0.06)',
        card: '0 1px 2px 0 rgb(23 28 33 / 0.04), 0 4px 12px -2px rgb(23 28 33 / 0.07)',
        pop: '0 12px 40px -8px rgb(23 28 33 / 0.18)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'draw-line': {
          '0%': { strokeDashoffset: '1' },
          '100%': { strokeDashoffset: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out both',
        'fade-in': 'fade-in 0.25s ease-out both',
        'scale-in': 'scale-in 0.2s ease-out both',
        shimmer: 'shimmer 1.4s linear infinite',
        'draw-line': 'draw-line 1s ease-out forwards',
      },
    },
  },
  plugins: [],
};
