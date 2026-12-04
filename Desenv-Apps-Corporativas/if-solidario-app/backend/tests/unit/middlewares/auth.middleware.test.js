jest.mock("../../../src/services/auth.service", () => ({ verifyToken: jest.fn() }));

const authService = require("../../../src/services/auth.service");
const AppError = require("../../../src/errors/AppError");
const { authenticate, authorize } = require("../../../src/middlewares/auth.middleware");

/** Executa a função e devolve o erro lançado (falha se nada for lançado). */
function capturarErro(fn) {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("Era esperado que a função lançasse um erro.");
}

describe("authenticate", () => {
  it("preenche req.user e chama next() com token válido (sucesso)", () => {
    authService.verifyToken.mockReturnValue({ email: "admin@ifrs.edu.br", role: "admin" });
    const req = { headers: { authorization: "Bearer token-valido" } };
    const next = jest.fn();

    authenticate(req, {}, next);

    expect(authService.verifyToken).toHaveBeenCalledWith("token-valido");
    expect(req.user).toEqual({ email: "admin@ifrs.edu.br", role: "admin" });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("lança 401 sem cabeçalho Authorization (erro)", () => {
    const next = jest.fn();
    const erro = capturarErro(() => authenticate({ headers: {} }, {}, next));

    expect(erro).toBeInstanceOf(AppError);
    expect(erro.statusCode).toBe(401);
    expect(authService.verifyToken).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it("lança 401 com esquema diferente de Bearer (erro)", () => {
    const req = { headers: { authorization: "Basic abc123" } };
    const erro = capturarErro(() => authenticate(req, {}, jest.fn()));

    expect(erro.statusCode).toBe(401);
  });

  it("propaga o 401 quando o token é inválido (erro)", () => {
    authService.verifyToken.mockImplementation(() => {
      throw AppError.unauthorized("Token inválido ou expirado.");
    });
    const req = { headers: { authorization: "Bearer token-falso" } };
    const next = jest.fn();

    const erro = capturarErro(() => authenticate(req, {}, next));

    expect(erro.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe("authorize", () => {
  it("chama next() quando o papel é permitido (sucesso)", () => {
    const next = jest.fn();
    authorize("admin")({ user: { role: "admin" } }, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("lança 403 quando o papel não é permitido (erro)", () => {
    const next = jest.fn();
    const erro = capturarErro(() => authorize("admin")({ user: { role: "user" } }, {}, next));

    expect(erro.statusCode).toBe(403);
    expect(erro.message).toBe("Acesso permitido apenas para: admin.");
    expect(next).not.toHaveBeenCalled();
  });

  it("lança 403 quando não há usuário autenticado (erro)", () => {
    const erro = capturarErro(() => authorize("admin")({}, {}, jest.fn()));

    expect(erro.statusCode).toBe(403);
  });
});
