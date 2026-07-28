/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kiosk: {
          bg: '#0f172a',
          surface: '#1e293b',
          surfaceAlt: '#273449',
          border: '#334155',
          text: '#f1f5f9',
          textMuted: '#94a3b8'
        }
      },
      fontSize: {
        'kiosk-xs': ['0.7rem', '0.9rem'],
        'kiosk-sm': ['0.8rem', '1rem'],
        'kiosk-base': ['0.925rem', '1.2rem'],
        'kiosk-lg': ['1.15rem', '1.4rem']
      }
    }
  },
  plugins: []
}
