import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';
const APP_URL = 'http://localhost:8081/';

const TEST_EMAIL = process.env.TEST_EMAIL!;
const TEST_PASSWORD = process.env.TEST_PASSWORD!;

if (!TEST_EMAIL || !TEST_PASSWORD) {
  throw new Error('Defina TEST_EMAIL e TEST_PASSWORD no arquivo .env');
}

let nomePetCriado: string | null = null;

test.afterEach(async ({ request }) => {
  if (!nomePetCriado) return;

  const nomeParaApagar = nomePetCriado;
  nomePetCriado = null;

  const loginRes = await request.post(`${API_URL}/login`, {
    data: { email: TEST_EMAIL, senha: TEST_PASSWORD },
  });
  if (!loginRes.ok()) return;

  const loginData = await loginRes.json();
  const userId = loginData.id;
  const token = loginData.accessToken ?? loginData.token;
  if (!userId || !token) return;

  const petsRes = await request.get(`${API_URL}/pets/${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!petsRes.ok()) return;

  const pets = await petsRes.json();
  const pet = Array.isArray(pets)
    ? pets.find((p: any) => p.nome === nomeParaApagar)
    : null;

  if (pet?.id) {
    await request.delete(`${API_URL}/pets/${pet.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
});

test('deve validar campos obrigatórios e cadastrar um pet com sucesso', async ({ page }) => {
  const nomePet = `Hunter E2E ${Date.now()}`;
  nomePetCriado = nomePet;

  // Login automático
  await page.goto(APP_URL);
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(TEST_EMAIL);
  await page.getByRole('textbox', { name: 'Sua senha' }).fill(TEST_PASSWORD);
  await page.locator('div').filter({ hasText: /^Entrar$/ }).nth(1).click();

  // Abre a tela de cadastro de pet
  await page.getByText('Adicionar Pet').click();
  await expect(page.getByText('Novo Pet', { exact: true })).toBeVisible();

  // 1ª tentativa: tenta salvar vazio para validar obrigatórios
  await page.getByText('Cadastrar Pet').last().click();
  await expect(page.getByText('Campos obrigatórios')).toBeVisible();
  await page.getByText('Entendi', { exact: true }).click();

  // 2ª tentativa: preenche os campos e cadastra
  await page.getByPlaceholder('Ex: Hunter').fill(nomePet);
  await page.getByText('Cachorro', { exact: true }).click();
  await page.getByText('Macho', { exact: true }).click();
  await page.getByPlaceholder('Ex: 4,5').fill('4,5');

  await page.getByText('Cadastrar Pet').last().click();

  // Verifica feedback de sucesso e volta para o Dashboard
  await expect(page.getByText('Pet cadastrado com sucesso!')).toBeVisible();
  await page.getByText('Continuar', { exact: true }).click();

  // Recarrega o Dashboard para garantir que a lista veio do banco
  await page.reload();
  await expect(page.getByText(nomePet)).toBeVisible({ timeout: 10000 });
});