import type { ThemeId } from './types';

export interface ThemeColors {
  name: string;
  bg: string;
  surface: string;
  card: string;
  cardBorder: string;
  cardShadow: string;
  cardHoverShadow: string;
  text: string;
  textSecondary: string;
  muted: string;
  accent: string;
  accentHover: string;
  border: string;
  today: string;
  done: string;
  inputBg: string;
  toggleOn: string;
  toggleOff: string;
  kbdBg: string;
}

export const themes: Record<ThemeId, { label: string; colors: ThemeColors }> = {
  light: {
    label: '浅色',
    colors: {
      name: '浅色',
      bg: 'rgba(255,255,255,0.72)',
      surface: 'rgba(245,244,240,0.60)',
      card: 'rgba(255,255,255,0.72)',
      cardBorder: 'rgba(255,255,255,0.50)',
      cardShadow: '0 1px 3px rgba(0,0,0,0.04), 0 2px 8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.4)',
      cardHoverShadow: '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.5)',
      text: '#2c2c2c',
      textSecondary: '#6b6b6b',
      muted: '#9c9c98',
      accent: '#eef1f5',
      accentHover: '#e4e8ee',
      border: '#e8e6e0',
      today: '#e8edf2',
      done: '#d4d8de',
      inputBg: 'rgba(255,255,255,0.60)',
      toggleOn: 'rgba(147,180,210,0.70)',
      toggleOff: '#e8e6e0',
      kbdBg: 'rgba(255,255,255,0.60)',
    },
  },
  dark: {
    label: '深色',
    colors: {
      name: '深色',
      bg: 'rgba(30,30,34,0.78)',
      surface: 'rgba(40,40,46,0.70)',
      card: 'rgba(44,44,50,0.80)',
      cardBorder: 'rgba(255,255,255,0.08)',
      cardShadow: '0 1px 3px rgba(0,0,0,0.20), 0 2px 8px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.04)',
      cardHoverShadow: '0 1px 4px rgba(0,0,0,0.30), 0 4px 16px rgba(0,0,0,0.20), inset 0 1px 0 rgba(255,255,255,0.06)',
      text: '#e0e0e0',
      textSecondary: '#a0a0a4',
      muted: '#707076',
      accent: '#3a3d48',
      accentHover: '#464a56',
      border: '#3a3a40',
      today: '#2d3340',
      done: '#3a3d44',
      inputBg: 'rgba(255,255,255,0.06)',
      toggleOn: 'rgba(120,160,200,0.60)',
      toggleOff: '#4a4a52',
      kbdBg: 'rgba(255,255,255,0.08)',
    },
  },
  warm: {
    label: '米色',
    colors: {
      name: '米色',
      bg: 'rgba(250,245,238,0.75)',
      surface: 'rgba(245,238,228,0.62)',
      card: 'rgba(252,248,242,0.74)',
      cardBorder: 'rgba(220,210,195,0.50)',
      cardShadow: '0 1px 3px rgba(0,0,0,0.04), 0 2px 8px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.5)',
      cardHoverShadow: '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.6)',
      text: '#3d3028',
      textSecondary: '#6b5d52',
      muted: '#9c8e82',
      accent: '#efe5d8',
      accentHover: '#e8dcc8',
      border: '#d8cec0',
      today: '#e8ddd0',
      done: '#d8cec0',
      inputBg: 'rgba(255,250,242,0.65)',
      toggleOn: 'rgba(190,160,130,0.65)',
      toggleOff: '#d8cec0',
      kbdBg: 'rgba(255,250,242,0.60)',
    },
  },
  glass: {
    label: '玻璃',
    colors: {
      name: '玻璃',
      bg: 'rgba(255,255,255,0.38)',
      surface: 'rgba(255,255,255,0.22)',
      card: 'rgba(255,255,255,0.32)',
      cardBorder: 'rgba(255,255,255,0.35)',
      cardShadow: '0 1px 3px rgba(0,0,0,0.03), 0 2px 8px rgba(0,0,0,0.02), inset 0 1px 0 rgba(255,255,255,0.30)',
      cardHoverShadow: '0 1px 4px rgba(0,0,0,0.05), 0 4px 16px rgba(0,0,0,0.03), inset 0 1px 0 rgba(255,255,255,0.40)',
      text: '#2c2c2c',
      textSecondary: '#555555',
      muted: '#8a8a86',
      accent: 'rgba(240,240,245,0.45)',
      accentHover: 'rgba(235,235,240,0.55)',
      border: 'rgba(255,255,255,0.30)',
      today: 'rgba(200,210,225,0.40)',
      done: 'rgba(200,200,210,0.40)',
      inputBg: 'rgba(255,255,255,0.30)',
      toggleOn: 'rgba(147,180,210,0.55)',
      toggleOff: 'rgba(200,200,210,0.40)',
      kbdBg: 'rgba(255,255,255,0.30)',
    },
  },
};

export function applyTheme(themeId: ThemeId) {
  const colors = themes[themeId].colors;
  const root = document.documentElement;
  (Object.keys(colors) as (keyof ThemeColors)[]).forEach((key) => {
    root.style.setProperty(`--w-${key}`, colors[key]);
  });
  root.setAttribute('data-theme', themeId);
}

export function getThemeCSS(themeId: ThemeId): string {
  const c = themes[themeId].colors;
  return `
    --w-bg: ${c.bg};
    --w-surface: ${c.surface};
    --w-card: ${c.card};
    --w-cardBorder: ${c.cardBorder};
    --w-cardShadow: ${c.cardShadow};
    --w-cardHoverShadow: ${c.cardHoverShadow};
    --w-text: ${c.text};
    --w-textSecondary: ${c.textSecondary};
    --w-muted: ${c.muted};
    --w-accent: ${c.accent};
    --w-accentHover: ${c.accentHover};
    --w-border: ${c.border};
    --w-today: ${c.today};
    --w-done: ${c.done};
    --w-inputBg: ${c.inputBg};
    --w-toggleOn: ${c.toggleOn};
    --w-toggleOff: ${c.toggleOff};
    --w-kbdBg: ${c.kbdBg};
  `;
}
