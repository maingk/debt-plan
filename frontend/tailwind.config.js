/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit', 'system-ui', 'sans-serif'],
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Rich slate foundation
        slate: {
          850: '#1a1f2e',
          925: '#0f1219',
        },
        // Emerald accent for success/recommended
        emerald: {
          350: '#5de0b8',
          450: '#2dd4a0',
        },
        // Warm amber for interactive elements
        amber: {
          350: '#fcd34d',
          450: '#fbbf24',
        },
        // Primary - deep teal
        primary: {
          50: '#effefa',
          100: '#c8fff2',
          200: '#91ffe5',
          300: '#52f5d4',
          400: '#1de4bd',
          500: '#04c9a4',
          600: '#00a386',
          700: '#05826d',
          800: '#0a6758',
          900: '#0d5549',
          950: '#00332e',
        },
        // Accent - warm coral
        accent: {
          50: '#fff5f0',
          100: '#ffe8db',
          200: '#ffd0b8',
          300: '#ffb08a',
          400: '#ff8552',
          500: '#ff6b35',
          600: '#ed4a1a',
          700: '#c53810',
          800: '#9c2f12',
          900: '#7d2b14',
          950: '#441307',
        },
      },
      boxShadow: {
        'glow-emerald': '0 0 40px -8px rgba(45, 212, 160, 0.3)',
        'glow-primary': '0 0 40px -8px rgba(4, 201, 164, 0.3)',
        'glow-amber': '0 0 40px -8px rgba(251, 191, 36, 0.25)',
        'card': '0 4px 24px -4px rgba(0, 0, 0, 0.08), 0 2px 8px -2px rgba(0, 0, 0, 0.04)',
        'card-hover': '0 12px 32px -8px rgba(0, 0, 0, 0.12), 0 4px 12px -2px rgba(0, 0, 0, 0.06)',
        'elevated': '0 24px 48px -12px rgba(0, 0, 0, 0.18)',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'mesh-subtle': 'radial-gradient(at 40% 20%, rgba(4, 201, 164, 0.08) 0px, transparent 50%), radial-gradient(at 80% 80%, rgba(255, 107, 53, 0.06) 0px, transparent 50%)',
        'mesh-dark': 'radial-gradient(at 0% 0%, rgba(4, 201, 164, 0.15) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(255, 107, 53, 0.1) 0px, transparent 50%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.5s ease-out forwards',
        'scale-in': 'scaleIn 0.3s ease-out forwards',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
}
