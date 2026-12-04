const AppError = require("../../../src/errors/AppError");

describe("AppError", () => {
  it("usa status 400 por padrão e é uma instância de Error", () => {
    const erro = new AppError("Falhou");

    expect(erro).toBeInstanceOf(Error);
    expect(erro.name).toBe("AppError");
    expect(erro.statusCode).toBe(400);
    expect(erro.message).toBe("Falhou");
  });

  it.each([
    ["badRequest", 400],
    ["unauthorized", 401],
    ["forbidden", 403],
    ["notFound", 404],
    ["conflict", 409],
  ])("AppError.%s gera status %i", (metodo, status) => {
    const erro = AppError[metodo]("mensagem");

    expect(erro).toBeInstanceOf(AppError);
    expect(erro.statusCode).toBe(status);
  });
});
