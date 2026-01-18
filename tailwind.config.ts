import type { Config } from 'tailwindcss';

/**
 * ClassChat Tailwind Configuration
 *
 * Updated with new color system, improved typography, and better spacing.
 * All colors are WCAG AA compliant for accessibility.
 *
 * Color system defined inline to avoid module resolution issues.
 * For JS/TS usage, import from @/lib/design/colors instead.
 */

const config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Primary blue scale
        primary: {
          50: '#EBF4FF',
          100: '#D6E9FF',
          200: '#AED4FF',
          300: '#75B8FF',
          400: '#3D9BFF',
          500: '#0D7FEA',
          600: '#0A67C2',
          700: '#084F96',
          800: '#063B6E',
          900: '#042847',
          DEFAULT: '#0D7FEA',
        },

        // Secondary (Aegean) scale
        secondary: {
          50: '#E8F4F8',
          100: '#C2E2ED',
          200: '#9DD0E2',
          300: '#6DB8D6',
          400: '#42A5CB',
          500: '#1E88E5',
          600: '#166BB8',
          700: '#0F528C',
          800: '#0A3D66',
          900: '#062840',
          DEFAULT: '#1E88E5',
        },

        // Neutral scale (light warm grays - no brown!)
        neutral: {
          50: '#FAFAF9',
          100: '#F5F5F4',
          150: '#F0F0EE',
          200: '#E7E7E5',
          300: '#D4D4D0',
          400: '#A8A8A3',
          500: '#737370',
          600: '#525250',
          700: '#3F3F3D',
          800: '#2B2B2A',
          900: '#1A1A19',
          DEFAULT: '#737370',
        },

        // Semantic colors
        success: {
          50: '#F0F7ED',
          100: '#D9EACC',
          200: '#B8D99F',
          300: '#96C871',
          400: '#7DB74E',
          500: '#6B8E23',
          600: '#5A7A1E',
          700: '#486318',
          800: '#374C13',
          900: '#26360D',
          DEFAULT: '#6B8E23',
        },

        warning: {
          50: '#FDF9ED',
          100: '#F9ECCC',
          200: '#F5DFAA',
          300: '#EFD188',
          400: '#E9C45F',
          500: '#D4AF37',
          600: '#B8962E',
          700: '#8F7423',
          800: '#6B5719',
          900: '#483A11',
          DEFAULT: '#D4AF37',
        },

        error: {
          50: '#FBEEED',
          100: '#F5D0C7',
          200: '#EDB3A1',
          300: '#E5957B',
          400: '#DD7D5F',
          500: '#D4764E',
          600: '#B86243',
          700: '#8F4D34',
          800: '#6B3A27',
          900: '#48271A',
          DEFAULT: '#D4764E',
        },

        info: {
          50: '#E8F4FB',
          100: '#C2E2F5',
          200: '#9DD0EE',
          300: '#6DB8E5',
          400: '#42A5DD',
          500: '#1E88E5',
          600: '#1870C7',
          700: '#12589D',
          800: '#0D4275',
          900: '#082C4D',
          DEFAULT: '#1E88E5',
        },

        // Greek-inspired accent colors
        aegean: '#1E88E5',
        mediterranean: '#0277BD',
        terracotta: '#D4764E',
        'ancient-gold': '#D4AF37',
        olive: '#6B8E23',
        marble: '#F8F9FA',

        // Legacy aliases (for backwards compatibility)
        'greek-blue': '#0D7FEA',
        'greek-blue-dark': '#084F96',
        'greek-blue-light': '#75B8FF',
        'marble-white': '#F8F9FA',
      },

      fontFamily: {
        quicksand: ['Quicksand', 'sans-serif'],
        fantaisie: ['FantaisieArtistique', 'cursive'],
        sans: ['Quicksand', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['Geist Mono', 'Monaco', 'Courier New', 'monospace'],
      },

      fontSize: {
        'xs': ['0.75rem', { lineHeight: '1.4', letterSpacing: '0' }],
        'sm': ['0.875rem', { lineHeight: '1.5', letterSpacing: '0' }],
        'base': ['1rem', { lineHeight: '1.6', letterSpacing: '0' }],
        'lg': ['1.125rem', { lineHeight: '1.7', letterSpacing: '-0.01em' }],
        'xl': ['1.25rem', { lineHeight: '1.6', letterSpacing: '-0.01em' }],
        '2xl': ['1.5rem', { lineHeight: '1.4', letterSpacing: '-0.02em' }],
        '3xl': ['1.875rem', { lineHeight: '1.3', letterSpacing: '-0.02em' }],
        '4xl': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        '5xl': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
      },

      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '26': '6.5rem',
        '30': '7.5rem',
        '128': '32rem',
        '144': '36rem',
      },

      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },

      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.6s ease-out',
        'slide-in-right': 'slideInRight 0.6s ease-out',
        'slide-in-left': 'slideInLeft 0.6s ease-out',
        'scale-in': 'scaleIn 0.4s ease-out',
        'bounce-slow': 'bounce 2s infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },

      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'DEFAULT': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        'md': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
        'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
        'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        'inner': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)',
      },

      borderRadius: {
        'DEFAULT': '0.5rem',
        'lg': '0.75rem',
        'xl': '1rem',
        '2xl': '1.5rem',
      },
    },
  },
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  plugins: [require('daisyui')],
  // @ts-ignore - DaisyUI config
  daisyui: {
    themes: [
      {
        classchat: {
          'primary': '#0D7FEA',
          'primary-content': '#FFFFFF',
          'secondary': '#1E88E5',
          'secondary-content': '#FFFFFF',
          'accent': '#0277BD',
          'accent-content': '#FFFFFF',
          'neutral': '#737370',
          'neutral-content': '#FFFFFF',
          'base-100': '#FAFAF9',
          'base-200': '#F5F5F4',
          'base-300': '#E7E7E5',
          'base-content': '#1A1A19',
          'info': '#1E88E5',
          'info-content': '#FFFFFF',
          'success': '#6B8E23',
          'success-content': '#FFFFFF',
          'warning': '#D4AF37',
          'warning-content': '#1A1A19',
          'error': '#D4764E',
          'error-content': '#FFFFFF',
          '--rounded-btn': '0.5rem',
          '--rounded-box': '0.75rem',
          '--rounded-badge': '9999px',
        },
      },
    ],
    darkTheme: 'classchat',
    logs: false,
  },
} satisfies Config;

export default config;
