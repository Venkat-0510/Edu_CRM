import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/layouts/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#635BDB",
          hover: "#5148C7",
          light: "#F0EFFF",
          soft: "#E8E6FF",
          50: "#F0EFFF",
          100: "#E8E6FF",
          500: "#635BDB",
          600: "#635BDB",
          700: "#5148C7",
          foreground: "#FFFFFF",
        },
        violet: {
          DEFAULT: "#635BDB",
          hover: "#5148C7",
          light: "#F0EFFF",
          soft: "#E8E6FF",
          50: "#F0EFFF",
          100: "#E8E6FF",
          500: "#635BDB",
          600: "#635BDB",
          700: "#5148C7",
        },
        indigo: {
          DEFAULT: "#635BDB",
          hover: "#5148C7",
          light: "#F0EFFF",
          soft: "#E8E6FF",
          50: "#F0EFFF",
          100: "#E8E6FF",
          200: "#D1CDFA",
          300: "#B4ADF5",
          400: "#8B82ED",
          500: "#635BDB",
          600: "#635BDB",
          700: "#5148C7",
          800: "#3F37A3",
          900: "#2F287F",
          950: "#1E1A52",
        },
        brand: {
          violet: "#635BDB",
          "violet-hover": "#5148C7",
          "violet-light": "#F0EFFF",
          "violet-soft": "#E8E6FF",
          sidebar: "#111827",
          text: "#111827",
          muted: "#64748B",
          border: "#E5E7EB",
          divider: "#F1F5F9",
          bg: "#F8FAFC",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgba(0, 0, 0, 0.04)",
        sm: "0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)",
        md: "0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -1px rgba(0, 0, 0, 0.04)",
        violet: "0 4px 14px 0 rgba(99, 91, 219, 0.25)",
        premium: "0 4px 20px -2px rgba(0, 0, 0, 0.05), 0 2px 10px -1px rgba(0, 0, 0, 0.03)",
        "premium-dark": "0 4px 20px -2px rgba(0, 0, 0, 0.3), 0 2px 10px -1px rgba(0, 0, 0, 0.2)",
      },
    },
  },
  plugins: [],
};
export default config;
