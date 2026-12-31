export const BETTER_COLORS = {
  // Crisp minimalist light canvas (UI reference aesthetic)
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceSoft: '#EEF2FA',
  surfaceTint: '#E6EDF9',
  border: '#E3E9F5',
  borderStrong: '#CFD9EC',

  // Extracted directly from the BETTER logo
  navyDeep: '#010C28',
  navy: '#010F2C',
  navyMid: '#031E5C',
  cobalt: '#003AA8',
  cobaltBright: '#155AE0',
  yellow: '#FDD51E',
  yellowBright: '#FFE45C',
  yellowSoft: '#FFF7CE',
  yellowInk: '#8A6700',

  // Typography
  ink: '#010F2C',
  inkSecondary: '#5A6A88',
  inkMuted: '#92A1BD',
  white: '#FFFFFF',
  whiteSoft: 'rgba(255, 255, 255, 0.78)',
  whiteMuted: 'rgba(255, 255, 255, 0.56)',
  whiteGlass: 'rgba(255, 255, 255, 0.14)',

  // Semantic
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
} as const;

export const BETTER_SHADOWS = {
  card: {
    shadowColor: '#010F2C',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.055,
    shadowRadius: 20,
    elevation: 4,
  },
  cardSubtle: {
    shadowColor: '#010F2C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  hero: {
    shadowColor: '#010C28',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 10,
  },
} as const;
