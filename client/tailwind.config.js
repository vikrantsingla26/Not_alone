/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cream: '#F7F5EF',
        forest: {
          DEFAULT: '#244C3B',
          50: '#F2F6F4',
          100: '#E3ECE7',
          200: '#C7DACF',
          300: '#A7C3B3',
          400: '#64977E',
          500: '#244C3B',
          600: '#1E3F31',
          700: '#193328',
          800: '#13271F',
          900: '#0E1B15',
        },
        sage: {
          DEFAULT: '#A7B9A1',
          light: '#EBF0E8',
          muted: '#C5D3BF',
          dark: '#7D9376',
        },
        terracotta: {
          DEFAULT: '#C98569',
          light: '#F7EBE6',
          muted: '#D89E86',
          dark: '#A8644A',
        },
        stone: {
          text: '#242824',
          muted: '#777B72',
          subtle: '#9A9E95',
          border: '#E3E0D6',
          light: '#EDEAE1',
        },
        surface: '#FFFFFF',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        'soft': '0 2px 10px rgba(36, 40, 36, 0.03)',
        'card': '0 4px 20px -2px rgba(36, 40, 36, 0.05)',
        'card-hover': '0 12px 30px -4px rgba(36, 76, 59, 0.09)',
        'elevated': '0 20px 40px -8px rgba(36, 76, 59, 0.12)',
      },
    },
  },
  plugins: [],
};
