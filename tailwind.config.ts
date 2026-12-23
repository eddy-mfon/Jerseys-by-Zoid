import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        ink: 'var(--ink)',
        mut: 'var(--mut)',
        line: 'var(--line)',
        pill: 'var(--pill)',
        card: 'var(--card)',
        accent: 'var(--a)',
        p: 'var(--p)',
        k: 'var(--k)',
        t: 'var(--t)',
        l: 'var(--l)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Arial', 'sans-serif'],
        poppins: ['Poppins', 'Inter', 'system-ui', 'Arial', 'sans-serif'],
        oswald: ['Oswald', 'Anton', 'Impact', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
