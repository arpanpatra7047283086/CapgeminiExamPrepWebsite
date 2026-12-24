/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#F5F6F2',
        obsidian: {
          950: '#090F0C',
          900: '#0C1410',
          850: '#121C17',
          800: '#18251E',
          700: '#22332A',
        },
        sage: {
          50: '#EEF4F0',
          100: '#E0ECE4',
          200: '#C7DDCF',
          300: '#9CC4AA',
          400: '#6EA382',
          500: '#4E8264',
          600: '#3B674E',
          700: '#2E523E',
          800: '#234030',
          900: '#1A3024',
        },
        mint: {
          300: '#A5F7C6',
          400: '#76EFA9',
          500: '#50DB8C',
        },
        brand: {
          50: '#EEF4F0',
          100: '#E0ECE4',
          200: '#C7DDCF',
          300: '#9CC4AA',
          400: '#6EA382',
          500: '#4E8264',
          600: '#3B674E',
          700: '#2E523E',
          800: '#234030',
          900: '#1A3024',
          950: '#0C1410',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(12 20 16 / 0.03), 0 6px 20px -8px rgb(12 20 16 / 0.06)',
        elevated: '0 14px 36px -14px rgb(12 20 16 / 0.16)',
        mintglow: '0 10px 28px -10px rgb(118 239 169 / 0.45)',
      },
    },
  },
  plugins: [],
};
