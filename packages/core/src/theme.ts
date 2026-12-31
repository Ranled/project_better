export const APP_BRAND = {
  name: 'PROJECT BETTER',
  displayName: 'Project Better',
  author: 'Raian Lee D. Vallejo',
  attribution: 'by Raian Lee D. Vallejo',
  fullTitle: 'PROJECT BETTER by Raian Lee D. Vallejo',
  tagline: '1% better, every single day.',
  version: '1.0.0',
} as const;

export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  amber: string;
  amberSoft: string;
  danger: string;
  dangerSoft: string;
  rest: string;
  restSoft: string;
  heatmap: [string, string, string, string, string];
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F7F4EE',
  surface: '#FFFDF9',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#EFEAE0',
  border: '#E5DDD0',
  borderStrong: '#D2C7B6',
  text: '#1C1917',
  textSecondary: '#575049',
  textMuted: '#8A8177',
  accent: '#1F6E55',
  accentSoft: '#E3F1EC',
  accentText: '#FFFFFF',
  amber: '#C47D2B',
  amberSoft: '#FBF1E3',
  danger: '#B8473D',
  dangerSoft: '#FAEAE8',
  rest: '#5A6E82',
  restSoft: '#EAF0F5',
  heatmap: ['#ECE6DB', '#C8E1D6', '#8FC4AE', '#4E9A7D', '#1F6E55'],
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#141311',
  surface: '#1D1B18',
  surfaceElevated: '#26231F',
  surfaceMuted: '#2B2722',
  border: '#322E28',
  borderStrong: '#464038',
  text: '#F5F1E8',
  textSecondary: '#BDB5AA',
  textMuted: '#888076',
  accent: '#41A882',
  accentSoft: '#19352B',
  accentText: '#0E1411',
  amber: '#E4A451',
  amberSoft: '#352715',
  danger: '#E07268',
  dangerSoft: '#381E1C',
  rest: '#88A6C4',
  restSoft: '#1D2935',
  heatmap: ['#25221E', '#1C3B2F', '#265E49', '#338466', '#41A882'],
};

export function getThemePalette(mode: 'light' | 'dark'): ThemePalette {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}

export const PILLAR_SWATCHES = [
  '#1F6E55', // Deep Emerald (Health & Body)
  '#3B6988', // Slate Indigo (Mind & Focus)
  '#B86B2B', // Warm Ochre (Craft & Career)
  '#A6535E', // Terracotta Rose (Relationships)
  '#6E5A8A', // Muted Plum (Character & Growth)
  '#5A7A42', // Olive Sage
  '#8B6240', // Warm Umber
  '#2D7B7B', // Deep Teal
] as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADII = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;
