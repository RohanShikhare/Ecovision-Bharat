export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: '#F7F5EF',
        subtle: '#F0EEE6',
        edge: '#E3E0D5',
        ink: '#14231C',
        muted: '#5C6B63',
        forest: {
          DEFAULT: '#0E3B2C',
          hover: '#0A2E22',
          tint: '#E4F0E9',
        },
        leaf: '#2F9E62',
        lime: '#C6F36B',
        // Compatibility scales mapped to the Forest & Paper system for Phase 2 migration
        primary: {
          50: '#E4F0E9',
          100: '#CFE5D8',
          200: '#A8D0B9',
          300: '#76B593',
          400: '#2F9E62',
          500: '#1D7C4B',
          600: '#0E3B2C',
          700: '#0A2E22',
          800: '#08251B',
          900: '#051A13',
        },
        accent: {
          50: '#E4F0E9',
          100: '#CFE5D8',
          200: '#A8D0B9',
          300: '#76B593',
          400: '#2F9E62',
          500: '#1D7C4B',
          600: '#0E3B2C',
          700: '#0A2E22',
          800: '#08251B',
          900: '#051A13',
        },
        dark: {
          50: '#F7F5EF',
          100: '#F0EEE6',
          200: '#E3E0D5',
          300: '#CBC7B8',
          400: '#8F9B93',
          500: '#5C6B63',
          600: '#47554E',
          700: '#33423B',
          800: '#1F3027',
          900: '#14231C',
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(20, 35, 28, 0.04), 0 8px 24px -12px rgba(20, 35, 28, 0.12)',
        card: '0 1px 2px rgba(20, 35, 28, 0.05), 0 4px 16px -8px rgba(20, 35, 28, 0.08)',
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #0E3B2C 0%, #19533F 100%)',
        'gradient-accent': 'linear-gradient(135deg, #2F9E62 0%, #0E3B2C 100%)',
      },
      transitionDuration: {
        150: '150ms',
        200: '200ms',
        250: '250ms',
      },
    },
  },
  plugins: [],
};
