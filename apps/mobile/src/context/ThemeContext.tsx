import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { getThemePalette, type ThemePalette, type ThemePreference } from '@project-better/core';

export interface AppTheme {
  colors: ThemePalette;
  isDark: boolean;
  fonts: {
    serif: string;
    sans: string;
    mono: string;
  };
}

const ThemeContext = createContext<AppTheme>({
  colors: getThemePalette('light'),
  isDark: false,
  fonts: {
    serif: Platform.select({ android: 'serif', ios: 'Georgia', default: 'serif' }),
    sans: Platform.select({ android: 'sans-serif', ios: 'System', default: 'System' }),
    mono: Platform.select({ android: 'monospace', ios: 'Menlo', default: 'monospace' }),
  },
});

interface ThemeProviderProps {
  preference: ThemePreference;
  children: React.ReactNode;
}

export function ThemeProvider({ preference, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const resolvedMode: 'light' | 'dark' =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo<AppTheme>(() => {
    const colors = getThemePalette(resolvedMode);
    return {
      colors,
      isDark: resolvedMode === 'dark',
      fonts: {
        serif: Platform.select({ android: 'serif', ios: 'Georgia', default: 'serif' }),
        sans: Platform.select({ android: 'sans-serif', ios: 'System', default: 'System' }),
        mono: Platform.select({ android: 'monospace', ios: 'Menlo', default: 'monospace' }),
      },
    };
  }, [resolvedMode]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(value.colors.bg).catch(() => {});
  }, [value.colors.bg]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}
