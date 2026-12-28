// src/utils/validacoes.ts
import { COLORS, ThemeColors } from "../estilos/cores";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const TAMANHO_MAX_IMAGEM_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Valida formato básico de e-mail.
 */
export function validarEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Valida telefone contendo entre 10 e 13 dígitos numéricos.
 */
export function validarTelefone(telefone: string): boolean {
  const digitos = telefone.replace(/\D/g, "");
  return digitos.length >= 10 && digitos.length <= 13;
}

/**
 * Valida CPF verificando 11 dígitos e os dois dígitos verificadores.
 */
export function validarCpf(cpf: string): boolean {
  const digitos = cpf.replace(/\D/g, "");
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) soma += Number(digitos[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) soma += Number(digitos[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(digitos[10]);
}

/**
 * Avalia os 5 requisitos de senha forte e retorna progresso, cor e rótulo.
 */
export function avaliarForcaSenha(
  senha: string,
  colors: ThemeColors = COLORS
) {
  const coresForca = {
    fraca: colors.danger,
    media: colors.warning,
    forte: colors.primary,
  };

  const requisitos = [
    { texto: "Mínimo de 12 caracteres", valido: senha.length >= 12 },
    { texto: "1 letra maiúscula", valido: /[A-Z]/.test(senha) },
    { texto: "1 letra minúscula", valido: /[a-z]/.test(senha) },
    { texto: "1 número", valido: /\d/.test(senha) },
    {
      texto: "1 símbolo (qualquer caractere especial)",
      valido: /[^A-Za-z0-9\s]/.test(senha),
    },
  ];

  const cumpridos = requisitos.filter((r) => r.valido).length;

  let nivel: "fraca" | "media" | "forte" = "fraca";
  let label = "Senha fraca";

  if (cumpridos === requisitos.length) {
    nivel = "forte";
    label = "Senha forte";
  } else if (cumpridos >= 3) {
    nivel = "media";
    label = "Senha média";
  }

  return {
    requisitos,
    valido: cumpridos === requisitos.length,
    cor: coresForca[nivel],
    label,
    progresso: (cumpridos / requisitos.length) * 100,
  };
}

/**
 * Verifica se a data de reforço (YYYY-MM-DD) é igual ou posterior à data de aplicação.
 */
export function validarOrdemDatasVacina(
  dataAplicacao: string,
  dataReforco: string
): boolean {
  const apl = dataAplicacao.trim().slice(0, 10);
  const ref = dataReforco.trim().slice(0, 10);
  if (!ref) return true;
  if (!apl) return false;
  return ref >= apl;
}
