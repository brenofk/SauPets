-- CreateEnum
CREATE TYPE "Sexo" AS ENUM ('M', 'F');

-- CreateEnum
CREATE TYPE "DocumentoTipo" AS ENUM ('carteira_vacinacao', 'exame', 'receita', 'outro');

-- CreateEnum
CREATE TYPE "TipoAnimal" AS ENUM ('Cachorro', 'Gato');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha" TEXT NOT NULL,
    "telefone" TEXT,
    "foto_url" TEXT,
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "data_cadastro" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pet" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" "TipoAnimal" NOT NULL,
    "sexo" "Sexo",
    "peso" DECIMAL(65,30),
    "foto_url" TEXT,

    CONSTRAINT "Pet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vacina" (
    "id" SERIAL NOT NULL,
    "pet_id" INTEGER NOT NULL,
    "nome_vacina" TEXT NOT NULL,
    "data_aplicacao" TIMESTAMP(3),
    "data_reforco" TIMESTAMP(3),
    "veterinario" TEXT,

    CONSTRAINT "Vacina_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Documento" (
    "id" SERIAL NOT NULL,
    "pet_id" INTEGER NOT NULL,
    "titulo" TEXT NOT NULL,
    "tipo" "DocumentoTipo" NOT NULL,
    "arquivo_url" TEXT NOT NULL,
    "data_upload" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Documento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lembrete" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "pet_id" INTEGER,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "data_evento" TIMESTAMP(3) NOT NULL,
    "notificado" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Lembrete_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResetSenha" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    "codigo_hash" TEXT NOT NULL,
    "expira_em" TIMESTAMP(3) NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "criado_em" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResetSenha_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_cpf_key" ON "Usuario"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Pet_usuario_id_idx" ON "Pet"("usuario_id");

-- CreateIndex
CREATE INDEX "Vacina_pet_id_idx" ON "Vacina"("pet_id");

-- CreateIndex
CREATE INDEX "Documento_pet_id_idx" ON "Documento"("pet_id");

-- CreateIndex
CREATE INDEX "Lembrete_usuario_id_pet_id_idx" ON "Lembrete"("usuario_id", "pet_id");

-- CreateIndex
CREATE INDEX "ResetSenha_usuario_id_idx" ON "ResetSenha"("usuario_id");

-- AddForeignKey
ALTER TABLE "Pet" ADD CONSTRAINT "Pet_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacina" ADD CONSTRAINT "Vacina_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Documento" ADD CONSTRAINT "Documento_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lembrete" ADD CONSTRAINT "Lembrete_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lembrete" ADD CONSTRAINT "Lembrete_pet_id_fkey" FOREIGN KEY ("pet_id") REFERENCES "Pet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResetSenha" ADD CONSTRAINT "ResetSenha_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;
