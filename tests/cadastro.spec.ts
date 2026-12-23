import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';
const SENHA_TESTE = 'Toddynho002#';

// Gera um CPF válido aleatório para o teste poder rodar várias vezes sem conflito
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

test.afterEach(async ({ request }) => {
  if (!emailCriado) return;

  const email = emailCriado;
  emailCriado = null;

  // Faz login para obter o ID e o accessToken do usuário criado no teste
  const loginRes = await request.post(`${API_URL}/login`, {
    data: { email, senha: SENHA_TESTE },
  });

  // Se o usuário nem chegou a ser criado, não há o que limpar
  if (!loginRes.ok()) return;

  const loginData = await loginRes.json();
  const userId = loginData.id;
  const accessToken = loginData.accessToken ?? loginData.token;

  if (userId && accessToken) {
    const deleteRes = await request.delete(`${API_URL}/usuarios/${userId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(deleteRes.ok()).toBeTruthy();
  }
});

test('deve validar CPF inválido e depois cadastrar novo usuário com sucesso', async ({ page }) => {
  const emailUnico = `teste.${Date.now()}@gmail.com`;
  const cpfValido = gerarCpfValido();
  emailCriado = emailUnico;

  await page.goto('http://localhost:8081/');
  await page.getByText('Cadastre-se').click();

  await page.getByRole('textbox', { name: 'Seu nome completo' }).fill('Teste Playwright');
  await page.getByRole('textbox', { name: '-00' }).fill('00143288831'); // CPF inválido
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(emailUnico);
  await page.getByRole('textbox', { name: '(55) 44' }).fill('5545999991234');
  await page.getByRole('textbox', { name: 'Crie uma senha (mín. 12' }).fill(SENHA_TESTE);
  await page.getByRole('textbox', { name: 'Confirme sua senha' }).fill(SENHA_TESTE);

  // 1ª tentativa: deve barrar o CPF inválido
  await page.locator('div').filter({ hasText: /^Criar Conta$/ }).nth(1).click();
  await expect(page.getByText(/CPF inválido/i)).toBeVisible();

  // 2ª tentativa: corrige o CPF e cadastra
  await page.getByRole('textbox', { name: '-00' }).fill(cpfValido);
  await page.locator('div').filter({ hasText: /^Criar Conta$/ }).nth(1).click();

  // Verifica que o modal de sucesso apareceu e fecha clicando em Continuar
  await expect(page.getByText('Continuar')).toBeVisible();
  await page.getByText('Continuar').click();
});