## 📚 Documentação Técnica

- 📋 **[Requisitos e Regras de Negócio](docs/requisitos.md)** — Requisitos funcionais (RF 01–07), regras de negócio (RN 01–06) e requisitos não funcionais.
- 🏗️ **[Arquitetura, ADRs e Modelagem](docs/arquitetura.md)** — Diagramas Mermaid, decisões arquiteturais (ADRs), dicionário de dados e contratos da API.
- 🌐 **Swagger UI (Local):** `http://localhost:3000/api-docs` (disponível ao rodar `npm run server`).

---

## 💻 Comandos para Rodar o Projeto

Abra terminais separados na raiz do projeto e execute:

- **Backend (API + Swagger):**
  ```bash
  npm run server
  ```
- **Frontend (Expo):**
  ```bash
  npm start
  ```
- **Banco de Dados (Prisma Studio):**
  ```bash
  npm run studio
  ```

---

## 🔐 Variáveis de Ambiente (`.env`)

Configure as variáveis abaixo no arquivo `.env` na raiz do projeto (em produção, `JWT_SECRET` e `JWT_REFRESH_SECRET` devem ter pelo menos 32 caracteres):

- `DATABASE_URL`: string de conexão do banco PostgreSQL.
- `JWT_SECRET`: segredo para assinatura do *access token* (15m).
- `JWT_REFRESH_SECRET`: segredo dedicado para assinatura do *refresh token* (7d).
- `CORS_ORIGINS`: lista de origens autorizadas separadas por vírgula (ex.: `http://localhost:8081,http://localhost:19006`).
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`: credenciais e bucket do Supabase Storage para upload de fotos.