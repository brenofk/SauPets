Aconteceu porque o documento tem blocos de código internos (````mermaid` e ````text`), e eles fecharam o bloco externo antes da hora.

Usando **4 crases** no bloco externo abaixo, você consegue copiar tudo de uma vez sem quebrar:

```markdown
# 🏗️ Arquitetura, Modelagem de Dados e ADRs — SauPet

Este documento detalha a arquitetura técnica, as decisões arquiteturais (ADRs), a modelagem relacional e os contratos da API REST do **SauPet**.

---

## 1. Visão Geral da Arquitetura

O **SauPet** adota uma arquitetura cliente-servidor desacoplada, onde um único frontend em **React Native + Expo** atende dispositivos móveis (Android/iOS) e navegadores Web, comunicando-se via HTTP/JSON autenticado com uma API REST em **Node.js + Express + Prisma**.

```mermaid
flowchart LR
    subgraph Client ["Frontend Multiplataforma (Expo / React Native)"]
        UI["Telas & LayoutPrincipal"]
        CTX["AuthContext (JWT + AsyncStorage)"]
        UI --> CTX
    end

    subgraph Server ["Backend API (Node.js + Express)"]
        AUTH["Middleware JWT & Rate Limit"]
        ROUTES["Rotas REST (/usuarios, /pets, /vacinas)"]
        SWAGGER["Swagger UI (/api-docs)"]
        AUTH --> ROUTES
    end

    subgraph Data ["Persistência"]
        PRISMA["Prisma ORM"]
        DB[("MySQL / SQLite")]
        PRISMA --> DB
    end

    CTX -- "HTTPS / JSON (Bearer Token)" --> AUTH
    ROUTES --> PRISMA
```

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Ferramenta |
| :--- | :--- |
| **Frontend Multiplataforma** | React Native com Expo (Android, iOS e React Native Web) |
| **Linguagem** | TypeScript / JavaScript (ES6+) |
| **Navegação** | React Navigation (`@react-navigation/native-stack`) |
| **Ícones e Gráficos Vetoriais** | `@expo/vector-icons` (`Ionicons` / `Feather`) e `react-native-svg` |
| **Backend e API REST** | Node.js, Express, JWT (`jsonwebtoken`), `bcrypt`, `express-rate-limit` |
| **Banco de Dados e ORM** | Prisma ORM (`@prisma/client`) com banco relacional (MySQL / SQLite) |
| **Testes Automatizados (E2E)** | Playwright (`@playwright/test`) com TypeScript para fluxos Web |
| **Documentação** | Markdown (`docs/`), LaTeX e Swagger UI (`/api-docs`) |

---

## 3. Estrutura de Diretórios

```text
SauPets/
├─ App.tsx
├─ server.js               # Servidor Express, middlewares JWT, rate limit e rotas REST
├─ swagger.js              # Especificação OpenAPI 3.0 para o Swagger UI
├─ playwright.config.ts    # Configuração dos testes E2E (Playwright)
├─ prisma/
│  └─ schema.prisma        # Modelagem das entidades e relacionamentos
├─ tests/
│  └─ cadastro.spec.ts     # Teste E2E de cadastro e validação de CPF
├─ docs/
│  ├─ requisitos.md        # Requisitos funcionais, não funcionais e regras de negócio
│  └─ arquitetura.md       # Arquitetura, ADRs, DER e contratos da API
├─ src/
│  ├─ components/          # LayoutPrincipal, MenuLateral, SeletorData, ModalFeedback
│  ├─ screens/
│  │  ├─ Auth/             # Login e Cadastro
│  │  ├─ Main/             # Dashboard, TelaConfiguracao e TelaAlterarInfoUser
│  │  └─ Pets/             # TelaCadastroPet e TelaCadastroVacinas
│  ├─ contexts/            # AuthContext (sessão global, JWT e wrapper authFetch)
│  ├─ routes/              # AppRoutes.tsx (pilhas pública e privada)
│  ├─ estilos/             # Paleta de cores centralizada (cores.ts)
│  └─ config/              # Configurações de ambiente e API_URL (config.ts)
├─ package.json
└─ README.md
```

---

## 4. Decisões Arquiteturais (ADRs)

### ADR 01 — Criação de Calendário Customizado (`SeletorData.tsx`)
- **Contexto:** Os seletores nativos de data (`DateTimePicker` no mobile e `<input type="date">` na Web) apresentavam comportamentos e aparências distintos em cada plataforma, além de não seguirem a paleta verde do aplicativo.
- **Decisão:** Desenvolver um modal de calendário próprio em React Native com navegação por mês e ano, botões rápidos (*Hoje*, *Limpar*) e conversão automática entre `DD/MM/AAAA` e `AAAA-MM-DD`.
- **Consequência:** Interface 100% uniforme em Android, iOS e Web e eliminação de erros de formatação de data enviados à API.

### ADR 02 — Substituição de Pickers Nativos por Botões Segmentados e Modais Customizados
- **Contexto:** Na seleção de espécie (*Cachorro/Gato*), sexo (*Macho/Fêmea*) e escolha do pet no cadastro de vacinas, o componente nativo `@react-native-picker/picker` renderizava caixas cinzas pouco intuitivas na Web.
- **Decisão:** Adotar botões segmentados com ícones para escolhas binárias e um modal customizado com ícone da espécie, destaque do item selecionado e busca rápida para seleção de pets em `TelaCadastroVacinas.tsx`.
- **Consequência:** Redução de cliques, melhoria estética e consistência visual entre desktop e dispositivos móveis.

### ADR 03 — Modal Unificado no Lugar de Alertas Nativos
- **Contexto:** Chamadas a `window.alert` exibiam caixas de diálogo genéricas do navegador, quebrando a imersão visual do aplicativo, e manter múltiplos componentes de modal duplicava lógica.
- **Decisão:** Centralizar avisos de sucesso, erro e confirmações irreversíveis de exclusão em um único componente próprio (`ModalFeedback`).
- **Consequência:** Comunicação visual coerente, menor manutenção de código e proteção contra exclusões acidentais de pets, vacinas e contas.

### ADR 04 — Preservação de Contexto no Menu Lateral via Parâmetros de Rota
- **Contexto:** Em telas menores onde o menu lateral opera como drawer sobreposto, navegar para uma tela filha fechava o menu, fazendo com que o botão "Voltar" retornasse ao painel principal fechado.
- **Decisão:** Transmitir o parâmetro `abrirMenuAoVoltar: true` na navegação originada pelo menu mobile/tablet e reabri-lo via `useFocusEffect` no retorno.
- **Consequência:** Navegação fluida e intuitiva em dispositivos móveis, respeitando o ponto de origem do usuário.

### ADR 05 — Sidebar Responsiva e Wrapper Unificado (`LayoutPrincipal.tsx`)
- **Contexto:** Em monitores de notebook e desktop, o uso exclusivo de menu hambúrguer recolhido e contêineres sem largura máxima deixava as telas internas excessivamente esticadas na horizontal e exigia cliques extras para navegar.
- **Decisão:** Criar o componente `LayoutPrincipal.tsx` aliado ao `MenuLateral.tsx` adaptativo: em larguras `>= 1024px`, o menu lateral é renderizado permanentemente à esquerda com destaque da tela ativa (`telaAtiva`) e o conteúdo é centralizado em `maxWidth: 860`; em larguras `< 1024px`, mantém-se o drawer recolhido via modal.
- **Consequência:** Experiência nativa de aplicação desktop na Web sem comprometer a ergonomia em smartphones e tablets, eliminando código duplicado nas telas internas.

### ADR 06 — Testes End-to-End (E2E) com Playwright
- **Contexto:** Validar manualmente fluxos críticos da interface Web e sua integração com a API (como cadastro, validação de CPF e erros de formulário) a cada alteração é lento e sujeito a regressões.
- **Decisão:** Adotar o **Playwright** (`@playwright/test` em TypeScript) com testes organizados em `tests/` (iniciando por `tests/cadastro.spec.ts`), gerando dinamicamente CPF válido e e-mail único a cada execução. Relatórios, vídeos e caches (`test-results/`, `playwright-report/`) ficam excluídos do Git via `.gitignore`.
- **Consequência:** Verificação automatizada e repetível dos fluxos Web em múltiplos navegadores, sem impactar o ambiente de produção (dependência de desenvolvimento).

---

## 5. Modelagem de Dados e Segurança

O backend utiliza **Prisma ORM** com banco relacional. As senhas dos usuários são criptografadas com **bcrypt** (10 *salt rounds*) após validação de força mínima (12 caracteres, maiúscula, minúscula, número e símbolo). O sistema também valida os dígitos verificadores do CPF, protege endpoints sensíveis contra abuso com `express-rate-limit` (retornando HTTP `429` ao exceder o limite) e exige token **JWT** válido em todas as rotas privadas.

### Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USUARIO ||--o{ PET : "possui"
    PET ||--o{ VACINA : "recebe"

    USUARIO {
        int id PK
        string nome
        string cpf UK
        string email UK
        string telefone
        string senha
    }

    PET {
        int id PK
        string nome
        string tipo
        string sexo
        float peso
        string foto_url
        int usuario_id FK
    }

    VACINA {
        int id PK
        int pet_id FK
        string nome_vacina
        datetime data_aplicacao
        datetime data_reforco
        string veterinario
    }
```

### Dicionário de Dados

#### Tabela: `Usuario`
| Campo | Tipo | Descrição e Restrições |
| :--- | :--- | :--- |
| `id` | `Int (PK)` | Identificador único autoincremental do tutor. |
| `nome` | `String` | Nome completo do tutor (obrigatório). |
| `cpf` | `String` | Cadastro de Pessoa Física validado matematicamente (único e obrigatório). |
| `email` | `String` | E-mail de acesso (único e obrigatório). |
| `telefone` | `String` | Telefone numérico de contato do tutor (obrigatório). |
| `senha` | `String` | Hash criptográfico gerado via `bcrypt`. |

#### Tabela: `Pet`
| Campo | Tipo | Descrição e Restrições |
| :--- | :--- | :--- |
| `id` | `Int (PK)` | Identificador único autoincremental do animal. |
| `nome` | `String` | Nome do pet (obrigatório). |
| `tipo` | `String` | Espécie do animal (*Cachorro* ou *Gato*, obrigatório). |
| `sexo` | `String` | Sexo do animal (`M` ou `F`, obrigatório). |
| `peso` | `Float?` | Peso em quilogramas padronizado com ponto decimal (opcional). |
| `foto_url` | `String?` | URL da imagem de perfil do pet (opcional). |
| `usuario_id` | `Int (FK)` | Chave estrangeira referenciando `Usuario(id)`. |

#### Tabela: `Vacina`
| Campo | Tipo | Descrição e Restrições |
| :--- | :--- | :--- |
| `id` | `Int (PK)` | Identificador único autoincremental do registro vacinal. |
| `pet_id` | `Int (FK)` | Chave estrangeira referenciando `Pet(id)`. |
| `nome_vacina` | `String` | Nome ou tipo da vacina aplicada (obrigatório). |
| `data_aplicacao` | `DateTime` | Data em que a dose foi administrada (obrigatória). |
| `data_reforco` | `DateTime?` | Data prevista para a próxima dose/reforço (opcional). |
| `veterinario` | `String?` | Nome do profissional ou clínica responsável (opcional). |

---

## 6. Contratos da API REST e Navegação

### 6.1 Endpoints do Servidor (`server.js`)
Exceto pelas rotas públicas de cadastro e login, todos os endpoints exigem o cabeçalho `Authorization: Bearer <token>` e estão documentados interativamente em `http://localhost:3000/api-docs`:

| Método | Endpoint | Finalidade e Payload Principal |
| :--- | :--- | :--- |
| `POST` | `/usuarios` | Cadastra novo tutor (`nome, cpf, email, telefone, senha`). Valida CPF e aplica *rate limit* (`429`). Retorna `201 Created`. |
| `POST` | `/login` | Autentica o tutor via `email` e `senha`. Retorna perfil e `token` JWT (`200 OK`) ou `401`. |
| `GET` | `/usuarios/:id` | Consulta os dados cadastrais de um tutor específico (protegida por JWT). |
| `PUT` | `/usuarios/:id` | Atualiza perfil ou senha do tutor (reaplicando hash `bcrypt` se alterada). |
| `DELETE` | `/usuarios/:id` | Remove permanentemente a conta do tutor e seus vínculos em cascata. |
| `POST` | `/pets` | Cadastra um pet vinculado a `usuarioId` (`nome, tipo, sexo, peso, foto_url`). |
| `GET` | `/pets/:usuarioId` | Lista todos os pets pertencentes ao tutor autenticado. |
| `PUT` | `/pets/:id` | Atualiza os dados de um pet existente (exigindo `nome`, `tipo` e `sexo`). |
| `DELETE` | `/pets/:id` | Exclui um pet e suas vacinas vinculadas. |
| `POST` | `/vacinas` | Registra uma vacina vinculada a `pet_id` (`nome_vacina, data_aplicacao, data_reforco, veterinario`). |
| `GET` | `/vacinas/:usuarioId` | Lista todas as vacinas dos pets de um usuário, incluindo o nome do pet. |
| `PUT` | `/vacinas/:id` | Atualiza informações ou datas de uma vacina existente. |
| `DELETE` | `/vacinas/:id` | Exclui um registro vacinal. |

### 6.2 Fluxo de Navegação (`AppRoutes.tsx`)
- **Pilha Pública (Usuário Deslogado):** restrita às telas `Login` e `Cadastro`, impedindo o acesso não autorizado às rotas internas.
- **Pilha Privada (Usuário Autenticado):** libera acesso ao `Dashboard` e às telas secundárias `TelaCadastroPet`, `TelaCadastroVacinas`, `TelaConfiguracao` e `TelaAlterarInfoUser`, todas encapsuladas no `LayoutPrincipal` com sidebar responsiva.

```
