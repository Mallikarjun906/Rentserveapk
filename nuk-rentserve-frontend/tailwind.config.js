/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#c51d37',
        'brand-dark': '#97142b',
        'brand-soft': '#fff0f2'
      },
      fontFamily: {
        heading: ['Manrope', 'Noto Sans Kannada', 'system-ui', 'sans-serif'],
        body: ['Inter', 'Figtree', 'Noto Sans Kannada', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgb(0 0 0 / 0.03)',
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)'
      },
      borderRadius: {
        xs: '0.125rem'
      },
      backdropBlur: {
        xs: '2px'
      }
    }
  },
  plugins: []
};
