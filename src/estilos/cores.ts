// src/estilos/cores.tsx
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