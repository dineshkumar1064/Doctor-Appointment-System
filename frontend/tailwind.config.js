/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f4f7f7',
          100: '#e3ebec',
          200: '#c2d3d5',
          300: '#94b1b5',
          400: '#5f8a90',
          500: '#1f5c63', // primary brand teal
          600: '#194c52',
          700: '#143c41',
          800: '#102f33',
          900: '#0c2326',
        },
        clay: {
          50: '#fdf3ee',
          100: '#fbe3d6',
          200: '#f6c2a6',
          300: '#f09f72',
          400: '#ea7c46', // accent - warm terracotta
          500: '#d9612b',
          600: '#b54c1f',
          700: '#8f3a17',
        },
        sand: {
          50: '#fbfaf7',
          100: '#f4f1ea',
          200: '#e9e3d6',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(12,35,38,0.04), 0 4px 16px rgba(12,35,38,0.06)',
      },
      borderRadius: {
        xl2: '1.1rem',
      },
    },
  },
  plugins: [],
};
