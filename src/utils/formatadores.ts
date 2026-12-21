// src/utils/formatadores.ts

/**
 * Filtra a entrada de peso para permitir apenas dígitos e um único separador decimal (',' ou '.').
 */
export function filtrarPesoDecimal(texto: string): string {
  const limpo = texto.replace(/[^0-9.,]/g, "");
  let encontrouSeparador = false;
  return limpo
    .split("")
    .filter((char) => {
      if (char === "," || char === ".") {
        if (encontrouSeparador) return false;
        encontrouSeparador = true;
      }
      return true;
    })
    .join("");
}

/**
 * Formata dígitos de telefone no padrão progressivo (55) 44 444332211 (até 13 dígitos).
 */
export function formatarTelefoneDdi(valor: string): string {
  const digitos = valor.replace(/\D/g, "").slice(0, 13);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 4) {
    return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  }
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 4)} ${digitos.slice(4)}`;
}
