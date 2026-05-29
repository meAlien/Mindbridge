/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          light: '#0D9488',
          dark: '#14B8A6',
        },
        background: {
          light: '#FDF8F6',
          dark: '#0F172A',
        },
        card: {
          light: '#FFF7ED',
          dark: '#1E293B',
        },
        accent: '#A78BFA',
      },
    },
  },
  plugins: [],
}