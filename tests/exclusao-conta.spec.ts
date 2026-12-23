import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';
const APP_URL = 'http://localhost:8081/';

function gerarCpfValido(): string {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const calcDigito = (base: number[]) => {
    const soma = base.reduce((acc, num, i) => acc + num * (base.length + 1 - i), 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = calcDigito(n);
  const d2 = calcDigito([...n, d1]);
  return [...n, d1, d2].join('');
}

let emailCriado: string | null = null;
const senhaTemp = 'TesteE2E@123';

test.beforeEach(async ({ request }) => {
  const email = `exclusao.e2e.${Date.now()}@gmail.com`;
  const res = await request.post(`${API_URL}/usuarios`, {
    data: {
      nome: 'Usuario Exclusao E2E',
      cpf: gerarCpfValido(),
      email,
      telefone: '44999998888',
      senha: senhaTemp,
    },
  });

  if (!res.ok()) {
    console.error(`Falha ao criar usuário (${res.status()}):`, await res.text());
  }
  expect(res.ok()).toBeTruthy();
  emailCriado = email;
});

test.afterEach(async ({ request }) => {
  // Segurança caso o teste falhe antes de excluir pela interface
  if (!emailCriado) return;
  const email = emailCriado;
  emailCriado = null;

  const loginRes = await request.post(`${API_URL}/login`, {
    data: { email, senha: senhaTemp },
  });
  if (!loginRes.ok()) return;

  const data = await loginRes.json();
  const token = data.accessToken ?? data.token;
  if (data.id && token) {
    await request.delete(`${API_URL}/usuarios/${data.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
});

test('deve excluir a conta pela tela de configurações e impedir novo login', async ({ page, request }) => {
  const email = emailCriado!;

  // Login com a conta temporária
  await page.goto(APP_URL);
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(email);
  await page.getByRole('textbox', { name: 'Sua senha' }).fill(senhaTemp);
  await page.locator('div').filter({ hasText: /^Entrar$/ }).nth(1).click();

  // Navega para Configurações
  await page.getByText('Configurações', { exact: true }).click();
  await expect(page.getByText('Excluir conta', { exact: true })).toBeVisible();

  // Inicia exclusão e confirma no ModalFeedback
  await page.getByText('Excluir conta', { exact: true }).click();
  await expect(page.getByText('Excluir Conta', { exact: true })).toBeVisible();
  await page.getByText('Excluir', { exact: true }).click();

  // Confirma feedback de sucesso e aguarda logout automático
  await expect(page.getByText('Usuário excluído com sucesso!')).toBeVisible();
  await page.getByText('Continuar', { exact: true }).click();

  // Garante que voltou para a tela de login
  await expect(page.getByRole('textbox', { name: 'seu@email.com' })).toBeVisible();

  // Confirma via API que a conta não existe mais
  const checkLogin = await request.post(`${API_URL}/login`, {
    data: { email, senha: senhaTemp },
  });
  expect(checkLogin.ok()).toBeFalsy();
  emailCriado = null;
});