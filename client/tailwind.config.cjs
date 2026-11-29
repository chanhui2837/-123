const path = require('path');
module.exports = {
  content: [path.join(__dirname, 'index.html'), path.join(__dirname, 'src/**/*.{ts,tsx}')],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Black Han Sans"', '"Noto Sans KR"', 'sans-serif'],
        sans: ['"Noto Sans KR"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#0b0a1a', 900: '#121030', 800: '#1b1845', 700: '#262260', 600: '#332d7a' },
        gold: { 300: '#fde68a', 400: '#fcd34d', 500: '#f5b81c', 600: '#d99a06' },
      },
      boxShadow: {
        glow: '0 0 0 2px rgba(253,230,138,.9), 0 0 24px rgba(245,184,28,.55)',
        panel: '0 10px 30px -10px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.08)',
      },
    },
  },
  plugins: [],
};
