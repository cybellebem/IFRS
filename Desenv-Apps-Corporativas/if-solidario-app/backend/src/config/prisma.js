const { PrismaClient } = require("@prisma/client");
const { PrismaMariaDb } = require("@prisma/adapter-mariadb");

/**
 * Converte a DATABASE_URL (mysql://usuario:senha@host:porta/banco) nas opções
 * do driver usado pelo adapter do Prisma.
 * @param {string} databaseUrl
 * @returns {import("mariadb").PoolConfig}
 */
function buildConnectionConfig(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("Variável DATABASE_URL não definida no .env.");
  }
  const url = new URL(databaseUrl);
  return {
    host: url.hostname,
    port: Number(url.port) || 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5,
    // Necessário no MySQL 8 (autenticação caching_sha2_password) sem SSL.
    allowPublicKeyRetrieval: true,
  };
}

/**
 * Cliente Prisma compartilhado pelos models.
 * No Prisma 7, a conexão com o MySQL é feita por um driver adapter.
 * @type {PrismaClient}
 */
const prisma = new PrismaClient({
  adapter: new PrismaMariaDb(buildConnectionConfig(process.env.DATABASE_URL)),
});

module.exports = prisma;
