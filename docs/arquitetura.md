# 🏗️ Arquitetura, Modelagem de Dados e ADRs — SauPet

Este documento detalha a arquitetura técnica, as decisões arquiteturais (ADRs), a modelagem relacional e os contratos da API REST do **SauPet**.

---

## 1. Visão Geral da Arquitetura

O **SauPet** adota uma arquitetura cliente-servidor desacoplada, onde um único frontend em **React Native + Expo** atende dispositivos móveis (Android/iOS) e navegadores Web, comunicando-se via HTTP/JSON autenticado com uma API REST própria em **Node.js + Express + Prisma**. O **Supabase** é utilizado apenas como infraestrutura de **banco de dados relacional (PostgreSQL)** e **armazenamento privado de imagens (Storage/Bucket)** — o Supabase Auth **não** é utilizado.

```mermaid
flowchart LR
    subgraph Client ["Frontend Multiplataforma (Expo / React Native)"]
        UI["Telas & LayoutPrincipal"]
        THEME["ThemeContext (Tema, Daltonismo, Alto Contraste e Fonte via AsyncStorage)"]
        CTX["AuthContext (Cookies HttpOnly na Web / SecureStore no Mobile)"]
        UI --> THEME
        UI --> CTX
    end

    subgraph Server ["Backend API (Node.js + Express)"]
        AUTH["Middleware JWT Próprio (Cookie/Bearer + tokenVersion), trust proxy, CORS Credentials & Rate Limit"]
        ROUTES["Rotas REST (/login, /refresh, /logout, /esqueci-senha, /redefinir-senha, /upload, /usuarios, /pets, /vacinas)"]
        SWAGGER["Swagger UI (/api-docs)"]
        AUTH --> ROUTES
    end

    subgraph External ["Serviços Externos"]
        SMTP["Gmail SMTP (Nodemailer)"]
        BUCKET["Supabase Storage (Bucket Privado saupets-arquivos)"]
    end

    subgraph Data ["Persistência"]
        PRISMA["Prisma ORM"]
        DB[("PostgreSQL (Supabase)")]
        PRISMA --> DB
    end

    CTX -- "HTTPS / JSON (Cookie HttpOnly ou Bearer Token)" --> AUTH
    ROUTES --> PRISMA
    ROUTES --> SMTP
    ROUTES --> BUCKET
```

---

## 2. Stack Tecnológica

| Camada | Tecnologia / Ferramenta |
| :--- | :--- |
| **Frontend Multiplataforma** | React Native com Expo (Android, iOS e React Native Web) |
| **Armazenamento Seguro (Mobile)** | `expo-secure-store` (cofre criptografado nativo para tokens JWT) |
| **Preferências de UI/Acessibilidade** | `@react-native-async-storage/async-storage` (apenas tema, daltonismo, contraste e fonte) |
| **Linguagem** | TypeScript / JavaScript (ES6+) |
| **Navegação** | React Navigation (`@react-navigation/native-stack`) |
| **Ícones e Gráficos Vetoriais** | `@expo/vector-icons` (`Ionicons` / `Feather`) e `react-native-svg` |
| **Backend e API REST** | Node.js, Express, JWT (`jsonwebtoken`), `cookie-parser`, `bcrypt`, `express-rate-limit`, `multer`, `nodemailer` (Gmail SMTP) |
| **Banco de Dados e ORM** | Prisma ORM (`@prisma/client`) com **PostgreSQL hospedado no Supabase** (via pooler PgBouncer) |
| **Armazenamento de Arquivos** | **Supabase Storage** (bucket privado `saupets-arquivos`, máx. 5 MB, JPEG/PNG/WebP) para fotos de perfil de usuários e pets |
| **Testes Automatizados (E2E)** | Playwright (`@playwright/test`) com TypeScript para fluxos Web |
| **Documentação** | Markdown (`docs/`), LaTeX e Swagger UI (`/api-docs`) |

---

## 3. Estrutura de Diretórios

```text
SauPets/
├─ App.tsx
├─ server.js               # Servidor Express, cookies HttpOnly, JWT, rate limit, upload seguro, Nodemailer e rotas REST
├─ swagger.js              # Especificação OpenAPI 3.0 para o Swagger UI
├─ playwright.config.ts    # Configuração dos testes E2E (Playwright)
├─ prisma/
│  └─ schema.prisma        # Modelagem das entidades e relacionamentos
├─ tests/                  # Suíte E2E (cadastro, login, pets, vacinas e exclusao-conta)
│  ├─ cadastro.spec.ts
│  ├─ login.spec.ts
│  ├─ pets.spec.ts
│  ├─ vacinas.spec.ts
│  └─ exclusao-conta.spec.ts
├─ docs/
│  ├─ requisitos.md        # Requisitos funcionais, não funcionais e regras de negócio
│  └─ arquitetura.md       # Arquitetura, ADRs, DER e contratos da API
├─ src/
│  ├─ components/          # LayoutPrincipal, MenuLateral, SeletorData, ModalFeedback,
│  │                       # BarraAcessibilidadeAuth e MensagemErroCampo
│  ├─ screens/
│  │  ├─ Auth/             # Login, Cadastro e EsqueciSenha
│  │  ├─ Main/             # Dashboard, TelaConfiguracao e TelaAlterarInfoUser
│  │  └─ Pets/             # TelaCadastroPet e TelaCadastroVacinas
│  ├─ contexts/            # AuthContext (sessão/authFetch) e ThemeContext (acessibilidade global)
│  ├─ utils/
│  │  └─ tokenStorage.ts   # Persistência criptografada de tokens no Mobile (expo-secure-store)
│  ├─ routes/              # AppRoutes.tsx (pilhas pública e privada)
│  ├─ estilos/             # Paletas (claro/escuro, daltonismo, alto contraste) e escalas de fonte (cores.ts)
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
- **Contexto:** Validar manualmente fluxos críticos da interface Web e sua integração com a API (como cadastro, login, CRUD de pets/vacinas e exclusão de conta) a cada alteração é lento e sujeito a regressões.
- **Decisão:** Adotar o **Playwright** (`@playwright/test` em TypeScript) com testes organizados em `tests/`, gerando dinamicamente dados válidos e únicos quando necessário e executando sequencialmente (`workers: 1`) para respeitar o *rate limiting*. Relatórios, vídeos e caches (`test-results/`, `playwright-report/`) ficam excluídos do Git via `.gitignore`.
- **Consequência:** Verificação automatizada e repetível dos fluxos Web em múltiplos navegadores, sem impactar o ambiente de produção (dependência de desenvolvimento).

### ADR 07 — Autenticação Híbrida Própria com Cookies `HttpOnly` (Web), `expo-secure-store` (Mobile) e Refresh Token
- **Contexto:** Armazenar um único JWT de longa duração (7 dias) em `localStorage` (Web) ou `AsyncStorage` (Mobile) expunha a sessão a ataques XSS na Web e ao armazenamento em texto simples em dispositivos móveis.
- **Decisão:** Manter a autenticação 100% própria no `server.js` (sem utilizar o Supabase Auth) com um par de tokens JWT e segredos distintos (`JWT_SECRET` e `JWT_REFRESH_SECRET`): `access_token` curto (**15 minutos**) e `refresh_token` (**7 dias**), ambos validados contra `tokenVersion` no banco. Na **Web**, os tokens trafegam exclusivamente via cookies `HttpOnly` (`SameSite=Lax`, `Secure` em produção, cookie de refresh restrito a `path: "/refresh"`). No **Mobile**, os tokens são persistidos no cofre criptografado via `expo-secure-store` (`src/utils/tokenStorage.ts`) e enviados via header `Authorization: Bearer`. O `authFetch` realiza renovação automática transparente em respostas `HTTP 401` (mantendo a sessão ativa em `HTTP 403` anti-IDOR).
- **Consequência:** Eliminação do armazenamento de JWT em `localStorage`/`AsyncStorage`, mitigação de XSS, revogação imediata de sessões antigas via `tokenVersion` (ex.: após redefinição de senha) e redução da janela de exposição de tokens comprometidos.

### ADR 08 — Sistema Global de Acessibilidade e Temas (`ThemeContext.tsx` e `BarraAcessibilidadeAuth.tsx`)
- **Contexto:** Usuários com daltonismo, baixa visão, acromatopsia ou sensibilidade à luz precisavam de adaptações visuais tanto nas telas internas quanto antes do login, sem afetar a segurança de sessão.
- **Decisão:** Centralizar **Tema** (*Claro/Escuro/Sistema*), **Daltonismo** (*Padrão*, *Vermelho / Verde*, *Azul / Amarelo*), **Alto Contraste** (camada sobreposta em `getThemeColors`) e **Tamanho da Fonte** (*Normal* 1x, *Grande* 1.15x, *Extra grande* 1.3x) em `ThemeContext.tsx`, persistindo apenas essas preferências não sensíveis no `AsyncStorage`. As telas e componentes consomem `createStyles(colors, fontScale)` com o helper `fs(size)`. Para as telas públicas (`Login`, `Cadastro` e `EsqueciSenha`), criou-se o componente reutilizável `BarraAcessibilidadeAuth.tsx` em formato de pílula compacta no canto superior direito dentro do card branco, com alternância rápida claro/escuro e modal de acessibilidade.
- **Consequência:** Adaptação visual imediata e consistente em todo o aplicativo sem duplicação de código nem alteração na lógica de autenticação ou backend.

### ADR 09 — Padronização Acessível de Erros de Formulário (`MensagemErroCampo.tsx`)
- **Contexto:** Diferentes telas adotavam padrões inconsistentes para indicar erros (ex.: fundo `dangerLight` preenchido no Cadastro vs. apenas borda e texto centralizado no Login), reduzindo a legibilidade em modos de acessibilidade e dificultando a leitura visual rápida.
- **Decisão:** Remover os fundos `colors.dangerLight` dos campos com erro e adotar exclusivamente borda `colors.danger` (`borderWidth: 1.5`), combinada ao componente reutilizável `MensagemErroCampo.tsx` (ícone `alert-circle-outline` + texto alinhado à esquerda com `accessibilityRole="alert"`).
- **Consequência:** Formulários mais limpos, melhor contraste em todos os temas/modos de acessibilidade e avisos que não dependem apenas de cor.

### ADR 10 — Recuperação de Senha com Código de 6 Dígitos via E-mail (`ResetSenha` e `nodemailer`)
- **Contexto:** A autenticação do SauPet é própria (Prisma + `bcrypt` + JWT), inviabilizando o uso direto do Supabase Auth sem migrar toda a base de usuários. Além disso, links de redefinição exigiriam *deep links* e tratamento distinto entre `localhost`, produção e apps móveis.
- **Decisão:** Implementar o fluxo nativamente no `server.js` usando `nodemailer` com Gmail SMTP (credenciais via `.env`: `EMAIL_USER` e `EMAIL_PASS` com Senha de App) e o modelo `ResetSenha` no Prisma. O código aleatório de **6 dígitos** (`crypto.randomInt`) é armazenado apenas como hash **SHA-256** com validade de **15 minutos**, limite de **5 tentativas** e comparação via `crypto.timingSafeEqual`. A rota `POST /esqueci-senha` sempre retorna `200 OK` com mensagem genérica (anti-enumeração). Em `POST /redefinir-senha`, a verificação `bcrypt.compare(novaSenha, usuario.senha)` roda somente após validar o código de 6 dígitos (bloqueando reutilização da própria senha sem invalidar o código ativo), e a atualização de senha + incremento de `tokenVersion` + remoção do registro ocorrem em `prisma.$transaction`.
- **Consequência:** Experiência uniforme em Android, iOS e Web sem *deep links*, proteção contra força bruta e enumeração de contas, revogação de sessões abertas em outros dispositivos e reutilização do padrão visual/validação de senha forte de `Cadastro.tsx` em `EsqueciSenha.tsx`.

### ADR 11 — Armazenamento Privado no Supabase Storage com URLs Assinadas e `trust proxy`
- **Contexto:** Anteriormente o bucket `pets` era público e armazenava tanto fotos dos pets quanto fotos de perfil dos usuários, permitindo acesso direto por link sem autenticação e salvando URLs fixas no banco. Além disso, em plataformas de deploy com proxy reverso, o *rate limiting* depende do IP real do cliente.
- **Decisão:** Migrar para o bucket privado **`saupets-arquivos`** (limite de **5 MB**, MIME types restritos a `image/jpeg`, `image/png` e `image/webp`), validar os *magic bytes* do arquivo no backend (`server.js`), persistir apenas o caminho relativo (`<usuarioId>/<uuid>.<ext>`) na coluna `foto_url` e gerar URLs assinadas temporárias (`createSignedUrl`, validade de **1 hora**) nas respostas da API. Em produção, habilitar `app.set("trust proxy", 1)`.
- **Consequência:** Fotos de tutores e pets deixam de ficar expostas publicamente, a troca de nome ou domínio do bucket não exige migração das URLs no banco e o *rate limiting* por IP permanece preciso atrás de proxies reversos.

---

## 5. Modelagem de Dados e Segurança

O backend utiliza **Prisma ORM** conectado a um banco **PostgreSQL hospedado no Supabase** (via pooler PgBouncer). As fotos de usuários e pets são armazenadas no bucket privado **`saupets-arquivos`** do **Supabase Storage**, sendo salvo no banco apenas o caminho relativo (`foto_url`), convertido em URL assinada temporária (`createSignedUrl`, 1 hora) nas respostas da API. A autenticação permanece totalmente desacoplada do Supabase Auth: as senhas dos usuários são criptografadas pelo próprio backend com **bcrypt** (10 *salt rounds*) após validação de força mínima (12 caracteres, maiúscula, minúscula, número e símbolo). Os códigos de recuperação de senha são armazenados apenas como hash **SHA-256** em `ResetSenha`, com expiração de **15 minutos**, limite de **5 tentativas** e comparação em tempo constante (`crypto.timingSafeEqual`). O sistema também valida os dígitos verificadores do CPF, protege endpoints sensíveis contra abuso com `express-rate-limit` (retornando HTTP `429` ao exceder o limite) e exige autenticação via **JWT** (`access_token` de 15m e `refresh_token` de 7d, assinados com `JWT_SECRET` e `JWT_REFRESH_SECRET` e verificados contra `tokenVersion`) em todas as rotas privadas, retornando `401` para token ausente/expirado/invalidado e `403` para violações de autorização (anti-IDOR). A chave privilegiada `SUPABASE_SERVICE_ROLE_KEY` é restrita ao backend, e em produção o Express ativa `app.set("trust proxy", 1)`.

### Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USUARIO ||--o{ PET : "possui"
    USUARIO ||--o{ RESET_SENHA : "solicita"
    PET ||--o{ VACINA : "recebe"

    USUARIO {
        int id PK
        string nome
        string cpf UK
        string email UK
        string telefone
        string senha
        string foto_url
        int tokenVersion
    }

    RESET_SENHA {
        int id PK
        int usuario_id FK
        string codigo_hash
        datetime expira_em
        int tentativas
        datetime criado_em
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
| `foto_url` | `String?` | Caminho relativo da foto de perfil do tutor no bucket privado `saupets-arquivos` (opcional). |
| `tokenVersion` | `Int` | Versão dos tokens JWT do usuário (padrão `0`), incrementada para invalidar sessões antigas após redefinição de senha. |

#### Tabela: `ResetSenha`
| Campo | Tipo | Descrição e Restrições |
| :--- | :--- | :--- |
| `id` | `Int (PK)` | Identificador único autoincremental da solicitação. |
| `usuario_id` | `Int (FK)` | Chave estrangeira referenciando `Usuario(id)` com `onDelete: Cascade` e índice. |
| `codigo_hash` | `String` | Hash SHA-256 do código aleatório de 6 dígitos (nunca salvo em texto puro). |
| `expira_em` | `DateTime` | Data/hora de expiração do código (15 minutos após a criação). |
| `tentativas` | `Int` | Contador de tentativas inválidas (padrão `0`; registro removido ao atingir `5`). |
| `criado_em` | `DateTime` | Data/hora de criação da solicitação. |

#### Tabela: `Pet`
| Campo | Tipo | Descrição e Restrições |
| :--- | :--- | :--- |
| `id` | `Int (PK)` | Identificador único autoincremental do animal. |
| `nome` | `String` | Nome do pet (obrigatório). |
| `tipo` | `String` | Espécie do animal (*Cachorro* ou *Gato*, obrigatório). |
| `sexo` | `String` | Sexo do animal (`M` ou `F`, obrigatório). |
| `peso` | `Float?` | Peso em quilogramas padronizado com ponto decimal (opcional). |
| `foto_url` | `String?` | Caminho relativo da imagem do pet no bucket privado `saupets-arquivos` (opcional). |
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
Exceto pelas rotas públicas de cadastro, login, renovação de sessão, logout e recuperação de senha (`/esqueci-senha` e `/redefinir-senha`), todos os endpoints exigem autenticação via **cookie `HttpOnly` (`access_token`)** na Web ou cabeçalho **`Authorization: Bearer <accessToken>`** no Mobile, e estão documentados interativamente em `http://localhost:3000/api-docs` (apenas fora de produção):

| Método | Endpoint | Finalidade e Payload Principal |
| :--- | :--- | :--- |
| `POST` | `/usuarios` | Cadastra novo tutor (`nome, cpf, email, telefone, senha`). Valida CPF e aplica *rate limit* (`429`). Retorna `201 Created`. |
| `POST` | `/login` | Autentica o tutor via `email` e `senha` com *rate limit*. Define cookies `HttpOnly` (`access_token` 15m e `refresh_token` 7d) e retorna perfil (com `foto_url` assinada) + tokens no JSON (`200 OK`) ou `401`. |
| `POST` | `/refresh` | Renova o par de tokens usando o cookie `refresh_token` (Web) ou `refreshToken` no body (Mobile), com *rate limit* (`429`). Limpa os cookies em caso de token inválido/expirado (`403`). |
| `POST` | `/logout` | Encerra a sessão no navegador limpando os cookies `access_token` e `refresh_token`. |
| `POST` | `/esqueci-senha` | Recebe `{ email }` com *rate limit* (5 req / 15 min). Gera código de 6 dígitos, salva hash SHA-256 em `ResetSenha` (validade 15m), envia e-mail via Nodemailer (Gmail SMTP) e sempre retorna `200 OK` com mensagem genérica. |
| `POST` | `/redefinir-senha` | Recebe `{ email, codigo, novaSenha }` com *rate limit* (10 req / 15 min). Valida código (`timingSafeEqual`), expiração e tentativas (`< 5`), bloqueia reutilização da senha atual (`bcrypt.compare` após validar o código), atualiza a senha, incrementa `tokenVersion` e apaga o registro em `prisma.$transaction`. |
| `POST` | `/upload` | Recebe imagem via `multipart/form-data` (campo `foto`, máx. 5 MB, JPEG/PNG/WebP), valida *magic bytes*, aplica *rate limit* (20 req / 15 min), envia ao bucket privado `saupets-arquivos` e retorna `{ url, path }` com URL assinada válida por 1 hora. |
| `GET` | `/usuarios/:id` | Consulta os dados cadastrais de um tutor específico (protegida por JWT + anti-IDOR), retornando CPF mascarado e `foto_url` assinada. |
| `PUT` | `/usuarios/:id` | Atualiza perfil, foto (salvando apenas o caminho relativo e removendo a foto antiga do bucket) ou senha do tutor (reaplicando hash `bcrypt` se alterada). |
| `DELETE` | `/usuarios/:id` | Remove permanentemente a conta do tutor, seus vínculos em cascata, sua pasta no bucket `saupets-arquivos` e limpa os cookies de sessão. |
| `POST` | `/pets` | Cadastra um pet vinculado a `usuarioId` (`nome, tipo, sexo, peso, foto_url`), salvando apenas o caminho relativo da imagem e retornando URL assinada. |
| `GET` | `/pets/:usuarioId` | Lista todos os pets pertencentes ao tutor autenticado com `foto_url` assinada temporariamente. |
| `PUT` | `/pets/:id` | Atualiza os dados ou foto de um pet existente (exigindo `nome`, `tipo` e `sexo`, removendo a foto antiga do bucket se substituída). |
| `DELETE` | `/pets/:id` | Exclui um pet, suas vacinas vinculadas e sua foto do bucket. |
| `POST` | `/vacinas` | Registra uma vacina vinculada a `pet_id` (`nome_vacina, data_aplicacao, data_reforco, veterinario`). |
| `GET` | `/vacinas/:usuarioId` | Lista todas as vacinas dos pets de um usuário, incluindo o nome do pet. |
| `PUT` | `/vacinas/:id` | Atualiza informações ou datas de uma vacina existente. |
| `DELETE` | `/vacinas/:id` | Exclui um registro vacinal. |

### 6.2 Fluxo de Navegação (`AppRoutes.tsx`)
- **Pilha Pública (Usuário Deslogado):** restrita às telas `Login`, `Cadastro` e `EsqueciSenha`, todas com a pílula `BarraAcessibilidadeAuth` no canto superior direito dentro do card e impedindo acesso não autorizado às rotas internas.
- **Pilha Privada (Usuário Autenticado):** libera acesso ao `Dashboard` e às telas secundárias `TelaCadastroPet`, `TelaCadastroVacinas`, `TelaConfiguracao` e `TelaAlterarInfoUser`, todas encapsuladas no `LayoutPrincipal` com sidebar responsiva.
