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