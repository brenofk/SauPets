# 📋 Documentação de Requisitos e Regras de Negócio — SauPet

Este documento especifica o escopo funcional, as regras de domínio e os requisitos não funcionais da plataforma **SauPet**.

---

## 1. Visão Geral e Contexto

### 1.1 Contextualização e Problema
O acompanhamento preventivo da saúde de animais domésticos depende diretamente do controle rigoroso de vacinas e doses de reforço. Atualmente, a maioria dos tutores registra essas informações em carteiras de papel ou anotações dispersas — meios sujeitos a extravios, danos por umidade, rasuras e esquecimentos, o que compromete o histórico clínico do animal e dificulta o atendimento veterinário.

### 1.2 Objetivo do Sistema
O **SauPet** substitui a carteira de vacinação física por uma plataforma digital prática, centralizada e sempre acessível pelo smartphone, tablet ou navegador desktop. O sistema permite que tutores gerenciem o perfil de seus animais e acompanhem, de forma visual e automatizada, as vacinas aplicadas, futuras e atrasadas.

### 1.3 Público-Alvo
Tutores de animais domésticos — especificamente **cães e gatos** — que buscam praticidade, organização e segurança no controle sanitário de um ou mais pets.

---

## 2. Requisitos Funcionais

### RF 01 — Cadastro de Usuário
- **Descrição:** Permitir que novos tutores criem uma conta no SauPet informando seus dados pessoais com validação no frontend e no backend.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** O e-mail e o CPF informados não devem estar previamente cadastrados no sistema.
- **Pós-condições:** Usuário registrado no banco de dados com senha criptografada e exibição de modal de confirmação (*"Usuário cadastrado com sucesso!"*).
- **Dados de Entrada:** Nome completo, CPF, e-mail válido, telefone (formatado visualmente como `(55) 44 444332211`), senha forte e confirmação de senha.
- **Fluxo Principal:**
  1. O usuário acessa a tela de cadastro.
  2. Preenche os dados obrigatórios; o campo de telefone bloqueia letras e aplica máscara progressiva com DDI/DDD.
  3. O sistema valida o formato do e-mail via expressão regular, os dígitos verificadores do CPF, os requisitos mínimos de força da senha e a igualdade entre senha e confirmação.
  4. Antes do envio, o telefone é sanitizado para conter apenas dígitos numéricos, persistido via API e exibida confirmação visual.
- **Fluxos Alternativos:**
  - **FA01 — E-mail ou CPF já cadastrado:** a API retorna erro de duplicidade e o sistema alerta o usuário.
  - **FA02 — CPF inválido, e-mail inválido ou senha fora da política:** o sistema destaca os campos apenas com borda de erro (`colors.danger`, `1.5px`, sem preenchimento de fundo), exibe mensagem inline alinhada à esquerda com ícone `alert-circle-outline` (`MensagemErroCampo`) e impede o envio.

---

### RF 02 — Autenticação, Renovação e Encerramento de Sessão
- **Descrição:** Permitir que usuários cadastrados acessem o sistema mediante e-mail e senha com emissão de par de tokens JWT (`access_token` de curta duração e `refresh_token`), mantendo a sessão ativa com renovação automática e encerramento seguro.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Usuário previamente cadastrado (RF 01).
- **Pós-condições:** Sessão autenticada via cookies `HttpOnly` (Web) ou cofre criptografado `expo-secure-store` (Mobile), com acesso liberado às rotas privadas, ou encerrada com limpeza dos tokens e redirecionamento à tela de login.
- **Dados de Entrada:** E-mail e senha.
- **Fluxo Principal:**
  1. O usuário informa e-mail e senha na tela de login.
  2. A API valida as credenciais, gera um `access_token` (validade de **15 minutos**) e um `refresh_token` (validade de **7 dias**), enviando-os via cookies `HttpOnly` na resposta (Web) e no corpo JSON (Mobile).
  3. O `AuthContext` realiza requisições autenticadas via `authFetch`: na **Web**, envia `credentials: "include"` para que o navegador inclua os cookies automaticamente; no **Mobile**, lê o token do `expo-secure-store` (`src/utils/tokenStorage.ts`) e injeta o cabeçalho `Authorization: Bearer <access_token>`.
  4. Caso o `access_token` expire durante o uso (**HTTP 401**), o cliente aciona automaticamente `POST /refresh`, renova os tokens e repete a requisição original sem interromper o usuário (evitando chamadas simultâneas duplicadas).
  5. Ao acionar **"Sair"** no rodapé do menu lateral, o cliente chama `POST /logout` para limpar os cookies no servidor e remove os dados locais da sessão (incluindo os tokens no `expo-secure-store` no Mobile).
- **Fluxos Alternativos:**
  - **FA01 — Credenciais inválidas:** o sistema exibe mensagem de erro de autenticação (`HTTP 401`) utilizando `MensagemErroCampo`.
  - **FA02 — Refresh token inválido ou expirado:** se `POST /refresh` falhar (`HTTP 401`/`403`), o servidor limpa os cookies e o cliente encerra a sessão, redirecionando automaticamente para o login.
  - **FA03 — Acesso negado a recurso de terceiros (`HTTP 403`):** a API bloqueia a operação via proteção anti-IDOR sem encerrar a sessão ativa do usuário.

---

### RF 03 — Cadastro de Pet
- **Descrição:** Permitir que o tutor autenticado cadastre seus cães ou gatos na plataforma.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Usuário autenticado (RF 02).
- **Pós-condições:** Pet vinculado ao tutor no banco de dados e exibição de modal de sucesso.
- **Dados de Entrada:** Nome do pet (obrigatório), espécie (*Cachorro* ou *Gato*, obrigatório), sexo (*Macho* ou *Fêmea*, obrigatório), peso em kg (opcional) e foto do pet (opcional — JPEG, PNG ou WebP, até 5 MB).
- **Fluxo Principal:**
  1. O usuário acessa a tela de cadastro de pet pelo Dashboard ou menu lateral.
  2. Informa os dados do animal utilizando seletores segmentados para espécie e sexo, além de campo numérico decimal para peso.
  3. Opcionalmente, envia uma foto do pet via `POST /upload`, armazenada no bucket privado `saupets-arquivos`.
  4. O sistema valida os campos obrigatórios no frontend e backend, normaliza o peso (RN 03), persiste o registro via API (salvando apenas o caminho relativo da imagem no banco) e exibe *"Pet cadastrado com sucesso!"*.
- **Fluxos Alternativos:**
  - **FA01 — Nome, espécie ou sexo ausentes:** o sistema destaca os campos faltantes com borda de erro (`colors.danger`, sem preenchimento de fundo) e exibe modal de alerta.
  - **FA02 — Arquivo de imagem inválido ou acima de 5 MB:** a API rejeita o upload (`HTTP 400`) caso o formato não seja JPEG, PNG ou WebP (validado também por *magic bytes*) ou ultrapasse o limite de tamanho.

---

### RF 04 — Cadastro de Vacina
- **Descrição:** Permitir registrar vacinas aplicadas vinculadas obrigatoriamente a um pet cadastrado.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Usuário autenticado e ao menos um pet cadastrado (RN 01).
- **Pós-condições:** Vacina salva no histórico do pet e indicadores do Dashboard atualizados.
- **Dados de Entrada:** Pet selecionado (obrigatório), nome da vacina (obrigatório), data de aplicação (obrigatória), data de reforço (opcional) e veterinário (opcional).
- **Fluxo Principal:**
  1. O usuário acessa **"Adicionar Vacina"** ou **"Nova Vacina"**.
  2. Toca no seletor customizado de pet, abrindo o modal com listagem ilustrada por espécie (e busca rápida quando há mais de 4 pets).
  3. Informa o nome da vacina e seleciona as datas pelo calendário visual customizado (`SeletorData`).
  4. O sistema persiste os dados e exibe *"Vacina criada com sucesso!"*.
- **Fluxos Alternativos:**
  - **FA01 — Nenhum pet cadastrado:** o sistema exibe aviso e atalho direto para cadastrar um novo pet.
  - **FA02 — Dados obrigatórios ausentes:** o sistema destaca os campos faltantes com borda de erro e exibe mensagens de validação alinhadas à esquerda com ícone (`MensagemErroCampo`).

---

### RF 05 — Painel de Controle e Monitoramento (Dashboard)
- **Descrição:** Apresentar resumo estatístico da saúde vacinal e listas recentes de pets e vacinas do tutor.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Usuário autenticado (RF 02).
- **Pós-condições:** Métricas calculadas e exibidas sempre que a tela recebe foco.
- **Fluxo Principal:**
  1. O sistema consulta pets e vacinas do usuário na API autenticada.
  2. Calcula os indicadores conforme a RN 04 (*Meus Pets*, *Vacinas*, *Próximos 30 dias* e *Atrasadas*).
  3. Exibe os cartões de métricas (grade 4x1 no desktop/tablet ou 2x2 no smartphone) e as listas interativas de pets e vacinas.
- **Fluxos Alternativos:**
  - **FA01 — Sem registros:** exibe cartões informativos de estado vazio.

---

### RF 06 — Edição e Exclusão de Pets, Vacinas e Conta
- **Descrição:** Permitir editar informações ou excluir permanentemente pets, vacinas e a própria conta do usuário.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Existência do registro a ser alterado ou removido.
- **Pós-condições:** Registro atualizado ou excluído (respeitando a integridade referencial da RN 02 e removendo arquivos antigos do bucket privado).
- **Fluxo Principal:**
  1. Ao clicar no ícone de edição (lápis), o sistema abre o modal preenchido com os dados atuais e salva via `PUT`.
  2. Ao clicar no ícone de exclusão (lixeira), o sistema abre modal de confirmação alertando sobre a irreversibilidade da ação.
  3. Caso confirmado, executa `DELETE` e exibe mensagem de sucesso.
  4. Na exclusão de conta, o sistema remove a pasta do usuário no bucket `saupets-arquivos`, exibe o modal *"Usuário excluído com sucesso!"* por **3,5 segundos** (com fechamento automático via `autoCloseMs`, ou imediato ao clicar em **"Continuar"**) e, em seguida, encerra a sessão (`signOut`) e redireciona para a tela de login. Durante esse intervalo, buscas secundárias de pets ficam desabilitadas para evitar logout prematuro por `HTTP 401`.
- **Fluxos Alternativos:**
  - **FA01 — Cancelamento:** ao clicar em **"Cancelar"**, o modal fecha sem realizar alterações.

---

### RF 07 — Configurações e Perfil do Usuário
- **Descrição:** Permitir ao usuário visualizar e atualizar seus dados cadastrais (nome, e-mail, telefone mascarado, CPF, foto de perfil opcional — JPEG, PNG ou WebP, até 5 MB — e nova senha opcional), ajustar preferências de aparência e acessibilidade (RF 08) ou excluir sua conta.
- **Ator:** Usuário (Tutor).
- **Pré-condições:** Usuário autenticado (RF 02).
- **Pós-condições:** Dados cadastrais e foto de perfil atualizados localmente e no banco de dados (com remoção automática da imagem anterior no bucket `saupets-arquivos`, se substituída ou removida) e feedback visual padronizado.
- **Fluxo Principal:**
  1. O usuário seleciona **"Configurações"** na barra lateral e acessa **"Alterar dados"**.
  2. Atualiza seus dados cadastrais (com máscara automática de telefone) e, opcionalmente, altera ou remove sua foto de perfil.
  3. O sistema envia apenas os dígitos numéricos do telefone, atualiza o contexto global e exibe *"Dados do usuário atualizados com sucesso!"*.

---

### RF 08 — Preferências de Aparência e Acessibilidade
- **Descrição:** Permitir que o usuário personalize a interface do SauPet de acordo com suas necessidades visuais (tanto antes quanto após o login), com persistência automática local.
- **Ator:** Usuário (Tutor — autenticado ou não autenticado).
- **Pré-condições:** Nenhuma (disponível nas telas `Login`, `Cadastro`, `EsqueciSenha` e `TelaConfiguracao`).
- **Pós-condições:** Preferências aplicadas imediatamente em toda a interface e salvas localmente via `AsyncStorage`.
- **Opções Disponíveis:**
  - **Tema:** *Claro*, *Escuro* ou *Sistema* (acompanha o padrão do dispositivo).
  - **Daltonismo:** *Padrão* (cores originais), *Vermelho / Verde* (deuteranomalia/deuteranopia e protanomalia/protanopia) e *Azul / Amarelo* (tritanomalia/tritanopia), com prévia visual das cores de status.
  - **Alto Contraste:** interruptor (*Switch*) que reforça o contraste de fundos (branco/preto puros), textos e bordas para baixa visão e acromatopsia, respeitando o tema e o modo de daltonismo ativos.
  - **Tamanho da Fonte:** *Normal* (100%), *Grande* (115%) e *Extra grande* (130%), escalando tipografia e espaçamentos de linha globalmente.
- **Fluxo Principal:**
  1. Em **Configurações**, o usuário ajusta as opções na seção **"Aparência e Acessibilidade"**; nas telas públicas (`Login`, `Cadastro` e `EsqueciSenha`), utiliza a pílula compacta no canto superior direito dentro do card (`BarraAcessibilidadeAuth`), reunindo o ícone de **Acessibilidade** (modal com daltonismo, alto contraste e fonte) e o botão de **Sol/Lua** (troca rápida claro/escuro).
  2. O `ThemeContext` recalcula cores e escala de fonte em tempo real e persiste as escolhas no `AsyncStorage`.

---

### RF 09 — Recuperação e Redefinição de Senha
- **Descrição:** Permitir que um usuário que esqueceu sua senha solicite um código de verificação de 6 dígitos por e-mail e defina uma nova senha forte em duas etapas (`EsqueciSenha.tsx`).
- **Ator:** Usuário (Tutor — não autenticado).
- **Pré-condições:** O usuário deve estar na tela de login e acionar **"Esqueceu sua senha?"**.
- **Pós-condições:** Senha atualizada no banco com novo hash `bcrypt`, `tokenVersion` incrementado (invalidando sessões JWT abertas em outros dispositivos), registro temporário de reset removido em transação única e redirecionamento para a tela de `Login` via `ModalFeedback`.
- **Dados de Entrada:** E-mail cadastrado (Etapa 1); código numérico de 6 dígitos, nova senha forte e confirmação de senha (Etapa 2).
- **Fluxo Principal:**
  1. Na **Etapa 1**, o usuário informa seu e-mail e clica em **"Enviar código"** (`POST /esqueci-senha`).
  2. A API sempre retorna `200 OK` com mensagem genérica (*"Se o e-mail estiver cadastrado, enviaremos um código de 6 dígitos para redefinir sua senha."*) para evitar enumeração de usuários. Se o e-mail existir, gera um código aleatório de 6 dígitos, substitui códigos anteriores, salva o hash SHA-256 em `ResetSenha` (validade de **15 minutos**) e envia o e-mail HTML via Nodemailer (Gmail SMTP).
  3. Na **Etapa 2**, o usuário preenche as **6 caixas numéricas** centralizadas (com avanço automático, retorno com `Backspace` e suporte a colar os 6 dígitos de uma vez), a nova senha (com checklist e barra de força em tempo real, seguindo a mesma política do RF 01) e a confirmação.
  4. Ao enviar (`POST /redefinir-senha`), a API valida formato, expiração, limite de tentativas (`< 5`) e o código via comparação segura (`crypto.timingSafeEqual`). Estando válido, verifica se a nova senha não é igual à senha atual do próprio usuário (`bcrypt.compare`), atualiza a senha, incrementa `tokenVersion` e remove o registro de reset em transação única.
  5. O frontend exibe o `ModalFeedback` de sucesso e redireciona o usuário para o `Login`.
- **Fluxos Alternativos:**
  - **FA01 — E-mail inválido:** impede o envio na Etapa 1 e exibe erro inline via `MensagemErroCampo`.
  - **FA02 — Código inválido, incompleto ou expirado:** incrementa o contador de tentativas (removendo o registro ao atingir **5 erros**), retorna `HTTP 400`, destaca as caixas com borda `colors.danger` (sem fundo colorido) e exibe `MensagemErroCampo`.
  - **FA03 — Nova senha igual à atual:** após validar o código de 6 dígitos, a API retorna `HTTP 400` (*"A nova senha deve ser diferente da senha atual."*) **sem invalidar** o código ativo; o frontend exibe o erro abaixo do campo **"Nova senha"** via `MensagemErroCampo`.
  - **FA04 — Reenvio de código:** o usuário pode acionar **"Reenviar código"** para solicitar um novo envio.

---

## 3. Regras de Negócio

- **RN 01 — Vínculo Obrigatório entre Vacina e Pet:** Toda vacina registrada no sistema deve estar associada a um pet previamente cadastrado (`pet_id`). Não é permitido cadastrar vacinas avulsas sem um animal vinculado.
- **RN 02 — Exclusão em Cascata e Irreversibilidade:** A exclusão de registros é uma operação permanente. Ao excluir um pet, todas as vacinas vinculadas a ele são automaticamente excluídas para evitar registros órfãos. Da mesma forma, ao excluir a conta de um usuário, todos os seus pets, vacinas, registros temporários de redefinição de senha (`ResetSenha`) e arquivos no Storage são removidos.
- **RN 03 — Normalização Numérica de Peso e Telefone:** O peso do animal é opcional e pode ser digitado utilizando vírgula ou ponto como separador decimal (ex.: `4,5` ou `4.5`), sendo convertido para `float` antes do envio à API. O telefone é formatado visualmente com DDI e DDD (`(55) 44 444332211`), mas sanitizado para conter apenas dígitos numéricos ao ser enviado ao servidor.
- **RN 04 — Classificação de Status das Vacinas (Alertas de Vencimento):** Com base na data de reforço (`data_reforco`) comparada à data atual do sistema ($D_{\text{hoje}}$), o Dashboard classifica automaticamente as vacinas em:
  - **Atrasadas:** vacinas cuja data de reforço é anterior à data atual ($D_{\text{reforço}} < D_{\text{hoje}}$).
  - **Próximos 30 dias:** vacinas vigentes cuja data de reforço ocorrerá dentro da janela de até 30 dias a partir de hoje ($D_{\text{hoje}} \leq D_{\text{reforço}} \leq D_{\text{hoje}} + 30\text{ dias}$).
- **RN 05 — Padronização de Datas:** Todas as datas são apresentadas na interface no formato brasileiro (`DD/MM/AAAA`) e transmitidas/armazenadas no formato ISO 8601 (`AAAA-MM-DD`).
- **RN 06 — Obrigatoriedade dos Dados Essenciais do Pet:** Todo pet cadastrado ou editado deve possuir obrigatoriamente nome, espécie (*Cachorro* ou *Gato*) e sexo (`M` ou `F`), validados tanto na interface quanto nos endpoints da API.

---

## 4. Requisitos Não Funcionais

- **RNF 01 — Compatibilidade Multiplataforma e Layout Adaptativo:** A aplicação deve operar de maneira responsiva em smartphones Android/iOS, tablets/iPads e navegadores desktop a partir de uma única base React Native / Expo. Em telas largas ($\geq 1024\text{px}$), a navegação lateral permanece fixa à esquerda e o conteúdo é centralizado (`maxWidth: 860`); em telas menores ($< 1024\text{px}$), o menu recolhe-se automaticamente em drawer acessível via botão hambúrguer. Componentes de seleção e formulários utilizam quebra de linha responsiva (`flexWrap`) para evitar cortes em telas estreitas (ex.: `375px`).
- **RNF 02 — Padronização Visual e Tematização (Design System):** Toda a interface segue a identidade visual definida centralmente em `src/estilos/cores.ts` (`COLORS`, `getThemeColors(isDark, colorBlindMode, highContrast)` e `FONT_SCALE_MULTIPLIERS`), gerenciada pelo `ThemeContext`, utilizando ícones das bibliotecas `Ionicons` e `Feather` e estilos dinâmicos via `createStyles(colors, fontScale)`.
- **RNF 03 — Usabilidade, Acessibilidade e Feedback Claro:** Nenhuma ação crítica ou de confirmação utiliza alertas nativos bloqueantes do navegador (`window.alert`). Confirmações, alertas e exclusões utilizam `ModalFeedback`; erros de formulário seguem padrão único acessível via `MensagemErroCampo` (borda `colors.danger` sem fundo colorido, ícone `alert-circle-outline`, alinhamento à esquerda e `accessibilityRole="alert"`). Controles interativos de acessibilidade definem `accessibilityRole`, `accessibilityLabel` e `accessibilityState`.
- **RNF 04 — Manutenibilidade e Componentização:** O código-fonte é escrito em TypeScript, isolando componentes reutilizáveis (`LayoutPrincipal`, `MenuLateral`, `SeletorData`, `ModalFeedback`, `BarraAcessibilidadeAuth`, `MensagemErroCampo`) para evitar duplicação de estrutura entre telas.
- **RNF 05 — Segurança de Autenticação, Senhas, Storage e API:** Todas as rotas privadas da API exigem autenticação via JSON Web Token (JWT), utilizando `access_token` de curta duração (**15 minutos**) e `refresh_token` (**7 dias**) assinados com segredos distintos (`JWT_SECRET` e `JWT_REFRESH_SECRET`, mínimo de 32 caracteres em produção). É proibido armazenar tokens JWT em `localStorage` ou `AsyncStorage`: na **Web**, os tokens trafegam exclusivamente em cookies `HttpOnly` com `SameSite=Lax` (e `Secure` em produção, exigindo CORS com `credentials: true`); no **Mobile (Android/iOS)**, são persistidos no cofre criptografado do sistema via `expo-secure-store`. O `AsyncStorage` é utilizado exclusivamente para preferências não sensíveis de interface (tema, daltonismo, alto contraste e escala de fonte). O middleware de autenticação valida `tokenVersion` no banco e retorna `HTTP 401` para token ausente, expirado ou invalidado (por exemplo, após redefinição de senha no RF 09) e `HTTP 403` apenas para violações de autorização (anti-IDOR). As senhas são armazenadas exclusivamente como hashes `bcrypt` após aprovação em política de senha forte (mínimo de 12 caracteres, maiúscula, minúscula, número e caractere especial). Na recuperação de senha (RF 09), o código de 6 dígitos é armazenado apenas como hash SHA-256 em `ResetSenha`, com validade de **15 minutos**, limite máximo de **5 tentativas**, comparação via `crypto.timingSafeEqual`, envio autenticado via Nodemailer/Gmail SMTP (credenciais no `.env`) e verificação contra reutilização da própria senha atual (`bcrypt.compare`) executada somente após a validação do código. As fotos de usuários e pets são armazenadas no bucket privado **`saupets-arquivos`** do Supabase Storage (limite de **5 MB**, formatos restritos a `image/jpeg`, `image/png` e `image/webp`), com validação de *magic bytes* no backend, persistência apenas do caminho relativo no banco e acesso exclusivo via URLs assinadas temporárias (`createSignedUrl`, validade de **1 hora**). A chave privilegiada `SUPABASE_SERVICE_ROLE_KEY` permanece restrita ao backend. Endpoints sensíveis (cadastro, login, renovação de sessão, esqueci-senha, redefinir-senha e upload) contam com proteção contra abuso via *rate limiting* (`express-rate-limit`), retornando `HTTP 429` quando o limite é excedido (ex.: 5 req / 15 min em `/esqueci-senha`, 10 req / 15 min em `/redefinir-senha` e 20 req / 15 min em `/upload`). Em produção, o servidor habilita `app.set("trust proxy", 1)` para garantir a identificação correta do IP real atrás de proxies reversos.
- **RNF 06 — Testabilidade e Qualidade (E2E):** Os fluxos críticos da interface web são validados por testes automatizados ponta a ponta (E2E) com **Playwright** (TypeScript), configurados em `playwright.config.ts` e localizados em `tests/`: `cadastro.spec.ts`, `login.spec.ts`, `pets.spec.ts`, `vacinas.spec.ts` e `exclusao-conta.spec.ts`. A suíte executa sequencialmente (`workers: 1`, `fullyParallel: false`) para respeitar o *rate limiting* da API e carrega credenciais de teste via `.env` (`dotenv`, com `TEST_EMAIL` e `TEST_PASSWORD`; senhas com `#` devem ser definidas entre aspas).
