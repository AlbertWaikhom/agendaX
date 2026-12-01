import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeMode } from '../types';
import { ThemePalettes, ThemeColors } from '../constants/theme';
import { darkTheme, lightTheme, SemanticTheme } from '../theme';
import { SettingsRepository } from '../database/repositories/settingsRepository';
import { Storage, STORAGE_KEYS } from '../storage/asyncStorage';

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedMode: 'light' | 'dark';
  colors: ThemeColors;
  semantic: SemanticTheme;
  setTheme: (newTheme: ThemeMode) => Promise<void>;
  toggleLightDark: () => Promise<void>;
  isDark: boolean;
}

const VALID_MODES: ThemeMode[] = ['light', 'dark', 'system', 'cyber', 'sunset'];

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState<ThemeMode>('light');

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const sqliteSettings = await SettingsRepository.getSettings();
        if (sqliteSettings?.theme && VALID_MODES.includes(sqliteSettings.theme)) {
          setThemeState(sqliteSettings.theme);
          return;
        }

        const savedSettings = await Storage.getItem<any>(STORAGE_KEYS.SETTINGS, null);
        if (savedSettings?.theme && VALID_MODES.includes(savedSettings.theme)) {
          setThemeState(savedSettings.theme as ThemeMode);
        }
      } catch (err) {
        console.warn('[ThemeContext] Failed to load theme:', err);
      }
    };
    loadTheme();
  }, []);

  const setTheme = async (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    try {
      await SettingsRepository.updateSettings({ theme: newTheme });
      const currentSettings = (await Storage.getItem<any>(STORAGE_KEYS.SETTINGS, {})) || {};
      await Storage.setItem(STORAGE_KEYS.SETTINGS, {
        ...currentSettings,
        theme: newTheme,
      });
    } catch (err) {
      console.warn('[ThemeContext] Failed to persist theme:', err);
    }
  };

  const resolvedPaletteKey: Exclude<ThemeMode, 'system'> = useMemo(() => {
    if (theme === 'system') {
      return systemScheme === 'dark' ? 'dark' : 'light';
    }
    return theme;
  }, [systemScheme, theme]);

  const isDark = resolvedPaletteKey !== 'light';
  const resolvedMode: 'light' | 'dark' = isDark ? 'dark' : 'light';
  const colors = ThemePalettes[resolvedPaletteKey] || ThemePalettes.light;
  const semantic = isDark ? darkTheme : lightTheme;

  const toggleLightDark = async () => {
    await setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedMode, colors, semantic, setTheme, toggleLightDark, isDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'light',
      resolvedMode: 'light',
      colors: ThemePalettes.light,
      semantic: lightTheme,
      setTheme: async () => {},
      toggleLightDark: async () => {},
      isDark: false,
    };
  }
  return context;
};
