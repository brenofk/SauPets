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
  colors: ThemeColors;
  setPreference: (pref: ThemePreference) => void;
  setColorBlindMode: (mode: ColorBlindMode) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = "@saupet:theme_preference";
const COLOR_BLIND_STORAGE_KEY = "@saupet:color_blind_mode";

const ThemeContext = createContext<ThemeContextData>({} as ThemeContextData);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [colorBlindMode, setColorBlindModeState] =
    useState<ColorBlindMode>("none");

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
  }, []);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {});
  };

  const setColorBlindMode = (mode: ColorBlindMode) => {
    setColorBlindModeState(mode);
    AsyncStorage.setItem(COLOR_BLIND_STORAGE_KEY, mode).catch(() => {});
  };

  const isDark =
    preference === "dark" ||
    (preference === "system" && systemScheme === "dark");

  const toggleTheme = () => {
    setPreference(isDark ? "light" : "dark");
  };

  const colors = getThemeColors(isDark, colorBlindMode);

  return (
    <ThemeContext.Provider
      value={{
        preference,
        isDark,
        colorBlindMode,
        colors,
        setPreference,
        setColorBlindMode,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
