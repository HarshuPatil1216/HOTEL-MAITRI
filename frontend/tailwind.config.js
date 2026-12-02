/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: '#FAF7F2',
        cardamom: '#1E1B18',
        saffron: '#D96B27',
        basil: '#1E7F5C',
        chili: '#C83E37',
        brass: '#B8862D',
        kdsbg: '#121417',
        kdscard: '#1C2026',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
