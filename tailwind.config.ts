import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#6c5ce7',
        'primary-glow': 'rgba(108,92,231,0.6)',
        'bg-deep': '#050505',
        'card-bg': '#121212',
        danger: '#ff4757',
        glass: 'rgba(255,255,255,0.05)',
      },
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
      },
      keyframes: {
        revealLetter: {
          from: { opacity: '0', transform: 'translateY(20px)', filter: 'blur(10px)' },
          to:   { opacity: '1', transform: 'translateY(0)',    filter: 'blur(0)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(30px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        toastIn: {
          from: { transform: 'translateX(100%)', opacity: '0' },
          to:   { transform: 'translateX(0)',    opacity: '1' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        modalPop: {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'reveal-letter': 'revealLetter 0.6s ease forwards',
        'slide-up':      'slideUp 0.8s ease forwards',
        'toast-in':      'toastIn 0.4s ease forwards',
        shimmer:         'shimmer 1.5s infinite',
        'modal-pop':     'modalPop 0.4s ease forwards',
      },
    },
  },
  plugins: [],
};

export default config;
