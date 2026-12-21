// server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "@prisma/client";
import swaggerUi from "swagger-ui-express";
import { swaggerDocument } from "./swagger.js";

const app = express();
const supabase =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    : null;
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "pets";
const SUPABASE_URL_BASE = process.env.SUPABASE_URL
  ? process.env.SUPABASE_URL.replace(/\/+$/, "")
  : "";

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
const IS_PRODUCTION = process.env.NODE_ENV === "production";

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
  })
);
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

// Limita uploads por usuário autenticado (vindo de req.user via JWT) ou IP
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 20, // máximo de 20 uploads a cada 15 minutos
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?.id ? `user:${req.user.id}` : req.ip || "unknown",
  message: {
    error: "Limite de uploads atingido. Tente novamente em alguns minutos.",
  },
});

// =======================
// Middleware JWT
// =======================
function autenticarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ error: "Token de autenticação não fornecido." });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res
      .status(401)
      .json({ error: "Token de autenticação não fornecido." });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: "Token inválido ou expirado." });
    }
    req.user = decoded;
    next();
  });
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

function parseDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d) ? null : d;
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

// Aceita apenas null ou URLs HTTPS do bucket oficial na pasta do próprio usuário
function validarFotoUrl(url, userId) {
  if (url === null) return true;
  if (typeof url !== "string" || !SUPABASE_URL_BASE) return false;
  if (!url.startsWith("https://") || url.includes("..")) return false;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
  } catch {
    return false;
  }

  const prefixoEsperado = `${SUPABASE_URL_BASE}/storage/v1/object/public/${SUPABASE_BUCKET}/${Number(
    userId
  )}/`;
  return url.startsWith(prefixoEsperado);
}

function extrairCaminhoDoBucket(fotoUrl) {
  if (!fotoUrl || typeof fotoUrl !== "string") return null;
  const marcador = `/storage/v1/object/public/${SUPABASE_BUCKET}/`;
  const indice = fotoUrl.indexOf(marcador);
  if (indice === -1) return null;
  return fotoUrl.slice(indice + marcador.length);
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
// Usuários
// =======================

// Criar novo usuário (público + rate limit)
app.post("/usuarios", cadastroLimiter, async (req, res) => {
  try {
    const { nome, cpf, email, telefone, senha } = req.body;

    if (!nome || !cpf || !email || !telefone || !senha) {
      return res
        .status(400)
        .json({ error: "Todos os campos são obrigatórios." });
    }

    if (!validarSenhaForte(senha)) {
      return res.status(400).json({
        error:
          "A senha deve ter no mínimo 12 caracteres, incluindo maiúscula, minúscula, número e símbolo.",
      });
    }

    const usuarioExistente = await prisma.usuario.findFirst({
      where: { OR: [{ email }, { cpf }] },
    });

    if (usuarioExistente) {
      return res.status(400).json({ error: "Usuário já existe." });
    }

    const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);

    const novoUsuario = await prisma.usuario.create({
      data: { nome, cpf, email, telefone, senha: senhaHash },
    });

    res.status(201).json({ id: novoUsuario.id });
  } catch (error) {
    logErro("Erro ao cadastrar usuário", error);
    res.status(500).json({ error: "Erro ao cadastrar usuário" });
  }
});

// Login (público + rate limit + JWT)
app.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, senha } = req.body;

    const usuario = await prisma.usuario.findFirst({ where: { email } });
    if (!usuario) {
      return res.status(401).json({ error: "Email ou senha incorretos." });
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
      return res.status(401).json({ error: "Email ou senha incorretos." });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      cpf: mascararCpf(usuario.cpf),
      foto_url: usuario.foto_url || null,
      token,
    });
  } catch (error) {
    logErro("Erro ao fazer login", error);
    res.status(500).json({ error: "Erro ao fazer login" });
  }
});

// Buscar usuário por ID (protegido + anti-IDOR)
app.get("/usuarios/:id", autenticarToken, async (req, res) => {
  try {
    if (Number(req.params.id) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: recurso pertence a outro usuário." });
    }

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
    });
  } catch (error) {
    logErro("Erro ao buscar usuário", error);
    res.status(500).json({ error: "Erro ao buscar usuário" });
  }
});

// Atualizar dados do usuário (protegido + anti-IDOR)
app.put("/usuarios/:id", autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (Number(id) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: recurso pertence a outro usuário." });
    }

    const { nome, email, telefone, senha, cpf, foto_url } = req.body;

    const fotoUrlNormalizada =
      foto_url === undefined ? undefined : foto_url || null;
    if (
      fotoUrlNormalizada !== undefined &&
      !validarFotoUrl(fotoUrlNormalizada, req.user.id)
    ) {
      return res.status(400).json({ error: "URL de foto inválida." });
    }

    const usuarioExistente = await prisma.usuario.findUnique({
      where: { id: Number(req.user.id) },
    });
    if (!usuarioExistente) {
      return res.status(404).json({ error: "Usuário não encontrado." });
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

    const cpfNovo =
      typeof cpf === "string" && cpf.trim() !== "" && !cpf.includes("*")
        ? cpf.trim()
        : usuarioExistente.cpf;

    const usuarioAtualizado = await prisma.usuario.update({
      where: { id: Number(req.user.id) },
      data: {
        nome: nome ?? usuarioExistente.nome,
        email: email ?? usuarioExistente.email,
        telefone: telefone ?? usuarioExistente.telefone,
        senha: senhaFinal,
        cpf: cpfNovo,
        foto_url:
          fotoUrlNormalizada !== undefined
            ? fotoUrlNormalizada
            : usuarioExistente.foto_url,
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
      fotoUrlNormalizada !== undefined &&
      usuarioExistente.foto_url &&
      usuarioExistente.foto_url !== fotoUrlNormalizada
    ) {
      await removerFotosDoBucket(usuarioExistente.foto_url);
    }

    res.json({
      ...usuarioAtualizado,
      cpf: mascararCpf(usuarioAtualizado.cpf),
    });
  } catch (error) {
    logErro("Erro ao atualizar usuário", error);
    res.status(500).json({ error: "Erro ao atualizar usuário" });
  }
});

// Deletar usuário (protegido + anti-IDOR)
app.delete("/usuarios/:id", autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (Number(id) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: recurso pertence a outro usuário." });
    }

    const usuarioExistente = await prisma.usuario.findUnique({
      where: { id: Number(req.user.id) },
    });
    if (!usuarioExistente) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    await prisma.usuario.delete({ where: { id: Number(req.user.id) } });
    await limparPastaDoUsuario(req.user.id);

    res.json({ message: "Usuário deletado com sucesso" });
  } catch (error) {
    logErro("Erro ao deletar usuário", error);
    res.status(500).json({ error: "Erro ao deletar usuário" });
  }
});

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
      const filePath = `${req.user.id}/${Date.now()}-${Math.round(
        Math.random() * 1e9
      )}${ext}`;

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

      const { data } = supabase.storage
        .from(SUPABASE_BUCKET)
        .getPublicUrl(filePath);

      return res.status(201).json({ url: data.publicUrl, path: filePath });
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

    if (!nome || !String(nome).trim() || !tipo || !["M", "F"].includes(sexo)) {
      return res
        .status(400)
        .json({ error: "Nome, tipo de animal e sexo são obrigatórios." });
    }

    const fotoUrlNormalizada = foto_url ? foto_url : null;
    if (!validarFotoUrl(fotoUrlNormalizada, req.user.id)) {
      return res.status(400).json({ error: "URL de foto inválida." });
    }

    const novoPet = await prisma.pet.create({
      data: {
        nome: String(nome).trim(),
        tipo,
        sexo,
        peso:
          peso !== undefined && peso !== "" && peso !== null
            ? Number(peso)
            : null,
        foto_url: fotoUrlNormalizada,
        usuario_id: Number(req.user.id),
      },
    });

    res.json(novoPet);
  } catch (error) {
    logErro("Erro ao cadastrar pet", error);
    res.status(500).json({ error: "Erro ao cadastrar pet" });
  }
});

app.get("/pets/:usuarioId", autenticarToken, async (req, res) => {
  try {
    if (Number(req.params.usuarioId) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: pets pertencem a outro usuário." });
    }

    const pets = await prisma.pet.findMany({
      where: { usuario_id: Number(req.user.id) },
    });
    res.json(pets);
  } catch (error) {
    logErro("Erro ao buscar pets", error);
    res.status(500).json({ error: "Erro ao buscar pets" });
  }
});

// Atualizar pet
app.put("/pets/:id", autenticarToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, tipo, sexo, peso, foto_url } = req.body;

    const petExistente = await prisma.pet.findUnique({
      where: { id: Number(id) },
    });
    if (!petExistente) {
      return res.status(404).json({ error: "Pet não encontrado." });
    }
    if (petExistente.usuario_id !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: este pet pertence a outro usuário." });
    }

    if (sexo !== undefined && !["M", "F"].includes(sexo)) {
      return res
        .status(400)
        .json({ error: "O sexo do pet deve ser 'M' ou 'F'." });
    }

    const fotoUrlNormalizada =
      foto_url === undefined ? undefined : foto_url || null;
    if (
      fotoUrlNormalizada !== undefined &&
      !validarFotoUrl(fotoUrlNormalizada, req.user.id)
    ) {
      return res.status(400).json({ error: "URL de foto inválida." });
    }

    const petAtualizado = await prisma.pet.update({
      where: { id: Number(id) },
      data: {
        nome,
        tipo,
        sexo: sexo ?? petExistente.sexo,
        peso: peso !== undefined && peso !== null ? Number(peso) : null,
        foto_url:
          fotoUrlNormalizada !== undefined
            ? fotoUrlNormalizada
            : petExistente.foto_url,
      },
    });

    if (
      fotoUrlNormalizada !== undefined &&
      petExistente.foto_url &&
      petExistente.foto_url !== fotoUrlNormalizada
    ) {
      await removerFotosDoBucket(petExistente.foto_url);
    }

    res.json(petAtualizado);
  } catch (error) {
    logErro("Erro ao atualizar pet", error);
    res.status(500).json({ error: "Erro ao atualizar pet" });
  }
});

// Deletar pet
app.delete("/pets/:id", autenticarToken, async (req, res) => {
  try {
    const petExistente = await prisma.pet.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!petExistente) {
      return res.status(404).json({ error: "Pet não encontrado." });
    }
    if (petExistente.usuario_id !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: este pet pertence a outro usuário." });
    }

    await prisma.pet.delete({ where: { id: Number(req.params.id) } });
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

    const pet = await prisma.pet.findUnique({
      where: { id: Number(pet_id) },
    });
    if (!pet) {
      return res.status(404).json({ error: "Pet não encontrado." });
    }
    if (pet.usuario_id !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: este pet pertence a outro usuário." });
    }

    const novaVacina = await prisma.vacina.create({
      data: {
        pet_id: Number(pet_id),
        nome_vacina,
        data_aplicacao: parseDate(data_aplicacao),
        data_reforco: parseDate(data_reforco),
        veterinario: veterinario || null,
      },
    });

    res.json(novaVacina);
  } catch (error) {
    logErro("Erro ao cadastrar vacina", error);
    res.status(500).json({ error: "Erro ao cadastrar vacina" });
  }
});

// Listar vacinas de um usuário
app.get("/vacinas/:usuarioId", autenticarToken, async (req, res) => {
  try {
    if (Number(req.params.usuarioId) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: vacinas pertencem a outro usuário." });
    }

    const vacinas = await prisma.vacina.findMany({
      where: { pet: { usuario_id: Number(req.user.id) } },
      include: { pet: { select: { nome: true } } },
    });
    res.json(vacinas);
  } catch (error) {
    logErro("Erro ao buscar vacinas", error);
    res.status(500).json({ error: "Erro ao buscar vacinas" });
  }
});

// Atualizar vacina
app.put("/vacinas/:id", autenticarToken, async (req, res) => {
  try {
    const { nome_vacina, data_aplicacao, data_reforco, veterinario } = req.body;

    const vacinaExistente = await prisma.vacina.findUnique({
      where: { id: Number(req.params.id) },
      include: { pet: { select: { usuario_id: true } } },
    });
    if (!vacinaExistente) {
      return res.status(404).json({ error: "Vacina não encontrada." });
    }
    if (vacinaExistente.pet.usuario_id !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: esta vacina pertence a outro usuário." });
    }

    const vacinaAtualizada = await prisma.vacina.update({
      where: { id: Number(req.params.id) },
      data: {
        nome_vacina,
        data_aplicacao: parseDate(data_aplicacao),
        data_reforco: parseDate(data_reforco),
        veterinario: veterinario || null,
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
    const vacinaExistente = await prisma.vacina.findUnique({
      where: { id: Number(req.params.id) },
      include: { pet: { select: { usuario_id: true } } },
    });
    if (!vacinaExistente) {
      return res.status(404).json({ error: "Vacina não encontrada." });
    }
    if (vacinaExistente.pet.usuario_id !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Acesso negado: esta vacina pertence a outro usuário." });
    }

    await prisma.vacina.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Vacina excluída com sucesso." });
  } catch (error) {
    logErro("Erro ao deletar vacina", error);
    res.status(500).json({ error: "Erro ao deletar vacina." });
  }
});

// =======================
// Inicialização do servidor
// =======================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Servidor rodando na porta ${PORT}`));