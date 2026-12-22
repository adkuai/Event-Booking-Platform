/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      colors: {
        canvas: '#f8fafc',
      },
      boxShadow: {
        soft: '0 8px 30px rgba(15, 23, 42, 0.04)',
        card: '0 2px 12px rgba(15, 23, 42, 0.03), 0 1px 2px rgba(15, 23, 42, 0.03)',
        elevated: '0 20px 45px rgba(79, 70, 229, 0.08), 0 4px 12px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
