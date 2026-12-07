require("dotenv").config({ quiet: true });
const { defineConfig, env } = require("prisma/config");

/**
 * Configuração do Prisma CLI (migrations, seed e conexão).
 * No Prisma 7 o CLI não lê o .env sozinho, por isso o dotenv acima.
 */
module.exports = defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
