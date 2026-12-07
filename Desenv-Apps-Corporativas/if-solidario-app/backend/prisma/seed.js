require("dotenv").config({ quiet: true });
const bcrypt = require("bcryptjs");
const prisma = require("../src/config/prisma");
const logger = require("../src/config/logger");

/** Senha dos usuários fictícios. */
const SENHA_PADRAO = "123456";

const USUARIOS = [
  { email: "admin@ifrs.edu.br", cargo: "admin" },
  { email: "usuario@ifrs.edu.br", cargo: "user" },
];

const EVENTOS = [
  {
    nome: "Campanha de Doação de Sangue",
    descricao: "Ação de conscientização e doação de sangue para a comunidade.",
    data: "2026-11-10",
    local: "IFRS Campus Bento Gonçalves",
    maximo_voluntarios: 30,
  },
  {
    nome: "Arrecadação de Alimentos",
    descricao:
      "Campanha para arrecadação de alimentos destinados a famílias em situação de vulnerabilidade.",
    data: "2026-11-15",
    local: "IFRS Campus Bento Gonçalves",
    maximo_voluntarios: 20,
  },
  {
    nome: "Mutirão Ambiental",
    descricao: "Ação voluntária de limpeza e preservação de uma área ambiental.",
    data: "2026-11-20",
    local: "Parque da cidade",
    maximo_voluntarios: 15,
  },
  {
    nome: "Campanha do Agasalho",
    descricao: "Arrecadação de roupas e agasalhos para pessoas em situação de vulnerabilidade.",
    data: "2026-11-25",
    local: "Centro Comunitário",
    maximo_voluntarios: 25,
  },
];

const VOLUNTARIOS = [
  { nome: "João da Silva", email: "joao.silva@email.com", celular: "54999990001" },
  { nome: "Maria Souza", email: "maria.souza@email.com", celular: "54999990002" },
  { nome: "Carlos Oliveira", email: "carlos.oliveira@email.com", celular: "54999990003" },
  { nome: "Ana Pereira", email: "ana.pereira@email.com", celular: "54999990004" },
  { nome: "Pedro Santos", email: "pedro.santos@email.com", celular: "54999990005" },
  { nome: "Juliana Costa", email: "juliana.costa@email.com", celular: "54999990006" },
];

/** Inscrições: índice do evento → índices dos voluntários (mesma relação do dml.sql). */
const INSCRICOES = {
  0: [0, 1, 2],
  1: [0, 3, 4],
  2: [1, 2, 5],
  3: [0, 4, 5],
};

/**
 * Popula o banco com os dados fictícios. Não faz nada se já houver usuários,
 * então pode ser executado várias vezes com segurança.
 */
async function main() {
  if ((await prisma.usuario.count()) > 0) {
    logger.info("Seed ignorado: o banco já possui dados.");
    return;
  }

  const senha = await bcrypt.hash(SENHA_PADRAO, 10);

  await prisma.$transaction(async (tx) => {
    await tx.usuario.createMany({ data: USUARIOS.map((u) => ({ ...u, senha })) });

    const eventos = [];
    for (const evento of EVENTOS) {
      eventos.push(
        await tx.evento.create({ data: { ...evento, data: new Date(`${evento.data}T00:00:00Z`) } }),
      );
    }

    const voluntarios = [];
    for (const voluntario of VOLUNTARIOS) {
      voluntarios.push(await tx.voluntario.create({ data: voluntario }));
    }

    const inscricoes = Object.entries(INSCRICOES).flatMap(([iEvento, iVoluntarios]) =>
      iVoluntarios.map((iVoluntario) => ({
        evento_id: eventos[iEvento].id,
        voluntario_id: voluntarios[iVoluntario].id,
      })),
    );
    await tx.eventoVoluntario.createMany({ data: inscricoes });
  });

  logger.info("Seed concluído", {
    usuarios: USUARIOS.length,
    eventos: EVENTOS.length,
    voluntarios: VOLUNTARIOS.length,
  });
}

main()
  .catch((error) => {
    logger.error("Falha ao executar o seed", { message: error.message, stack: error.stack });
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
