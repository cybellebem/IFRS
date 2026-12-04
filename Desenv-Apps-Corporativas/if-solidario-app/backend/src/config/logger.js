const { createLogger, format, transports } = require("winston");

const { combine, timestamp, errors, json, colorize, simple } = format;

/** Logger da aplicação: JSON em arquivo, legível no console (exceto produção). */
const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  defaultMeta: { service: "if-solidario-api" },
  format: combine(timestamp(), errors({ stack: true }), json()),
  transports: [
    new transports.File({ filename: "logs/error.log", level: "error" }),
    new transports.File({ filename: "logs/combined.log" }),
  ],
  silent: process.env.NODE_ENV === "test", // não polui a saída dos testes
});

if (process.env.NODE_ENV !== "production") {
  logger.add(new transports.Console({ format: combine(colorize(), simple()) }));
}

/**
 * Encerra o processo somente depois que o Winston gravar todos os logs pendentes.
 * Use no lugar de `process.exit` após registrar um erro fatal.
 * @param {number} [code=1] Código de saída do processo.
 */
function exitAfterFlush(code = 1) {
  logger.on("finish", () => process.exit(code));
  logger.end();
}

module.exports = logger;
module.exports.exitAfterFlush = exitAfterFlush;
