const logger = require("../config/logger");

/**
 * Registra cada requisição HTTP ao final da resposta (log de acesso estruturado).
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
function requestLogger(req, res, next) {
  if (req.originalUrl.startsWith("/api-docs")) return next();

  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";

    logger.log(level, "HTTP request", {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs),
      user: req.user?.email ?? null,
      ip: req.ip,
    });
  });

  next();
}

module.exports = { requestLogger };
