/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "brand-primary": "var(--color-brand-primary)",
        'brand-secundary': '#009E2E',
        'brand-tertiary': '#007801',
        'brand-fourt': '#00652C',
        'gray-1': '#4F4F4F',
        'gray-2': '#787878',
        'gray-3': '#A3A3A3',
        'gray-4': '#D1D1D1',
        'color-background': '#333333',
        'color-body': '#EDEDED',
      },
      fontFamily: {
        urbanist: ['Urbanist', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

