import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        fedex: {
          purple: '#4D148C',
          'purple-dark': '#3D1070',
          'purple-light': '#F3EDF9',
          orange: '#FF6200',
          'orange-hover': '#E55800',
          blue: '#1B7FC4',
          teal: '#007AB7',
          'teal-light': '#F8FBFD',
        },
        gray: {
          1: '#F9FAFB',
          2: '#F0F2F5',
          3: '#D5DAE2',
        },
        surface: {
          primary: '#FFFFFF',
          secondary: '#F9FAFB',
          border: '#D5DAE2',
          'border-focus': '#4D148C',
        },
        text: {
          primary: '#1A1A1A',
          secondary: '#6B6B6B',
          muted: '#999999',
          inverse: '#FFFFFF',
          link: '#007AB7',
        },
        confidence: {
          strong: '#008A00',
          ok: '#F7B118',
          weak: '#DE002E',
          // Soft card backgrounds paired with the ok/weak border colors.
          'ok-bg': '#FEFAF1',
          'weak-bg': '#FEFAFB',
        },
      },
      fontFamily: {
        sans: [
          'var(--font-fedex-sans)',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      // FedEx.com uses straight edges for inputs, cards, and buttons. Square
      // every `rounded-*` utility; `rounded-full` is intentionally omitted so
      // it keeps its 9999px default (used by the mode tabs and quick chips).
      borderRadius: {
        none: '0',
        sm: '0',
        DEFAULT: '0',
        md: '0',
        lg: '0',
        xl: '0',
        '2xl': '0',
        '3xl': '0',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
