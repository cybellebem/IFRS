jest.mock("../../../src/config/logger", () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const logger = require("../../../src/config/logger");
const AppError = require("../../../src/errors/AppError");
const { notFoundHandler, errorHandler } = require("../../../src/middlewares/error.middleware");
const { mockResponse } = require("../../helpers/mock-response");

const req = { method: "POST", originalUrl: "/events", ip: "127.0.0.1" };

describe("notFoundHandler", () => {
  it("responde 404 com a rota na mensagem", () => {
    const res = mockResponse();

    notFoundHandler({ method: "GET", originalUrl: "/inexistente" }, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Rota GET /inexistente não encontrada." });
  });
});

describe("errorHandler", () => {
  it("responde com o status do AppError e registra warn", () => {
    const res = mockResponse();

    errorHandler(AppError.forbidden("Acesso permitido apenas para: admin."), req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: "Acesso permitido apenas para: admin." });
    expect(logger.warn).toHaveBeenCalledWith(
      "Acesso permitido apenas para: admin.",
      expect.objectContaining({ status: 403, url: "/events" }),
    );
  });

  it("responde 400 para JSON malformado", () => {
    const res = mockResponse();
    const erro = Object.assign(new SyntaxError("Unexpected token"), {
      type: "entity.parse.failed",
    });

    errorHandler(erro, req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "JSON inválido no corpo da requisição." });
  });

  it("responde 500 genérico, registra a stack e não a expõe ao cliente", () => {
    const res = mockResponse();
    const erro = new Error("Connection lost: The server closed the connection.");

    errorHandler(erro, req, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Erro interno do servidor." });
    expect(logger.error).toHaveBeenCalledWith(
      "Erro não tratado",
      expect.objectContaining({ message: erro.message, stack: erro.stack }),
    );
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain("Connection lost");
  });
});
