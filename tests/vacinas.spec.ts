import { test, expect } from '@playwright/test';

const API_URL = 'http://localhost:3000';
const APP_URL = 'http://localhost:8081/';

const TEST_EMAIL = process.env.TEST_EMAIL!;
const TEST_PASSWORD = process.env.TEST_PASSWORD!;

if (!TEST_EMAIL || !TEST_PASSWORD) {
  throw new Error('Defina TEST_EMAIL e TEST_PASSWORD no arquivo .env');
}

let petCriadoId: number | null = null;
let petCriadoNome: string | null = null;
let authToken: string | null = null;

test.beforeEach(async ({ request }) => {
  const loginRes = await request.post(`${API_URL}/login`, {
    data: { email: TEST_EMAIL, senha: TEST_PASSWORD },
  });
  if (!loginRes.ok()) {
    console.error(`Falha no login (${loginRes.status()}):`, await loginRes.text());
  }
  expect(loginRes.ok()).toBeTruthy();

  const loginData = await loginRes.json();
  const userId = loginData.id;
  const token = loginData.accessToken ?? loginData.token;
  authToken = token;

  const nomePet = `Pet Vacina E2E ${Date.now()}`;
  const petRes = await request.post(`${API_URL}/pets`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      nome: nomePet,
      tipo: 'Cachorro',
      sexo: 'M',
      peso: 5,
      usuarioId: userId,
    },
  });
  expect(petRes.ok()).toBeTruthy();
  const petData = await petRes.json();

  petCriadoId = petData.id ?? null;
  petCriadoNome = nomePet;
});

test.afterEach(async ({ request }) => {
  if (!petCriadoId || !authToken) return;

  const idParaApagar = petCriadoId;
  const token = authToken;
  petCriadoId = null;
  petCriadoNome = null;
  authToken = null;

  await request.delete(`${API_URL}/pets/${idParaApagar}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
});

test('deve validar campos obrigatórios e cadastrar uma vacina com sucesso', async ({ page }) => {
  const nomeVacina = `Antirrábica E2E ${Date.now()}`;

  // Login automático
  await page.goto(APP_URL);
  await page.getByRole('textbox', { name: 'seu@email.com' }).fill(TEST_EMAIL);
  await page.getByRole('textbox', { name: 'Sua senha' }).fill(TEST_PASSWORD);
  await page.locator('div').filter({ hasText: /^Entrar$/ }).nth(1).click();

  // Abre a tela de cadastro de vacina
  await page.getByText('Adicionar Vacina').click();
  await expect(page.getByText('Registre a aplicação e o reforço do pet')).toBeVisible();

  // 1ª tentativa: valida mensagens de erro inline
  await page.getByText('Salvar Vacina', { exact: true }).click();
  await expect(page.getByText('Selecione um pet.', { exact: true })).toBeVisible();
  await expect(page.getByText('Informe o nome da vacina.')).toBeVisible();
  await expect(page.getByText('Informe a data de aplicação.')).toBeVisible();

  // Seleciona o pet criado no beforeEach
  await page.getByText('Selecione um pet...').click();
  await expect(page.getByText('Selecionar Pet', { exact: true })).toBeVisible();
  await page.getByText(petCriadoNome!, { exact: true }).last().click();

  // Preenche nome da vacina e veterinário
  await page.getByPlaceholder('Ex: Antirrábica').fill(nomeVacina);
  await page.getByPlaceholder('Ex: Dr. Carlos').fill('Dr. Teste');

  // Abre o modal do SeletorData e escolhe "Hoje" -> "Confirmar"
  await page.getByText('Selecionar data', { exact: true }).first().click();
  await page.getByText('Hoje', { exact: true }).click();
  await page.getByText('Confirmar', { exact: true }).click();

  // Salva a vacina
  await page.getByText('Salvar Vacina', { exact: true }).click();

  // Confirma feedback de sucesso
  await expect(page.getByText('Vacina criada com sucesso!')).toBeVisible();
  await page.getByText('Continuar', { exact: true }).click();

  // Recarrega o Dashboard para garantir que veio do banco
  await page.reload();
  await expect(page.getByText(nomeVacina)).toBeVisible({ timeout: 10000 });
});