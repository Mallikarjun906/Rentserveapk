/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: '#C8102E',
        'brand-dark': '#9E0B22',
        'brand-soft': '#FDF2F4',
        accent: '#F4B400',
        ink: '#111827',
        body: '#374151',
        muted: '#4B5563',
        surface: '#FFFAF5',
        'border-subtle': '#E5E7EB'
      },
      fontFamily: {
        heading: ['Plus Jakarta Sans', 'Plus Jakarta Fallback', 'Inter', 'Noto Sans Kannada', 'system-ui', 'sans-serif'],
        body: ['Inter', 'Inter Fallback', 'Noto Sans Kannada', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        '2xs': '0 1px 2px 0 rgb(0 0 0 / 0.03)',
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        card: '0 4px 16px rgba(15, 23, 42, 0.07)',
        'card-hover': '0 8px 24px rgba(15, 23, 42, 0.12)',
        hover: '0 8px 24px rgba(15, 23, 42, 0.12)',
        hero: '0 12px 32px rgba(15, 23, 42, 0.10)'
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
