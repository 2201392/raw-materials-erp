/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2fa', 100: '#d7e0f2', 200: '#b0c1e5', 300: '#88a2d8',
          400: '#5c7fc4', 500: '#3b5fa6', 600: '#2b4986', 700: '#1f3766',
          800: '#152748', 900: '#0b1730',
        },
      },
      fontFamily: {
        arabic: ['Tajawal', 'Cairo', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
