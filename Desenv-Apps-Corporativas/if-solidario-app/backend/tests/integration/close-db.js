const prisma = require("../../src/config/prisma");

// Encerra a conexão do Prisma ao fim de cada arquivo de teste,
// evitando o aviso "Jest did not exit" por conexões abertas.
afterAll(() => prisma.$disconnect());
