import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS_LIGHT, COLORS_DARK, ThemeColors } from '../estilos/cores';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextData {
  preference: ThemePreference;
  isDark: boolean;
  colors: ThemeColors;
  setPreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = '@saupet:theme_preference';

const ThemeContext = createContext<ThemeContextData>({} as ThemeContextData);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setPreferenceState(saved);
      }
    });
  }, []);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {});
  };

  const isDark =
    preference === 'dark' || (preference === 'system' && systemScheme === 'dark');

  const toggleTheme = () => {
    setPreference(isDark ? 'light' : 'dark');
  };

  const colors = isDark ? COLORS_DARK : COLORS_LIGHT;

  return (
    <ThemeContext.Provider
      value={{ preference, isDark, colors, setPreference, toggleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);