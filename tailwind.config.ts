import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary, #0053DB)',
        'on-primary': 'var(--color-on-primary, #FFFFFF)',
        'primary-container': 'var(--color-primary-container, #DBEAFE)',
        'on-primary-container': 'var(--color-on-primary-container, #00174B)',
        secondary: 'var(--color-secondary, #006591)',
        'on-secondary': '#FFFFFF',
        surface: 'var(--color-surface, #FFFFFF)',
        'surface-container-low': 'var(--color-surface-container-low, #F5F9FF)',
        'surface-container': 'var(--color-surface-container, #EEF4FF)',
        'surface-container-high': 'var(--color-surface-container-high, #DBEAFE)',
        'surface-container-highest': 'var(--color-surface-container-highest, #C7DCFF)',
        'on-surface': '#0F172A',
        'on-surface-variant': '#334155',
        outline: '#475569',
        'outline-variant': '#CBD5E1',
        error: '#BA1A1A',
        'on-error': '#FFFFFF',
      },
      borderRadius: {
        sm: 'var(--radius-sm, 4px)',
        DEFAULT: 'var(--radius-default, 6px)',
        md: 'var(--radius-md, 12px)',
        lg: 'var(--radius-lg, 16px)',
        xl: 'var(--radius-xl, 24px)',
        full: '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        section: '64px',
        'section-lg': '96px',
        'page-margin': '24px',
      },
      fontFamily: {
        display: ['var(--font-display, "Red Hat Text")', 'sans-serif'],
        headline: ['var(--font-display, "Red Hat Text")', 'sans-serif'],
        title: ['var(--font-body, "Instrument Sans")', 'sans-serif'],
        body: ['var(--font-body, "Instrument Sans")', 'sans-serif'],
        label: ['"Spline Sans Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['72px', { lineHeight: '78px', letterSpacing: '-1.5px', fontWeight: '700' }],
        'display-lg-mobile': ['32px', { lineHeight: '38px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'display-md': ['48px', { lineHeight: '54px', letterSpacing: '-0.75px', fontWeight: '700' }],
        'display-md-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.5px', fontWeight: '700' }],
        'headline-lg-mobile': ['24px', { lineHeight: '30px', letterSpacing: '-0.25px', fontWeight: '700' }],
        'headline-md': ['24px', { lineHeight: '30px', letterSpacing: '0px', fontWeight: '600' }],
        'title-lg': ['20px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '600' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.25px', fontWeight: '600' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.5px', fontWeight: '500' }],
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '300ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
  plugins: [forms],
};

export default config;
