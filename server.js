// server.js
import "dotenv/config";
import express from "express";
import crypto from "crypto";
import nodemailer from "nodemailer";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import swaggerUi from "swagger-ui-express";
import { swaggerDocument } from "./swagger.js";

const app = express();
const IS_PRODUCTION = process.env.NODE_ENV === "production";

if (IS_PRODUCTION) {
  app.set("trust proxy", 1);
}

const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    : null;
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "saupets-arquivos";
const SIGNED_URL_EXPIRES_IN = 3600; // 1 hora

const MIME_EXTENSAO_MAP = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const ALLOWED_MIME_TYPES = new Set(Object.keys(MIME_EXTENSAO_MAP));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error(
          "Formato de imagem não suportado. Use JPEG, PNG ou WebP."
        )
      );
    }
  },
});

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

const mailTransporter =
  process.env.EMAIL_USER && process.env.EMAIL_PASS
    ? nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      })
    : null;

// Em produção, impede o startup se JWT_SECRET estiver ausente ou curta
const envJwtSecret = process.env.JWT_SECRET?.trim();
if (IS_PRODUCTION && (!envJwtSecret || envJwtSecret.length < 32)) {
  console.error(
    "❌ Erro fatal: defina JWT_SECRET com pelo menos 32 caracteres em produção."
  );
  process.exit(1);
}

const JWT_SECRET =
  envJwtSecret || "saupet_dev_secret_key_change_in_production";

const envJwtRefreshSecret = process.env.JWT_REFRESH_SECRET?.trim();
if (
  IS_PRODUCTION &&
  (!envJwtRefreshSecret || envJwtRefreshSecret.length < 32)
) {
  console.error(
    "❌ Erro fatal: defina JWT_REFRESH_SECRET com pelo menos 32 caracteres em produção."
  );
  process.exit(1);
}

const JWT_REFRESH_SECRET =
  envJwtRefreshSecret || `${JWT_SECRET}_refresh_dev`;

const ACCESS_TOKEN_EXPIRES_IN = "15m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";
const ACCESS_TOKEN_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutos
const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

// Headers HTTP de segurança aplicados antes das rotas
app.use(helmet());

// Restringe origens CORS via CORS_ORIGINS; em dev mantém portas padrão do Expo
const origensPermitidas = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(",")
      .map((origem) => origem.trim())
      .filter(Boolean)
  : ["http://localhost:8081", "http://localhost:19006"];

app.use(
  cors({
    origin: (origin, callback) => {
      // Permite clientes nativos/CLI sem header Origin ou origens autorizadas
      if (!origin || origensPermitidas.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origem não permitida pelo CORS."));
    },
    credentials: true, // Necessário para envio/recebimento de cookies HttpOnly na Web
  })
);
app.use(cookieParser());
app.use(express.json());

if (!IS_PRODUCTION) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

// =======================
// Rate Limiting (Hardening)
// =======================
// Limita tentativas de login para mitigar força bruta
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // máximo de 10 tentativas por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de login. Tente novamente em 15 minutos.",
  },
});

// Limita criação de contas para mitigar enumeração e spam
const cadastroLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 5, // máximo de 5 cadastros por hora por IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de cadastro. Tente novamente em 1 hora.",
  },
});

// Limita solicitações de código de redefinição de senha
const esqueciSenhaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error:
      "Muitas solicitações de redefinição de senha. Tente novamente em 15 minutos.",
  },
});

// Limita tentativas de confirmação do código de redefinição
const redefinirSenhaLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Muitas tentativas de redefinição. Tente novamente em 15 minutos.",
  },
});

// Limita uploads por usuário autenticado (vindo de req.user via JWT) ou IP (com suporte seguro a IPv6)
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 20, // máximo de 20 uploads a cada 15 minutos
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip),
  message: {
    error: "Limite de uploads atingido. Tente novamente em alguns minutos.",
  },
});

// Limita renovações de sessão para mitigar abuso no /refresh
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Muitas requisições de renovação de sessão. Tente novamente em breve.",
  },
});

// =======================
// Helpers de Autenticação (JWT + Cookies HttpOnly)
// =======================
function gerarTokens(usuario) {
  const payload = {
    id: usuario.id,
    email: usuario.email,
    tokenVersion: usuario.tokenVersion ?? 0,
  };
  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN,
  });
  return { accessToken, refreshToken };
}

function definirCookiesAuth(res, accessToken, refreshToken) {
  const opcoesBase = {
    httpOnly: true, // Impede leitura via JavaScript (mitiga XSS)
    secure: IS_PRODUCTION, // true em HTTPS (produção); false em localhost HTTP
    sameSite: "lax",
  };

  res.cookie("access_token", accessToken, {
    ...opcoesBase,
    maxAge: ACCESS_TOKEN_MAX_AGE_MS,
  });

  res.cookie("refresh_token", refreshToken, {
    ...opcoesBase,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
    path: "/refresh", // Enviado apenas para a rota de renovação
  });
}

function limparCookiesAuth(res) {
  const opcoesBase = {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "lax",
  };

  res.clearCookie("access_token", opcoesBase);
  res.clearCookie("refresh_token", { ...opcoesBase, path: "/refresh" });
}

// =======================
// Middleware JWT (Cookie HttpOnly ou Authorization Bearer)
// =======================
function autenticarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  const token = req.cookies?.access_token || bearerToken;
  if (!token) {
    return res
      .status(401)
      .json({ error: "Token de autenticação não fornecido." });
  }

  jwt.verify(token, JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: "Token inválido ou expirado." });
    }
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id: Number(decoded.id) },
        select: { id: true, tokenVersion: true },
      });
      if (!usuario || decoded.tokenVersion !== usuario.tokenVersion) {
        return res.status(401).json({ error: "Token inválido ou expirado." });
      }
      req.user = decoded;
      next();
    } catch (dbError) {
      logErro("Erro ao validar tokenVersion", dbError);
      return res.status(500).json({ error: "Erro ao validar autenticação." });
    }
  });
}

function exigirMesmoUsuario(
  paramName = "id",
  mensagem = "Acesso negado: recurso pertence a outro usuário."
) {
  return (req, res, next) => {
    if (Number(req.params[paramName]) !== Number(req.user.id)) {
      return res.status(403).json({ error: mensagem });
    }
    next();
  };
}

// =======================
// Funções auxiliares
// =======================
// Sanitiza logs em produção para evitar vazamento de detalhes internos/dados pessoais
function logErro(contexto, error) {
  if (IS_PRODUCTION) {
    console.error(`❌ ${contexto}:`, {
      message: error?.message || "Erro desconhecido",
      code: error?.code || undefined,
    });
  } else {
    console.error(`❌ ${contexto}:`, error);
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIPOS_ANIMAL_VALIDOS = new Set(["Cachorro", "Gato"]);

function validarEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

function validarCpf(cpf) {
  if (typeof cpf !== "string") return false;
  const digitos = cpf.replace(/\D/g, "");
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) return false;

  let soma = 0;
  for (let i = 0; i < 9; i++) soma += Number(digitos[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[9])) return false;

  soma = 0;
  for (let i = 0; i < 10; i++) soma += Number(digitos[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(digitos[10]);
}

function validarTelefone(telefone) {
  if (typeof telefone !== "string") return false;
  const digitos = telefone.replace(/\D/g, "");
  return digitos.length >= 10 && digitos.length <= 13;
}

function normalizarPeso(peso) {
  if (peso === undefined) return { ok: true, valor: undefined };
  if (peso === null || peso === "") return { ok: true, valor: null };
  const num = Number(peso);
  if (!Number.isFinite(num) || num < 0) return { ok: false, valor: null };
  return { ok: true, valor: num };
}

function parseDataValidada(dateStr) {
  if (dateStr === undefined) return { ok: true, valor: undefined };
  if (dateStr === null || dateStr === "") return { ok: true, valor: null };
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return { ok: false, valor: null };
  return { ok: true, valor: d };
}

function hashCodigoReset(codigo) {
  return crypto
    .createHash("sha256")
    .update(String(codigo).trim())
    .digest("hex");
}

function compararHashesSeguros(hashA, hashB) {
  const bufA = Buffer.from(hashA, "hex");
  const bufB = Buffer.from(hashB, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function escapeHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Helpers anti-IDOR com select mínimo para reutilização entre rotas
async function buscarPetDoUsuario(petId, usuarioId, res) {
  const idNum = Number(petId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    res.status(400).json({ error: "ID do pet inválido." });
    return null;
  }

  const pet = await prisma.pet.findUnique({
    where: { id: idNum },
    select: {
      id: true,
      usuario_id: true,
      nome: true,
      tipo: true,
      sexo: true,
      peso: true,
      foto_url: true,
    },
  });

  if (!pet) {
    res.status(404).json({ error: "Pet não encontrado." });
    return null;
  }
  if (pet.usuario_id !== Number(usuarioId)) {
    res
      .status(403)
      .json({ error: "Acesso negado: este pet pertence a outro usuário." });
    return null;
  }
  return pet;
}

async function buscarVacinaDoUsuario(vacinaId, usuarioId, res) {
  const idNum = Number(vacinaId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    res.status(400).json({ error: "ID da vacina inválido." });
    return null;
  }

  const vacina = await prisma.vacina.findUnique({
    where: { id: idNum },
    select: {
      id: true,
      nome_vacina: true,
      data_aplicacao: true,
      data_reforco: true,
      veterinario: true,
      pet: { select: { usuario_id: true } },
    },
  });

  if (!vacina) {
    res.status(404).json({ error: "Vacina não encontrada." });
    return null;
  }
  if (vacina.pet.usuario_id !== Number(usuarioId)) {
    res
      .status(403)
      .json({ error: "Acesso negado: esta vacina pertence a outro usuário." });
    return null;
  }
  return vacina;
}

function validarSenhaForte(senha) {
  if (typeof senha !== "string") return false;
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{12,}$/;
  return regex.test(senha);
}

function mascararCpf(cpf) {
  if (!cpf) return null;
  const digitos = String(cpf).replace(/\D/g, "");
  if (digitos.length !== 11) {
    return "***.***.***-**";
  }
  return `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
}

// Verifica os magic bytes reais do arquivo para impedir spoofing de Content-Type
function validarMagicBytes(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }

  return false;
}

// Extrai o caminho relativo dentro do bucket (aceita path direto ou URL pública/assinada)
function extrairCaminhoDoBucket(valor) {
  if (!valor || typeof valor !== "string") return null;
  const limpo = valor.trim();
  if (!limpo || limpo.includes("..")) return null;

  if (!limpo.startsWith("http://") && !limpo.startsWith("https://")) {
    return limpo.replace(/^\/+/, "");
  }

  const match = limpo.match(
    new RegExp(`/storage/v1/object/(?:public|sign)/${SUPABASE_BUCKET}/([^?]+)`)
  );
  return match ? decodeURIComponent(match[1]) : null;
}

// Aceita apenas null, caminho relativo ou URL do bucket na pasta do próprio usuário
function validarFotoUrl(valor, userId) {
  if (valor === null) return true;
  if (typeof valor !== "string") return false;
  const caminho = extrairCaminhoDoBucket(valor);
  if (!caminho) return false;
  return caminho.startsWith(`${Number(userId)}/`);
}

async function gerarUrlAssinada(valor) {
  if (!valor || !supabase) return null;
  const caminho = extrairCaminhoDoBucket(valor);
  if (!caminho) return null;

  const { data, error } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .createSignedUrl(caminho, SIGNED_URL_EXPIRES_IN);

  if (error) {
    logErro("Erro ao gerar URL assinada", error);
    return null;
  }
  return data.signedUrl;
}

async function removerFotosDoBucket(fotoUrls) {
  if (!supabase) return;
  try {
    const caminhos = [
      ...new Set(
        (Array.isArray(fotoUrls) ? fotoUrls : [fotoUrls])
          .map(extrairCaminhoDoBucket)
          .filter(Boolean)
      ),
    ];

    if (caminhos.length === 0) return;

    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .remove(caminhos);

    if (error) {
      console.error("❌ Erro ao remover foto(s) do bucket:", error.message);
    }
  } catch (err) {
    console.error("❌ Falha ao processar remoção de foto(s):", err);
  }
}

async function limparPastaDoUsuario(usuarioId) {
  if (!supabase) return;
  try {
    const pasta = String(usuarioId);
    const { data: arquivos, error: listError } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .list(pasta, { limit: 1000 });

    if (listError) {
      console.error(
        "❌ Erro ao listar arquivos da pasta do usuário:",
        listError.message
      );
      return;
    }

    if (!arquivos || arquivos.length === 0) return;

    const caminhos = arquivos.map((arquivo) => `${pasta}/${arquivo.name}`);
    const { error: removeError } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .remove(caminhos);

    if (removeError) {
      console.error(
        "❌ Erro ao remover arquivos da pasta do usuário:",
        removeError.message
      );
    }
  } catch (err) {
    console.error("❌ Falha ao limpar pasta do usuário no bucket:", err);
  }
}

// =======================
// Usuários & Autenticação
// =======================

// Criar novo usuário (público + rate limit)
app.post("/usuarios", cadastroLimiter, async (req, res) => {
  try {
    const { nome, cpf, email, telefone, senha } = req.body;

    if (
      !nome ||
      !String(nome).trim() ||
      !cpf ||
      !email ||
      !telefone ||
      !senha
    ) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios." });
    }

    if (!validarEmail(email)) {
      return res.status(400).json({ error: "E-mail inválido." });
    }

    if (!validarCpf(cpf)) {
      return res.status(400).json({ error: "CPF inválido." });
    }

    if (!validarTelefone(telefone)) {
      return res.status(400).json({ error: "Telefone inválido." });
    }

    if (!validarSenhaForte(senha)) {
      return res.status(400).json({
        error:
          "A senha deve ter no mínimo 12 caracteres, incluindo maiúscula, minúscula, número e símbolo.",
      });
    }

    const emailLimpo = email.trim().toLowerCase();
    const telefoneLimpo = telefone.replace(/\D/g, "");
    const cpfLimpo = cpf.trim();

    const usuarioExistente = await prisma.usuario.findFirst({
      where: { OR: [{ email: emailLimpo }, { cpf: cpfLimpo }] },
      select: { id: true },
    });

    if (usuarioExistente) {
      return res.status(400).json({ error: "Usuário já existe." });
    }

    const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);

    const novoUsuario = await prisma.usuario.create({
      data: {
        nome: String(nome).trim(),
        cpf: cpfLimpo,
        email: emailLimpo,
        telefone: telefoneLimpo,
        senha: senhaHash,
      },
      select: { id: true },
    });

    res.status(201).json({ id: novoUsuario.id });
  } catch (error) {
    logErro("Erro ao cadastrar usuário", error);
    res.status(500).json({ error: "Erro ao cadastrar usuário" });
  }
});

// Login (público + rate limit + JWT curto + Refresh Token + Cookies HttpOnly)
app.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({ error: "E-mail e senha são obrigatórios." });
    }

    const emailLimpo = email.trim().toLowerCase();

    const usuario = await prisma.usuario.findFirst({
      where: { email: emailLimpo },
      select: {
        id: true,
        nome: true,
        email: true,
        telefone: true,
        cpf: true,
        foto_url: true,
        senha: true,
        tokenVersion: true,
      },
    });
    if (!usuario) {
      return res.status(401).json({ error: "Email ou senha incorretos." });
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
      return res.status(401).json({ error: "Email ou senha incorretos." });
    }

    const { accessToken, refreshToken } = gerarTokens(usuario);
    definirCookiesAuth(res, accessToken, refreshToken);

    res.json({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      cpf: mascararCpf(usuario.cpf),
      foto_url: await gerarUrlAssinada(usuario.foto_url),
      token: accessToken, // compatibilidade com clientes antigos
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logErro("Erro ao fazer login", error);
    res.status(500).json({ error: "Erro ao fazer login" });
  }
});

// Renovação de sessão (via cookie HttpOnly na Web ou body no Mobile)
app.post("/refresh", refreshLimiter, (req, res) => {
  const refreshToken =
    req.cookies?.refresh_token || req.body?.refreshToken || null;

  if (!refreshToken) {
    return res.status(401).json({ error: "Refresh token não fornecido." });
  }

  jwt.verify(refreshToken, JWT_REFRESH_SECRET, async (err, decoded) => {
    if (err) {
      limparCookiesAuth(res);
      return res
        .status(403)
        .json({ error: "Refresh token inválido ou expirado." });
    }

    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id: Number(decoded.id) },
        select: { id: true, email: true, tokenVersion: true },
      });

      if (!usuario || decoded.tokenVersion !== usuario.tokenVersion) {
        limparCookiesAuth(res);
        return res
          .status(403)
          .json({ error: "Refresh token inválido ou expirado." });
      }

      const novos = gerarTokens(usuario);
      definirCookiesAuth(res, novos.accessToken, novos.refreshToken);

      return res.json({
        token: novos.accessToken,
        accessToken: novos.accessToken,
        refreshToken: novos.refreshToken,
      });
    } catch (dbError) {
      logErro("Erro ao renovar sessão", dbError);
      return res.status(500).json({ error: "Erro ao renovar sessão." });
    }
  });
});

// Logout (limpa os cookies HttpOnly no navegador)
app.post("/logout", (_req, res) => {
  limparCookiesAuth(res);
  res.json({ message: "Logout realizado com sucesso." });
});

// Buscar usuário por ID (protegido + anti-IDOR)
app.get(
  "/usuarios/:id",
  autenticarToken,
  exigirMesmoUsuario("id"),
  async (req, res) => {
    try {
      const usuario = await prisma.usuario.findUnique({
        where: { id: Number(req.user.id) },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          cpf: true,
          foto_url: true,
        },
      });
      if (!usuario) {
        return res.status(404).json({ error: "Usuário não encontrado" });
      }

      res.json({
        ...usuario,
        cpf: mascararCpf(usuario.cpf),
        foto_url: await gerarUrlAssinada(usuario.foto_url),
      });
    } catch (error) {
      logErro("Erro ao buscar usuário", error);
      res.status(500).json({ error: "Erro ao buscar usuário" });
    }
  }
);

// Atualizar dados do usuário (protegido + anti-IDOR)
app.put(
  "/usuarios/:id",
  autenticarToken,
  exigirMesmoUsuario("id"),
  async (req, res) => {
    try {
      const { nome, email, telefone, senha, cpf, foto_url } = req.body;

      const fotoUrlNormalizada =
        foto_url === undefined ? undefined : foto_url || null;
      if (
        fotoUrlNormalizada !== undefined &&
        !validarFotoUrl(fotoUrlNormalizada, req.user.id)
      ) {
        return res.status(400).json({ error: "URL de foto inválida." });
      }

      const fotoPath =
        fotoUrlNormalizada === undefined
          ? undefined
          : fotoUrlNormalizada
            ? extrairCaminhoDoBucket(fotoUrlNormalizada)
            : null;

      const usuarioExistente = await prisma.usuario.findUnique({
        where: { id: Number(req.user.id) },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          cpf: true,
          senha: true,
          foto_url: true,
        },
      });
      if (!usuarioExistente) {
        return res.status(404).json({ error: "Usuário não encontrado." });
      }

      if (nome !== undefined && !String(nome).trim()) {
        return res.status(400).json({ error: "O nome não pode ser vazio." });
      }

      if (email !== undefined && !validarEmail(email)) {
        return res.status(400).json({ error: "E-mail inválido." });
      }

      if (telefone !== undefined && !validarTelefone(telefone)) {
        return res.status(400).json({ error: "Telefone inválido." });
      }

      const cpfNaoMascarado =
        typeof cpf === "string" && cpf.trim() !== "" && !cpf.includes("*");
      if (cpfNaoMascarado && !validarCpf(cpf)) {
        return res.status(400).json({ error: "CPF inválido." });
      }

      const emailFinal =
        email !== undefined ? email.trim().toLowerCase() : usuarioExistente.email;
      const cpfNovo = cpfNaoMascarado ? cpf.trim() : usuarioExistente.cpf;

      const conflito = await prisma.usuario.findFirst({
        where: {
          id: { not: Number(req.user.id) },
          OR: [{ email: emailFinal }, { cpf: cpfNovo }],
        },
        select: { id: true },
      });
      if (conflito) {
        return res
          .status(409)
          .json({ error: "E-mail ou CPF já está em uso por outro usuário." });
      }

      let senhaFinal = usuarioExistente.senha;
      if (senha) {
        if (!validarSenhaForte(senha)) {
          return res.status(400).json({
            error:
              "A nova senha deve ter no mínimo 12 caracteres, maiúscula, minúscula, número e símbolo.",
          });
        }
        senhaFinal = await bcrypt.hash(senha, SALT_ROUNDS);
      }

      const usuarioAtualizado = await prisma.usuario.update({
        where: { id: Number(req.user.id) },
        data: {
          nome: nome !== undefined ? String(nome).trim() : usuarioExistente.nome,
          email: emailFinal,
          telefone:
            telefone !== undefined
              ? telefone.replace(/\D/g, "")
              : usuarioExistente.telefone,
          senha: senhaFinal,
          cpf: cpfNovo,
          foto_url:
            fotoPath !== undefined ? fotoPath : usuarioExistente.foto_url,
        },
        select: {
          id: true,
          nome: true,
          email: true,
          telefone: true,
          cpf: true,
          foto_url: true,
        },
      });

      if (
        fotoPath !== undefined &&
        usuarioExistente.foto_url &&
        usuarioExistente.foto_url !== fotoPath
      ) {
        await removerFotosDoBucket(usuarioExistente.foto_url);
      }

      res.json({
        ...usuarioAtualizado,
        cpf: mascararCpf(usuarioAtualizado.cpf),
        foto_url: await gerarUrlAssinada(usuarioAtualizado.foto_url),
      });
    } catch (error) {
      if (error?.code === "P2002") {
        return res
          .status(409)
          .json({ error: "E-mail ou CPF já está em uso por outro usuário." });
      }
      logErro("Erro ao atualizar usuário", error);
      res.status(500).json({ error: "Erro ao atualizar usuário" });
    }
  }
);

// Deletar usuário (protegido + anti-IDOR)
app.delete(
  "/usuarios/:id",
  autenticarToken,
  exigirMesmoUsuario("id"),
  async (req, res) => {
    try {
      const usuarioExistente = await prisma.usuario.findUnique({
        where: { id: Number(req.user.id) },
        select: { id: true },
      });
      if (!usuarioExistente) {
        return res.status(404).json({ error: "Usuário não encontrado" });
      }

      await prisma.usuario.delete({ where: { id: Number(req.user.id) } });
      await limparPastaDoUsuario(req.user.id);
      limparCookiesAuth(res);

      res.json({ message: "Usuário deletado com sucesso" });
    } catch (error) {
      logErro("Erro ao deletar usuário", error);
      res.status(500).json({ error: "Erro ao deletar usuário" });
    }
  }
);

// =======================
// Upload de Fotos (Supabase Storage)
// =======================
app.post("/upload", autenticarToken, uploadLimiter, (req, res) => {
  upload.single("foto")(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || "Erro no upload." });
    }

    if (!req.file) {
      return res.status(400).json({ error: "Nenhum arquivo enviado." });
    }

    if (!supabase) {
      return res
        .status(500)
        .json({ error: "Supabase Storage não configurado no servidor." });
    }

    try {
      if (!validarMagicBytes(req.file.buffer, req.file.mimetype)) {
        return res.status(400).json({
          error: "Conteúdo do arquivo não corresponde a uma imagem válida.",
        });
      }

      const ext = MIME_EXTENSAO_MAP[req.file.mimetype];
      const filePath = `${req.user.id}/${crypto.randomUUID()}${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false,
        });

      if (uploadError) {
        logErro("Erro no upload para o Supabase", uploadError);
        return res
          .status(500)
          .json({ error: "Erro ao salvar imagem no Supabase Storage." });
      }

      const { data, error: signError } = await supabase.storage
        .from(SUPABASE_BUCKET)
        .createSignedUrl(filePath, SIGNED_URL_EXPIRES_IN);

      if (signError) {
        logErro("Erro ao assinar URL da imagem", signError);
        return res
          .status(500)
          .json({ error: "Erro ao gerar link da imagem." });
      }

      return res.status(201).json({ url: data.signedUrl, path: filePath });
    } catch (error) {
      logErro("Erro inesperado no upload", error);
      return res.status(500).json({ error: "Erro ao processar upload." });
    }
  });
});

// =======================
// Pets (protegido + anti-IDOR)
// =======================
app.post("/pets", autenticarToken, async (req, res) => {
  try {
    const { nome, tipo, sexo, peso, foto_url, usuarioId } = req.body;

    if (usuarioId !== undefined && Number(usuarioId) !== Number(req.user.id)) {
      return res.status(403).json({
        error: "Acesso negado: não é permitido criar pet para outro usuário.",
      });
    }

    if (
      !nome ||
      !String(nome).trim() ||
      !TIPOS_ANIMAL_VALIDOS.has(tipo) ||
      !["M", "F"].includes(sexo)
    ) {
      return res.status(400).json({
        error:
          "Nome, tipo de animal válido e sexo ('M' ou 'F') são obrigatórios.",
      });
    }

    const pesoValidado = normalizarPeso(peso);
    if (!pesoValidado.ok) {
      return res.status(400).json({
        error: "O peso deve ser um número finito maior ou igual a zero.",
      });
    }

    const fotoUrlNormalizada = foto_url ? foto_url : null;
    if (!validarFotoUrl(fotoUrlNormalizada, req.user.id)) {
      return res.status(400).json({ error: "URL de foto inválida." });
    }

    const fotoPath = fotoUrlNormalizada
      ? extrairCaminhoDoBucket(fotoUrlNormalizada)
      : null;

    const novoPet = await prisma.pet.create({
      data: {
        nome: String(nome).trim(),
        tipo,
        sexo,
        peso: pesoValidado.valor ?? null,
        foto_url: fotoPath,
        usuario_id: Number(req.user.id),
      },
    });

    res.json({
      ...novoPet,
      foto_url: await gerarUrlAssinada(novoPet.foto_url),
    });
  } catch (error) {
    logErro("Erro ao cadastrar pet", error);
    res.status(500).json({ error: "Erro ao cadastrar pet" });
  }
});

app.get(
  "/pets/:usuarioId",
  autenticarToken,
  exigirMesmoUsuario(
    "usuarioId",
    "Acesso negado: pets pertencem a outro usuário."
  ),
  async (req, res) => {
    try {
      const pets = await prisma.pet.findMany({
        where: { usuario_id: Number(req.user.id) },
      });

      const petsComUrl = await Promise.all(
        pets.map(async (pet) => ({
          ...pet,
          foto_url: await gerarUrlAssinada(pet.foto_url),
        }))
      );

      res.json(petsComUrl);
    } catch (error) {
      logErro("Erro ao buscar pets", error);
      res.status(500).json({ error: "Erro ao buscar pets" });
    }
  }
);

// Atualizar pet
app.put("/pets/:id", autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, tipo, sexo, peso, foto_url } = req.body;

    const petExistente = await buscarPetDoUsuario(id, req.user.id, res);
    if (!petExistente) return;

    if (nome !== undefined && !String(nome).trim()) {
      return res
        .status(400)
        .json({ error: "O nome do pet não pode ser vazio." });
    }

    if (tipo !== undefined && !TIPOS_ANIMAL_VALIDOS.has(tipo)) {
      return res.status(400).json({ error: "Tipo de animal inválido." });
    }

    if (sexo !== undefined && !["M", "F"].includes(sexo)) {
      return res
        .status(400)
        .json({ error: "O sexo do pet deve ser 'M' ou 'F'." });
    }

    const pesoValidado = normalizarPeso(peso);
    if (!pesoValidado.ok) {
      return res.status(400).json({
        error: "O peso deve ser um número finito maior ou igual a zero.",
      });
    }

    const fotoUrlNormalizada =
      foto_url === undefined ? undefined : foto_url || null;
    if (
      fotoUrlNormalizada !== undefined &&
      !validarFotoUrl(fotoUrlNormalizada, req.user.id)
    ) {
      return res.status(400).json({ error: "URL de foto inválida." });
    }

    const fotoPath =
      fotoUrlNormalizada === undefined
        ? undefined
        : fotoUrlNormalizada
          ? extrairCaminhoDoBucket(fotoUrlNormalizada)
          : null;

    const petAtualizado = await prisma.pet.update({
      where: { id: petExistente.id },
      data: {
        nome: nome !== undefined ? String(nome).trim() : petExistente.nome,
        tipo: tipo !== undefined ? tipo : petExistente.tipo,
        sexo: sexo ?? petExistente.sexo,
        peso:
          pesoValidado.valor !== undefined
            ? pesoValidado.valor
            : petExistente.peso,
        foto_url:
          fotoPath !== undefined ? fotoPath : petExistente.foto_url,
      },
    });

    if (
      fotoPath !== undefined &&
      petExistente.foto_url &&
      petExistente.foto_url !== fotoPath
    ) {
      await removerFotosDoBucket(petExistente.foto_url);
    }

    res.json({
      ...petAtualizado,
      foto_url: await gerarUrlAssinada(petAtualizado.foto_url),
    });
  } catch (error) {
    logErro("Erro ao atualizar pet", error);
    res.status(500).json({ error: "Erro ao atualizar pet" });
  }
});

// Deletar pet
app.delete("/pets/:id", autenticarToken, async (req, res) => {
  try {
    const petExistente = await buscarPetDoUsuario(
      req.params.id,
      req.user.id,
      res
    );
    if (!petExistente) return;

    await prisma.pet.delete({ where: { id: petExistente.id } });
    await removerFotosDoBucket(petExistente.foto_url);

    res.json({ message: "Pet excluído com sucesso." });
  } catch (error) {
    logErro("Erro ao deletar pet", error);
    res.status(500).json({ error: "Erro ao deletar pet." });
  }
});

// =======================
// Vacinas (CRUD completo + protegido + anti-IDOR)
// =======================

// Criar vacina
app.post("/vacinas", autenticarToken, async (req, res) => {
  try {
    const { pet_id, nome_vacina, data_aplicacao, data_reforco, veterinario } =
      req.body;

    const pet = await buscarPetDoUsuario(pet_id, req.user.id, res);
    if (!pet) return;

    if (!nome_vacina || !String(nome_vacina).trim()) {
      return res
        .status(400)
        .json({ error: "O nome da vacina é obrigatório." });
    }

    const dataAplicacaoValidada = parseDataValidada(data_aplicacao);
    const dataReforcoValidada = parseDataValidada(data_reforco);
    if (!dataAplicacaoValidada.ok || !dataReforcoValidada.ok) {
      return res
        .status(400)
        .json({ error: "Formato de data inválido para a vacina." });
    }

    const novaVacina = await prisma.vacina.create({
      data: {
        pet_id: pet.id,
        nome_vacina: String(nome_vacina).trim(),
        data_aplicacao: dataAplicacaoValidada.valor ?? null,
        data_reforco: dataReforcoValidada.valor ?? null,
        veterinario: veterinario ? String(veterinario).trim() : null,
      },
    });

    res.json(novaVacina);
  } catch (error) {
    logErro("Erro ao cadastrar vacina", error);
    res.status(500).json({ error: "Erro ao cadastrar vacina" });
  }
});

// Listar vacinas de um usuário
app.get(
  "/vacinas/:usuarioId",
  autenticarToken,
  exigirMesmoUsuario(
    "usuarioId",
    "Acesso negado: vacinas pertencem a outro usuário."
  ),
  async (req, res) => {
    try {
      const vacinas = await prisma.vacina.findMany({
        where: { pet: { usuario_id: Number(req.user.id) } },
        include: { pet: { select: { nome: true } } },
      });
      res.json(vacinas);
    } catch (error) {
      logErro("Erro ao buscar vacinas", error);
      res.status(500).json({ error: "Erro ao buscar vacinas" });
    }
  }
);

// Atualizar vacina
app.put("/vacinas/:id", autenticarToken, async (req, res) => {
  try {
    const { nome_vacina, data_aplicacao, data_reforco, veterinario } = req.body;

    const vacinaExistente = await buscarVacinaDoUsuario(
      req.params.id,
      req.user.id,
      res
    );
    if (!vacinaExistente) return;

    if (nome_vacina !== undefined && !String(nome_vacina).trim()) {
      return res
        .status(400)
        .json({ error: "O nome da vacina não pode ser vazio." });
    }

    const dataAplicacaoValidada = parseDataValidada(data_aplicacao);
    const dataReforcoValidada = parseDataValidada(data_reforco);
    if (!dataAplicacaoValidada.ok || !dataReforcoValidada.ok) {
      return res
        .status(400)
        .json({ error: "Formato de data inválido para a vacina." });
    }

    const vacinaAtualizada = await prisma.vacina.update({
      where: { id: vacinaExistente.id },
      data: {
        nome_vacina:
          nome_vacina !== undefined
            ? String(nome_vacina).trim()
            : vacinaExistente.nome_vacina,
        data_aplicacao:
          dataAplicacaoValidada.valor !== undefined
            ? dataAplicacaoValidada.valor
            : vacinaExistente.data_aplicacao,
        data_reforco:
          dataReforcoValidada.valor !== undefined
            ? dataReforcoValidada.valor
            : vacinaExistente.data_reforco,
        veterinario:
          veterinario !== undefined
            ? veterinario
              ? String(veterinario).trim()
              : null
            : vacinaExistente.veterinario,
      },
    });

    res.json(vacinaAtualizada);
  } catch (error) {
    logErro("Erro ao atualizar vacina", error);
    res.status(500).json({ error: "Erro ao atualizar vacina" });
  }
});

// Deletar vacina
app.delete("/vacinas/:id", autenticarToken, async (req, res) => {
  try {
    const vacinaExistente = await buscarVacinaDoUsuario(
      req.params.id,
      req.user.id,
      res
    );
    if (!vacinaExistente) return;

    await prisma.vacina.delete({ where: { id: vacinaExistente.id } });
    res.json({ message: "Vacina excluída com sucesso." });
  } catch (error) {
    logErro("Erro ao deletar vacina", error);
    res.status(500).json({ error: "Erro ao deletar vacina." });
  }
});

// =======================
// Recuperação de Senha
// =======================

// Solicitar código de 6 dígitos por e-mail (público + rate limit)
app.post("/esqueci-senha", esqueciSenhaLimiter, async (req, res) => {
  const mensagemGenerica =
    "Se o e-mail estiver cadastrado, enviaremos um código de 6 dígitos para redefinir sua senha.";

  try {
    const { email } = req.body;
    if (!validarEmail(email)) {
      return res.status(400).json({ error: "Informe um e-mail válido." });
    }

    const emailLimpo = email.trim().toLowerCase();
    const usuario = await prisma.usuario.findUnique({
      where: { email: emailLimpo },
      select: { id: true, nome: true, email: true },
    });

    if (usuario) {
      await prisma.resetSenha.deleteMany({
        where: { usuario_id: usuario.id },
      });

      const codigo = String(crypto.randomInt(100000, 1000000));
      const codigoHash = hashCodigoReset(codigo);
      const expiraEm = new Date(Date.now() + 15 * 60 * 1000);

      await prisma.resetSenha.create({
        data: {
          usuario_id: usuario.id,
          codigo_hash: codigoHash,
          expira_em: expiraEm,
          tentativas: 0,
        },
      });

      if (mailTransporter) {
        try {
          await mailTransporter.sendMail({
            from: `"SauPet" <${process.env.EMAIL_USER}>`,
            to: usuario.email,
            subject: "Código para redefinir sua senha - SauPet",
            text: `Olá, ${usuario.nome}!\n\nSeu código de verificação para redefinir a senha no SauPet é: ${codigo}\n\nEste código expira em 15 minutos.\nSe você não solicitou a redefinição, ignore este e-mail.`,
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #F7F9FC; padding: 24px; color: #1E293B;">
                <div style="max-width: 480px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 24px;">
                  <h2 style="margin: 0 0 8px; color: #1B7A4E; font-size: 22px;">SauPet</h2>
                  <p style="margin: 0 0 16px; color: #64748B; font-size: 14px;">Cuidado veterinário na palma da sua mão</p>
                  <p style="margin: 0 0 12px; font-size: 15px;">Olá, <strong>${escapeHtml(usuario.nome)}</strong>!</p>
                  <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.5;">
                    Use o código de 6 dígitos abaixo para redefinir a sua senha:
                  </p>
                  <div style="background: #E8F5EE; border: 1px solid #1B7A4E; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px;">
                    <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #1B7A4E;">${codigo}</span>
                  </div>
                  <p style="margin: 0 0 8px; font-size: 13px; color: #64748B;">
                    Este código é válido por <strong>15 minutos</strong>.
                  </p>
                  <p style="margin: 0; font-size: 12px; color: #64748B;">
                    Se você não solicitou essa alteração, pode ignorar este e-mail com segurança.
                  </p>
                </div>
              </div>
            `,
          });
        } catch (mailError) {
          logErro("Erro ao enviar e-mail de redefinição de senha", mailError);
        }
      } else {
        logErro(
          "Transporte de e-mail não configurado (EMAIL_USER / EMAIL_PASS)",
          new Error("Nodemailer transporter ausente")
        );
      }
    }

    return res.status(200).json({ message: mensagemGenerica });
  } catch (error) {
    logErro("Erro em POST /esqueci-senha", error);
    return res.status(500).json({ error: "Erro ao processar solicitação." });
  }
});

// Validar código de 6 dígitos e redefinir senha (público + rate limit)
app.post("/redefinir-senha", redefinirSenhaLimiter, async (req, res) => {
  try {
    const { email, codigo, novaSenha } = req.body;

    if (!validarEmail(email)) {
      return res.status(400).json({ error: "Informe um e-mail válido." });
    }

    const codigoLimpo = String(codigo || "").trim();
    if (!/^\d{6}$/.test(codigoLimpo)) {
      return res.status(400).json({ error: "Código inválido ou expirado." });
    }

    if (!validarSenhaForte(novaSenha)) {
      return res.status(400).json({
        error:
          "A senha deve ter no mínimo 12 caracteres, incluindo maiúscula, minúscula, número e símbolo.",
      });
    }

    const emailLimpo = email.trim().toLowerCase();
    const usuario = await prisma.usuario.findUnique({
      where: { email: emailLimpo },
      select: { id: true, senha: true },
    });

    if (!usuario) {
      return res.status(400).json({ error: "Código inválido ou expirado." });
    }

    const reset = await prisma.resetSenha.findFirst({
      where: { usuario_id: usuario.id },
      orderBy: { criado_em: "desc" },
      select: { id: true, codigo_hash: true, expira_em: true, tentativas: true },
    });

    if (!reset || reset.expira_em < new Date() || reset.tentativas >= 5) {
      if (reset) {
        await prisma.resetSenha.deleteMany({
          where: { usuario_id: usuario.id },
        });
      }
      return res.status(400).json({ error: "Código inválido ou expirado." });
    }

    const hashInformado = hashCodigoReset(codigoLimpo);
    if (!compararHashesSeguros(hashInformado, reset.codigo_hash)) {
      const novasTentativas = reset.tentativas + 1;
      if (novasTentativas >= 5) {
        await prisma.resetSenha.deleteMany({
          where: { usuario_id: usuario.id },
        });
      } else {
        await prisma.resetSenha.update({
          where: { id: reset.id },
          data: { tentativas: novasTentativas },
        });
      }
      return res.status(400).json({ error: "Código inválido ou expirado." });
    }

    // Somente após confirmar o código válido, impede reutilização da senha atual
    const mesmaSenha = await bcrypt.compare(novaSenha, usuario.senha);
    if (mesmaSenha) {
      return res.status(400).json({
        error: "A nova senha deve ser diferente da senha atual.",
      });
    }

    const novaSenhaHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
    await prisma.$transaction([
      prisma.usuario.update({
        where: { id: usuario.id },
        data: {
          senha: novaSenhaHash,
          tokenVersion: { increment: 1 },
        },
      }),
      prisma.resetSenha.deleteMany({
        where: { usuario_id: usuario.id },
      }),
    ]);

    limparCookiesAuth(res);
    return res.status(200).json({ message: "Senha redefinida com sucesso!" });
  } catch (error) {
    logErro("Erro em POST /redefinir-senha", error);
    return res.status(500).json({ error: "Erro ao redefinir senha." });
  }
});

// =======================
// Inicialização do servidor
// =======================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta ${PORT}`));