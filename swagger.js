// swagger.js
export const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "API SauPet",
    version: "1.0.0",
    description: "Documentação interativa da API REST do sistema SauPet para gerenciamento de tutores, pets e vacinas.",
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Servidor Local de Desenvolvimento",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Informe o token JWT retornado em POST /login",
      },
    },
  },
  security: [{ bearerAuth: [] }],
  tags: [
    { name: "Autenticação", description: "Login de usuários" },
    { name: "Usuários", description: "Gerenciamento de tutores" },
    { name: "Pets", description: "Gerenciamento de cães e gatos" },
    { name: "Vacinas", description: "Controle de doses e reforços" },
  ],
  paths: {
    "/login": {
      post: {
        tags: ["Autenticação"],
        summary: "Autenticar usuário",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "senha"],
                properties: {
                  email: { type: "string", example: "tutor@saupet.com" },
                  senha: { type: "string", example: "SenhaForte@2026" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Login realizado com sucesso" },
          401: { description: "Email ou senha incorretos" },
        },
      },
    },
    "/usuarios": {
      post: {
        tags: ["Usuários"],
        summary: "Cadastrar novo usuário",
        security: [],
        description: "Exige senha forte (mínimo 12 caracteres, maiúscula, minúscula, número e símbolo).",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "cpf", "email", "telefone", "senha"],
                properties: {
                  nome: { type: "string", example: "Breno Fernando" },
                  cpf: { type: "string", example: "12345678900" },
                  email: { type: "string", example: "breno@saupet.com" },
                  telefone: { type: "string", example: "45999999999" },
                  senha: { type: "string", example: "SenhaForte@2026" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Usuário criado com sucesso" },
          400: { description: "Dados inválidos, senha fraca ou usuário já existente" },
        },
      },
    },
    "/usuarios/{id}": {
      get: {
        tags: ["Usuários"],
        summary: "Buscar usuário por ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Dados do usuário" },
          404: { description: "Usuário não encontrado" },
        },
      },
      put: {
        tags: ["Usuários"],
        summary: "Atualizar dados do usuário",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nome: { type: "string" },
                  email: { type: "string" },
                  telefone: { type: "string" },
                  cpf: { type: "string" },
                  senha: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Usuário atualizado com sucesso" },
          404: { description: "Usuário não encontrado" },
        },
      },
      delete: {
        tags: ["Usuários"],
        summary: "Excluir conta do usuário",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Usuário deletado com sucesso" },
          404: { description: "Usuário não encontrado" },
        },
      },
    },
    "/pets": {
      post: {
        tags: ["Pets"],
        summary: "Cadastrar novo pet",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "tipo", "usuarioId"],
                properties: {
                  nome: { type: "string", example: "Thor" },
                  tipo: { type: "string", example: "Cachorro" },
                  sexo: { type: "string", example: "M" },
                  peso: { type: "number", example: 12.5 },
                  usuarioId: { type: "integer", example: 1 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Pet cadastrado com sucesso" },
        },
      },
    },
    "/pets/{usuarioId}": {
      get: {
        tags: ["Pets"],
        summary: "Listar pets de um usuário",
        parameters: [{ name: "usuarioId", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Lista de pets vinculados ao usuário" },
        },
      },
    },
    "/pets/{id}": {
      put: {
        tags: ["Pets"],
        summary: "Atualizar informações do pet",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nome: { type: "string" },
                  tipo: { type: "string" },
                  sexo: { type: "string" },
                  peso: { type: "number" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Pet atualizado com sucesso" },
        },
      },
      delete: {
        tags: ["Pets"],
        summary: "Excluir pet",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Pet excluído com sucesso" },
        },
      },
    },
    "/vacinas": {
      post: {
        tags: ["Vacinas"],
        summary: "Cadastrar nova vacina",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["pet_id", "nome_vacina", "data_aplicacao"],
                properties: {
                  pet_id: { type: "integer", example: 1 },
                  nome_vacina: { type: "string", example: "Antirrábica" },
                  data_aplicacao: { type: "string", format: "date", example: "2026-12-09" },
                  data_reforco: { type: "string", format: "date", example: "2027-12-09" },
                  veterinario: { type: "string", example: "Dr. Carlos" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Vacina cadastrada com sucesso" },
        },
      },
    },
    "/vacinas/{usuarioId}": {
      get: {
        tags: ["Vacinas"],
        summary: "Listar vacinas de todos os pets de um usuário",
        parameters: [{ name: "usuarioId", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Lista de vacinas com o nome do pet incluído" },
        },
      },
    },
    "/vacinas/{id}": {
      put: {
        tags: ["Vacinas"],
        summary: "Atualizar registro de vacina",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nome_vacina: { type: "string" },
                  data_aplicacao: { type: "string", format: "date" },
                  data_reforco: { type: "string", format: "date" },
                  veterinario: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Vacina atualizada com sucesso" },
        },
      },
      delete: {
        tags: ["Vacinas"],
        summary: "Excluir vacina",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: {
          200: { description: "Vacina excluída com sucesso" },
        },
      },
    },
  },
};