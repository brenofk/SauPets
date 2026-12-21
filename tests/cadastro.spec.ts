import { test, expect } from '@playwright/test';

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

test('deve validar CPF inválido e depois cadastrar novo usuário com sucesso', async ({ page }) => {
  const emailUnico = `teste.${Date.now()}@gmail.com`;
  const cpfValido = gerarCpfValido();

  await page.goto('http://localhost:8081/');
  await page.getByText('Cadastre-se').click();

  await page.getByRole('textbox', { name: 'Seu nome completo' }).fill('Teste Playwright');
  await page.getByRole('textbox', { name: '-00' }).fill('00143288831'); // CPF inválido
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(emailUnico);
  await page.getByRole('textbox', { name: '(55) 44' }).fill('5545999991234');
  await page.getByRole('textbox', { name: 'Crie uma senha (mín. 12' }).fill('Toddynho002#');
  await page.getByRole('textbox', { name: 'Confirme sua senha' }).fill('Toddynho002#');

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