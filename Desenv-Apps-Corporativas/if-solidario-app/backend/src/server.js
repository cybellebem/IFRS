require("dotenv").config();

const app = require("./app");
const database = require("./config/database");
const logger = require("./config/logger");
const { exitAfterFlush } = require("./config/logger");

const PORT = process.env.PORT || 3000;

/**
 * Verifica a configuração e a conexão com o banco e inicia o servidor HTTP.
 */
async function startServer() {
  if (!process.env.JWT_SECRET) {
    logger.error("Variável de ambiente obrigatória não definida", { variavel: "JWT_SECRET" });
    return exitAfterFlush(1);
  }

  try {
    await database.query("SELECT 1");
    logger.info("Banco de dados conectado com sucesso");

    app.listen(PORT, () => {
      logger.info("Servidor iniciado", {
        port: Number(PORT),
        url: `http://localhost:${PORT}`,
        docs: `http://localhost:${PORT}/api-docs`,
        env: process.env.NODE_ENV || "development",
      });
    });
  } catch (error) {
    logger.error("Erro ao conectar ao banco", { message: error.message, code: error.code });
    exitAfterFlush(1);
  }
}

startServer();

process.on("unhandledRejection", (reason) => {
  logger.error("Promise rejeitada sem tratamento", {
    message: reason?.message ?? String(reason),
    stack: reason?.stack,
  });
});

process.on("uncaughtException", (error) => {
  logger.error("Exceção não capturada", { message: error.message, stack: error.stack });
  exitAfterFlush(1);
});
