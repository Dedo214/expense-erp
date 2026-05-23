/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gold: { DEFAULT: '#C9A84C', light: '#E8C96B', dark: '#9A7A2E' },
        dark: { DEFAULT: '#0A0A0B', 1: '#111214', 2: '#1A1C1F', 3: '#232528', 4: '#2C2F33', 5: '#383B40' },
        text: { primary: '#F0EDE8', secondary: '#9A9590', muted: '#5C5850' },
        success: '#2ECC71',
        danger: '#E74C3C',
        warning: '#F39C12',
        info: '#3498DB',
      },
      fontFamily: { cairo: ['Cairo', 'sans-serif'] },
      borderRadius: { DEFAULT: '12px', sm: '8px' },
      boxShadow: {
        gold: '0 4px 20px rgba(201,168,76,0.2)',
        card: '0 4px 24px rgba(0,0,0,0.4)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-gold': 'pulseGold 2s infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(10px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        slideInRight: { '0%': { transform: 'translateX(20px)', opacity: '0' }, '100%': { transform: 'translateX(0)', opacity: '1' } },
        pulseGold: { '0%, 100%': { boxShadow: '0 0 0 0 rgba(201,168,76,0.4)' }, '50%': { boxShadow: '0 0 0 10px rgba(201,168,76,0)' } },
      },
    },
  },
  plugins: [],
};
