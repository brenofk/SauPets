import React, { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ColorBlindMode,
  ThemeColors,
  getThemeColors,
} from "../estilos/cores";

export type ThemePreference = "light" | "dark" | "system";

interface ThemeContextData {
  preference: ThemePreference;
  isDark: boolean;
  colorBlindMode: ColorBlindMode;
  highContrast: boolean;
  colors: ThemeColors;
  setPreference: (pref: ThemePreference) => void;
  setColorBlindMode: (mode: ColorBlindMode) => void;
  setHighContrast: (enabled: boolean) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = "@saupet:theme_preference";
const COLOR_BLIND_STORAGE_KEY = "@saupet:color_blind_mode";
const HIGH_CONTRAST_STORAGE_KEY = "@saupet:high_contrast";

const ThemeContext = createContext<ThemeContextData>({} as ThemeContextData);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [colorBlindMode, setColorBlindModeState] =
    useState<ColorBlindMode>("none");
  const [highContrast, setHighContrastState] = useState<boolean>(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === "light" || saved === "dark" || saved === "system") {
        setPreferenceState(saved);
      }
    });

    AsyncStorage.getItem(COLOR_BLIND_STORAGE_KEY).then((saved) => {
      if (
        saved === "none" ||
        saved === "red-green" ||
        saved === "blue-yellow"
      ) {
        setColorBlindModeState(saved);
      }
    });

    AsyncStorage.getItem(HIGH_CONTRAST_STORAGE_KEY).then((saved) => {
      if (saved === "true" || saved === "false") {
        setHighContrastState(saved === "true");
      }
    });
  }, []);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {});
  };

  const setColorBlindMode = (mode: ColorBlindMode) => {
    setColorBlindModeState(mode);
    AsyncStorage.setItem(COLOR_BLIND_STORAGE_KEY, mode).catch(() => {});
  };

  const setHighContrast = (enabled: boolean) => {
    setHighContrastState(enabled);
    AsyncStorage.setItem(HIGH_CONTRAST_STORAGE_KEY, String(enabled)).catch(
      () => {}
    );
  };

  const isDark =
    preference === "dark" ||
    (preference === "system" && systemScheme === "dark");

  const toggleTheme = () => {
    setPreference(isDark ? "light" : "dark");
  };

  const colors = getThemeColors(isDark, colorBlindMode, highContrast);

  return (
    <ThemeContext.Provider
      value={{
        preference,
        isDark,
        colorBlindMode,
        highContrast,
        colors,
        setPreference,
        setColorBlindMode,
        setHighContrast,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
