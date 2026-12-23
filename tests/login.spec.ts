import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';
const APP_URL = 'http://localhost:8081/';
const SENHA_TESTE = 'Toddynho002#';

function gerarCpfValido(): string {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const calcDigito = (base: number[]) => {
    const soma = base.reduce((acc, num, i) => acc + num * (base.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  n.push(calcDigito(n));
  n.push(calcDigito(n));
  return n.join('');
}

let emailCriado: string | null = null;
let userIdCriado: number | null = null;

test.beforeEach(async ({ request }, testInfo) => {
  const email = `login.teste.${Date.now()}.${testInfo.workerIndex}.${Math.floor(Math.random() * 1000)}@gmail.com`;
  const cpf = gerarCpfValido();

  const res = await request.post(`${API_URL}/usuarios`, {
    data: {
      nome: 'Teste Login Playwright',
      cpf,
      email,
      telefone: '5545999991234',
      senha: SENHA_TESTE,
    },
  });

  if (!res.ok()) {
    console.error(`Falha ao criar usuário (${res.status()}):`, await res.text());
  }
  expect(res.ok()).toBeTruthy();

  const data = await res.json();
  emailCriado = email;
  userIdCriado = data.id ?? null;
});

test.afterEach(async ({ request }) => {
  if (!emailCriado) return;

  const loginRes = await request.post(`${API_URL}/login`, {
    data: { email: emailCriado, senha: SENHA_TESTE },
  });

  if (loginRes.ok()) {
    const loginData = await loginRes.json();
    const id = userIdCriado ?? loginData.id;
    const token = loginData.accessToken ?? loginData.token;

    if (id && token) {
      await request.delete(`${API_URL}/usuarios/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }

  emailCriado = null;
  userIdCriado = null;
});

test('deve barrar senha incorreta, fazer login com sucesso e sair', async ({ page }) => {
  await page.goto(APP_URL);

  // 1ª tentativa: senha incorreta
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(emailCriado!);
  await page.getByRole('textbox', { name: 'Sua senha' }).fill('Toddynho002!');
  await page.locator('div').filter({ hasText: /^Entrar$/ }).nth(1).click();

  await expect(page.getByText(/incorret|inválid|erro/i)).toBeVisible();

  // 2ª tentativa: senha correta
  await page.getByRole('textbox', { name: 'Sua senha' }).fill(SENHA_TESTE);
  await page.locator('div').filter({ hasText: /^Entrar$/ }).nth(1).click();

  // Verifica que entrou e depois encerra a sessão
  const botaoSair = page.getByText(/Sair/i);
  await expect(botaoSair).toBeVisible();
  await botaoSair.click();

  await expect(page.getByRole('textbox', { name: 'seu@email.com' })).toBeVisible();
});