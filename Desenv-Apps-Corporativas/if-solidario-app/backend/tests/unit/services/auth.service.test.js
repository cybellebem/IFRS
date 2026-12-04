jest.mock("../../../src/config/database", () => ({ query: jest.fn() }));

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { AuthService } = require("../../../src/services/auth.service");

const SENHA = "123456";
let senhaHash;
let users;
let logger;
let service;

beforeAll(async () => {
  senhaHash = await bcrypt.hash(SENHA, 4); // custo baixo = teste rápido
});

beforeEach(() => {
  users = { findByEmail: jest.fn() };
  logger = { info: jest.fn(), warn: jest.fn() };
  service = new AuthService(users, logger);
});

const usuarioAdmin = () => ({
  id: 1,
  email: "admin@ifrs.edu.br",
  senha: senhaHash,
  cargo: "admin",
});

describe("AuthService.login", () => {
  it("retorna token e usuário com credenciais válidas (sucesso)", async () => {
    users.findByEmail.mockResolvedValue(usuarioAdmin());

    const resultado = await service.login({ email: "admin@ifrs.edu.br", password: SENHA });

    expect(resultado.user).toEqual({ email: "admin@ifrs.edu.br", role: "admin" });
    const payload = jwt.verify(resultado.token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ email: "admin@ifrs.edu.br", role: "admin" });
    expect(logger.info).toHaveBeenCalledWith("Login realizado", {
      email: "admin@ifrs.edu.br",
      role: "admin",
    });
  });

  it("lança 401 quando o e-mail não existe (erro)", async () => {
    users.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: "naoexiste@ifrs.edu.br", password: SENHA }),
    ).rejects.toMatchObject({ statusCode: 401, message: "E-mail ou senha inválidos." });

    expect(logger.warn).toHaveBeenCalledWith(
      "Falha de login",
      expect.objectContaining({ motivo: "usuário não encontrado" }),
    );
  });

  it("lança 401 quando a senha está incorreta (erro)", async () => {
    users.findByEmail.mockResolvedValue(usuarioAdmin());

    await expect(
      service.login({ email: "admin@ifrs.edu.br", password: "errada" }),
    ).rejects.toMatchObject({ statusCode: 401, message: "E-mail ou senha inválidos." });

    expect(logger.warn).toHaveBeenCalledWith(
      "Falha de login",
      expect.objectContaining({ motivo: "senha inválida" }),
    );
    expect(logger.info).not.toHaveBeenCalled();
  });

  it("usa a mesma mensagem para e-mail inexistente e senha errada (anti-enumeração)", async () => {
    users.findByEmail.mockResolvedValueOnce(null).mockResolvedValueOnce(usuarioAdmin());

    const erroEmail = await service
      .login({ email: "x@ifrs.edu.br", password: SENHA })
      .catch((e) => e);
    const erroSenha = await service
      .login({ email: "admin@ifrs.edu.br", password: "errada" })
      .catch((e) => e);

    expect(erroEmail.message).toBe(erroSenha.message);
  });

  it("lança 400 sem consultar o banco quando falta a senha (erro)", async () => {
    await expect(service.login({ email: "admin@ifrs.edu.br" })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(users.findByEmail).not.toHaveBeenCalled();
  });

  it("lança 400 quando o corpo está vazio (erro)", async () => {
    await expect(service.login()).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe("AuthService.verifyToken", () => {
  it("retorna apenas { email, role } de um token válido (sucesso)", () => {
    const token = jwt.sign({ email: "a@ifrs.edu.br", role: "user" }, process.env.JWT_SECRET);

    expect(service.verifyToken(token)).toEqual({ email: "a@ifrs.edu.br", role: "user" });
  });

  it("lança 401 com token expirado (erro)", () => {
    const expirado = jwt.sign(
      { email: "a@ifrs.edu.br", role: "user", exp: Math.floor(Date.now() / 1000) - 10 },
      process.env.JWT_SECRET,
    );

    expect(() => service.verifyToken(expirado)).toThrow("Token inválido ou expirado.");
    expect(logger.warn).toHaveBeenCalledWith("Token JWT rejeitado", {
      motivo: "TokenExpiredError",
    });
  });

  it("lança 401 com token assinado por outro segredo (erro)", () => {
    const adulterado = jwt.sign({ email: "a@ifrs.edu.br", role: "admin" }, "segredo-do-atacante");

    expect(() => service.verifyToken(adulterado)).toThrow("Token inválido ou expirado.");
    expect(logger.warn).toHaveBeenCalledWith("Token JWT rejeitado", {
      motivo: "JsonWebTokenError",
    });
  });
});
