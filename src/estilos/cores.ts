// src/estilos/cores.ts
export const COLORS = {
  bg: "#F7F9FC",
  surface: "#FFFFFF",
  border: "#E2E8F0",
  primary: "#1B7A4E",
  primaryLight: "#E8F5EE",
  textPrimary: "#1E293B",
  textSecondary: "#64748B",
  danger: "#DC2626",
  dangerLight: "#FEE2E2",
  warning: "#D97706",
  warningLight: "#FEF3C7",
  info: "#2563EB",
  infoLight: "#DBEAFE",
};

export type ThemeColors = typeof COLORS;

export type ColorBlindMode = "none" | "red-green" | "blue-yellow";

export const COLORS_LIGHT: ThemeColors = {
  ...COLORS,
};

export const COLORS_DARK: ThemeColors = {
  bg: "#0F172A",
  surface: "#1E293B",
  border: "#334155",
  primary: "#22A06B",       // verde levemente mais vivo para dar contraste no escuro
  primaryLight: "#123225",  // fundo sutil esverdeado
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  danger: "#F87171",
  dangerLight: "#3B1818",
  warning: "#FBBF24",
  warningLight: "#3B2A12",
  info: "#60A5FA",
  infoLight: "#172A46",
};

type SemanticColors = Pick<
  ThemeColors,
  | "primary"
  | "primaryLight"
  | "danger"
  | "dangerLight"
  | "warning"
  | "warningLight"
  | "info"
  | "infoLight"
>;

const PALETA_RED_GREEN_LIGHT: SemanticColors = {
  primary: "#0066CC",
  primaryLight: "#E6F0FA",
  danger: "#C2410C",
  dangerLight: "#FFEDD5",
  warning: "#7E22CE",
  warningLight: "#F3E8FF",
  info: "#0284C7",
  infoLight: "#E0F2FE",
};

const PALETA_RED_GREEN_DARK: SemanticColors = {
  primary: "#2563EB",
  primaryLight: "#172554",
  danger: "#EA580C",
  dangerLight: "#431407",
  warning: "#C084FC",
  warningLight: "#2E1065",
  info: "#38BDF8",
  infoLight: "#0C4A6E",
};

const PALETA_BLUE_YELLOW_LIGHT: SemanticColors = {
  primary: "#0F766E",
  primaryLight: "#CCFBF1",
  danger: "#BE123C",
  dangerLight: "#FFE4E6",
  warning: "#C2410C",
  warningLight: "#FFEDD5",
  info: "#0E7490",
  infoLight: "#CFFAFE",
};

const PALETA_BLUE_YELLOW_DARK: SemanticColors = {
  primary: "#0D9488",
  primaryLight: "#134E4A",
  danger: "#E11D48",
  dangerLight: "#4C0519",
  warning: "#FB923C",
  warningLight: "#431407",
  info: "#22D3EE",
  infoLight: "#164E63",
};

/**
 * Combina o tema (claro/escuro) com o modo de acessibilidade para daltonismo.
 */
export function getThemeColors(
  isDark: boolean,
  colorBlindMode: ColorBlindMode
): ThemeColors {
  const base = isDark ? COLORS_DARK : COLORS_LIGHT;

  if (colorBlindMode === "red-green") {
    return {
      ...base,
      ...(isDark ? PALETA_RED_GREEN_DARK : PALETA_RED_GREEN_LIGHT),
    };
  }

  if (colorBlindMode === "blue-yellow") {
    return {
      ...base,
      ...(isDark ? PALETA_BLUE_YELLOW_DARK : PALETA_BLUE_YELLOW_LIGHT),
    };
  }

  return base;
}

// Mantido para compatibilidade com telas que ainda importam `cores`
export const cores = {
  fundoPrincipal: COLORS.bg,
  fundoSecundario: COLORS.primaryLight,
  fundoCard: COLORS.surface,
  verdePrincipal: COLORS.primary,
  verdeEscuro: COLORS.textPrimary,
  textoBase: COLORS.textPrimary,
  textoSecundario: COLORS.textSecondary,
  branco: COLORS.surface,
  erro: COLORS.danger,
  borda: COLORS.border,
};