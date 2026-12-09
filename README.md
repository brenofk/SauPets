# 🐾 SauPet

O **SauPet** é uma aplicação multiplataforma (**Android, iOS e Web**) desenvolvida com **React Native (Expo)** e **Node.js** que ajuda tutores de pets a gerenciar os documentos e a saúde dos seus animais — substituindo carteiras de vacinação físicas por uma plataforma digital prática, centralizada e sempre acessível.

---

## ✨ Funcionalidades Principais

- **Autenticação e Segurança:** Cadastro e login de tutores com política de senha forte (mínimo de 12 caracteres, maiúscula, minúscula, número e símbolo) e criptografia via `bcrypt`.
- **Painel de Monitoramento (Dashboard):** Indicadores automáticos com contagem de pets, vacinas cadastradas, doses previstas para os próximos 30 dias e vacinas atrasadas.
- **Gestão Completa de Pets (CRUD):** Cadastro, edição e exclusão de cães e gatos vinculados ao tutor, com normalização de peso decimal e exclusão em cascata.
- **Carteira de Vacinação Digital (CRUD):** Registro, edição e remoção de vacinas com seletor visual de calendário customizado (`SeletorData`) no padrão brasileiro (`DD/MM/AAAA`).
- **Menu Lateral e Perfil:** Navegação rápida com preservação de contexto, cartão informativo do tutor, modal "Sobre o SauPet", edição de perfil e exclusão de conta.
- **Documentação Interativa da API:** Interface Swagger UI integrada para visualização e teste de todos os endpoints REST.

---

## 🚀 Tecnologias Utilizadas

- **Frontend:** React Native, Expo, TypeScript, React Navigation (`@react-navigation/native-stack`), `@expo/vector-icons` (Ionicons), `react-native-svg`
- **Backend:** Node.js, Express.js, `bcrypt`, `cors`
- **Banco de Dados:** MySQL
- **ORM:** Prisma
- **Gerenciamento de Estado/Autenticação:** Context API (`AuthContext`)
- **Armazenamento Local:** AsyncStorage
- **Documentação da API:** Swagger UI (`swagger-ui-express` / OpenAPI 3.0)

---

## 📂 Estrutura do Projeto

```text
SauPets/
├─ App.tsx
├─ server.js               # Servidor Express e rotas REST da API
├─ swagger.js              # Especificação OpenAPI 3.0 para o Swagger UI
├─ prisma/
│  └─ schema.prisma        # Modelo do banco de dados (Prisma)
├─ src/
│  ├─ components/          # SeletorData, ModalFeedback, MenuLateral, etc.
│  ├─ screens/
│  │  ├─ Auth/             # Login e Cadastro
│  │  ├─ Main/             # Dashboard, Configurações e Perfil
│  │  └─ Pets/             # Cadastro de Pets e Vacinas
│  ├─ contexts/            # AuthContext (sessão global do usuário)
│  ├─ routes/              # AppRoutes.tsx (rotas públicas e privadas)
│  ├─ estilos/             # Paleta de cores centralizada (cores.ts)
│  └─ config/              # Configurações de ambiente e API_URL
├─ package.json
└─ README.md
```

---

## 🐾 Modelos de Dados

### Usuário (`Usuario`)

| Campo | Tipo | Observações |
| :--- | :--- | :--- |
| `id` | INT | PK, auto-increment |
| `nome` | VARCHAR | Nome completo do usuário (obrigatório) |
| `cpf` | VARCHAR | Único e obrigatório |
| `email` | VARCHAR | Único e obrigatório |
| `telefone` | VARCHAR | Obrigatório |
| `senha` | VARCHAR | Hash criptografado via `bcrypt` |

### Pets (`Pet`)

| Campo | Tipo | Observações |
| :--- | :--- | :--- |
| `id` | INT | PK, auto-increment |
| `nome` | VARCHAR | Obrigatório |
| `tipo` | VARCHAR | Cachorro ou Gato |
| `sexo` | VARCHAR | Opcional (`M` ou `F`) |
| `peso` | FLOAT | Opcional (padronizado em kg) |
| `foto_url` | VARCHAR | Opcional |
| `usuario_id` | INT | FK → `Usuario.id` |

### Vacinas (`Vacina`)

| Campo | Tipo | Observações |
| :--- | :--- | :--- |
| `id` | INT | PK, auto-increment |
| `pet_id` | INT | FK → `Pet.id` |
| `nome_vacina` | VARCHAR | Obrigatório |
| `data_aplicacao` | DATETIME | Obrigatório |
| `data_reforco` | DATETIME | Opcional |
| `veterinario` | VARCHAR | Opcional |

### Lembretes (`Lembrete` — Escopo Futuro)

| Campo | Tipo | Observações |
| :--- | :--- | :--- |
| `id` | INT | PK, auto-increment |
| `pet_id` | INT | FK → `Pet.id` |
| `titulo` | VARCHAR | Obrigatório |
| `descricao` | TEXT | Opcional |
| `data_hora` | DATETIME | Obrigatório |

---

## 🌐 Rotas da API e Swagger

Com o servidor backend em execução, a documentação interativa completa pode ser acessada e testada diretamente no navegador:

👉 **Swagger UI:** `http://localhost:3000/api-docs`

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `POST` | `/login` | Autenticação de usuário |
| `POST` | `/usuarios` | Cadastro de novo usuário |
| `GET` | `/usuarios/:id` | Consultar dados de um usuário por ID |
| `PUT` | `/usuarios/:id` | Atualizar dados ou senha do usuário |
| `DELETE` | `/usuarios/:id` | Excluir conta do usuário |
| `GET` | `/pets/:usuarioId` | Listar todos os pets de um usuário |
| `POST` | `/pets` | Cadastrar um novo pet |
| `PUT` | `/pets/:id` | Atualizar dados de um pet |
| `DELETE` | `/pets/:id` | Excluir um pet |
| `POST` | `/vacinas` | Cadastrar vacina para um pet |
| `GET` | `/vacinas/:usuarioId` | Listar vacinas dos pets de um usuário |
| `PUT` | `/vacinas/:id` | Atualizar registro de vacina |
| `DELETE` | `/vacinas/:id` | Excluir registro de vacina |

---

## 💻 Como Instalar e Rodar o Projeto

### 1️⃣ Clonar o repositório

```bash
git clone [https://github.com/brenofk/SauPets](https://github.com/brenofk/SauPets)
cd SauPets
```

### 2️⃣ Configurar Backend

#### 2️⃣.1️⃣ Instalar dependências do projeto

```bash
npm install
```

#### 2️⃣.2️⃣ Configurar banco de dados

Instale o MySQL e crie o banco de dados:

```sql
CREATE DATABASE saupet;
```

#### 2️⃣.3️⃣ Configure o usuário, senha e host no arquivo `.env`

```env
DATABASE_URL="mysql://usuario:senha@localhost:3306/saupet"
```

#### 2️⃣.4️⃣ Configure também `API_URL` no frontend (`src/config/config.ts`)

```typescript
export const API_URL = "http://SEU_IP_LOCAL:3000";
```

#### 2️⃣.5️⃣ Rodar migrações Prisma

```bash
npx prisma migrate dev --name init
```

#### 2️⃣.6️⃣ Rodar backend e acessar o Swagger

```bash
node server.js
```

Acesse `http://localhost:3000/api-docs` no navegador para visualizar e testar as rotas via Swagger UI.

### 3️⃣ Configurar Frontend

#### 3️⃣.1️⃣ Instalar dependências do Expo

```bash
npx expo install @expo/vector-icons react-native-svg
```

#### 3️⃣.2️⃣ Rodar frontend

```bash
npm start
```