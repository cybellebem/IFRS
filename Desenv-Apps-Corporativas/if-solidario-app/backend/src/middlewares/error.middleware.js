const AppError = require("../errors/AppError");
const logger = require("../config/logger");

/**
 * Responde 404 para rotas inexistentes.
 * O registro fica a cargo do `requestLogger` (status 404 → nível warn).
 * @type {import("express").RequestHandler}
 */
function notFoundHandler(req, res) {
  res.status(404).json({ error: `Rota ${req.method} ${req.originalUrl} não encontrada.` });
}

/**
 * Monta o contexto da requisição usado nos logs de erro.
 * Não inclui corpo, senha, token nem o cabeçalho Authorization.
 * @param {import("express").Request} req
 * @returns {{ method: string, url: string, user: string|null, ip: string }}
 */
function buildLogContext(req) {
  return {
    method: req.method,
    url: req.originalUrl,
    user: req.user?.email ?? null,
    ip: req.ip,
  };
}

/**
 * Converte erros em respostas JSON padronizadas `{ error }` e os registra no Winston.
 * Erros esperados (AppError, JSON inválido) → warn. Erros inesperados → error, com stack,
 * e viram 500 sem expor detalhes internos ao cliente.
 * @type {import("express").ErrorRequestHandler}
 */

function errorHandler(error, req, res, next) {
  const context = buildLogContext(req);

  if (error instanceof AppError) {
    logger.warn(error.message, { ...context, status: error.statusCode });
    return res.status(error.statusCode).json({ error: error.message });
  }

  if (error.type === "entity.parse.failed") {
    logger.warn("JSON inválido no corpo da requisição.", { ...context, status: 400 });
    return res.status(400).json({ error: "JSON inválido no corpo da requisição." });
  }

  logger.error("Erro não tratado", {
    ...context,
    status: 500,
    message: error?.message ?? String(error),
    stack: error?.stack,
  });
  return res.status(500).json({ error: "Erro interno do servidor." });
}

module.exports = { notFoundHandler, errorHandler };
