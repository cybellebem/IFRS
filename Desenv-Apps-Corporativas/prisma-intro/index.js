// import { prisma } from "./prismaClient.js";

// async function main() {
//   const usuarios = await prisma.user.findMany();

//   console.log(usuarios);
// }

// async function main() {
//   const usuario = await prisma.user.create({
//     data: {
//       nome: "Ana Souza",
//       email: "ana@ifrs.edu.br",
//     },
//   });

//   console.log("Usuário cadastrado", usuario);
// }

// async function main() {
//   const usuarios = await prisma.user.findMany();

//   console.log(usuarios);
// }

// async function main() {
//   const usuario = await prisma.user.findUnique({
//     where: {
//       email: "ana@ifrs.edu.br",
//     },
//   });

//   if (usuario === null) {
//     console.log("Usuário não encontrado.");
//     return;
//   }

//   console.log("Usuário encontrado", usuario);
// }

// async function main() {
//   const usuarios = await prisma.user.findMany({
//     orderBy: {
//       nome: "asc",
//     },
//     take: 2,
//   });

//   console.log(usuarios);
// }

// async function main() {
//   const usuario = await prisma.user.update({
//     where: {
//       email: "ana@ifrs.edu.br",
//     },
//     data: {
//       nome: "Ana Paula Souza",
//     },
//   });

//   console.log("Usuário atualizado", usuario);
// }

// async function main() {
//   const usuario = await prisma.user.delete({
//     where: {
//       email: "ana@ifrs.edu.br",
//     },
//   });

//   console.log("Usuário excluído", usuario);
// }

// try {
//   await main();
// } finally {
//   await prisma.$disconnect();
// }

import { Prisma } from "./generated/prisma/client.ts";
import { prisma } from "./prismaClient.js";

// async function main() {
//   const usuario = await prisma.user.create({
//     data: {
//       nome: "Beatriz Lima",
//       email: "beatriz@example.com",
//     },
//   });

//   console.log("Usuário cadastrado", usuario);
// }

async function main() {
  const usuario = await prisma.user.delete({
    where: {
      email: "ana@ifrs.edu.br",
    },
  });

  console.log("Usuário excluído", usuario);
}

try {
  await main();
} catch (erro) {
  if (!(erro instanceof Prisma.PrismaClientKnownRequestError)) {
    throw erro;
  }

  const mensagens = {
    P2002: "Já existe um usuário com esse e-mail.",
    P2025: "Usuário não encontrado para esta operação.",
  };

  const mensagem = mensagens[erro.code];

  if (mensagem === undefined) {
    throw erro;
  }

  console.error(mensagem);

  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
