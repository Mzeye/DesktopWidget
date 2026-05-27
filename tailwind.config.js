/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        soft: {
          bg: '#fafaf8',
          surface: '#f5f4f0',
          card: '#ffffff',
          accent: '#eef1f5',
          'accent-hover': '#e4e8ee',
          text: '#2c2c2c',
          'text-secondary': '#6b6b6b',
          muted: '#9c9c98',
          border: '#e8e6e0',
          'border-light': '#f0eee8',
          today: '#e8edf2',
          done: '#d4d8de',
        },
      },
      fontSize: {
        '2xs': ['0.65rem', { lineHeight: '0.9rem' }],
      },
      borderRadius: {
        card: '0.75rem',
        widget: '0.625rem',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.03)',
        'card-hover': '0 2px 6px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        modal: '0 4px 24px rgba(0,0,0,0.08)',
      },
    },
  },
  plugins: [],
};
