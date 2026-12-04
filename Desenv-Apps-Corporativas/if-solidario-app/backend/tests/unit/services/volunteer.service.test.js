jest.mock("../../../src/config/database", () => ({ query: jest.fn() }));

const { VolunteerService } = require("../../../src/services/volunteer.service");

/** Voluntário de exemplo, como retornado pelo model. */
const voluntario = (sobrescrever = {}) => ({
  id: 1,
  nome: "Ana Souza",
  email: "ana@exemplo.com",
  celular: "51999990000",
  ...sobrescrever,
});

/** Corpo válido de requisição. */
const corpoValido = (sobrescrever = {}) => ({
  nome: "  Ana Souza ",
  email: " ANA@Exemplo.com ",
  celular: "51999990000",
  ...sobrescrever,
});

let volunteers;
let service;

beforeEach(() => {
  volunteers = {
    findAll: jest.fn(),
    findById: jest.fn(),
    findByEmail: jest.fn().mockResolvedValue(null), // por padrão, e-mail livre
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  service = new VolunteerService(volunteers);
});

describe("VolunteerService.list", () => {
  it("retorna a lista do model (sucesso)", async () => {
    volunteers.findAll.mockResolvedValue([voluntario()]);

    await expect(service.list()).resolves.toEqual([voluntario()]);
  });
});

describe("VolunteerService.getById", () => {
  it("retorna o voluntário existente (sucesso)", async () => {
    volunteers.findById.mockResolvedValue(voluntario());

    await expect(service.getById("1")).resolves.toEqual(voluntario());
    expect(volunteers.findById).toHaveBeenCalledWith(1);
  });

  it("lança 404 quando não existe (erro)", async () => {
    volunteers.findById.mockResolvedValue(null);

    await expect(service.getById(99)).rejects.toMatchObject({
      statusCode: 404,
      message: "Voluntário não encontrado.",
    });
  });

  it("lança 400 com id inválido, sem consultar o banco (erro)", async () => {
    await expect(service.getById("abc")).rejects.toMatchObject({ statusCode: 400 });
    expect(volunteers.findById).not.toHaveBeenCalled();
  });
});

describe("VolunteerService.create", () => {
  it("cadastra com dados normalizados e devolve o id (sucesso)", async () => {
    volunteers.create.mockResolvedValue(10);

    const resultado = await service.create(corpoValido());

    const esperado = { nome: "Ana Souza", email: "ana@exemplo.com", celular: "51999990000" };
    expect(volunteers.create).toHaveBeenCalledWith(esperado);
    expect(resultado).toEqual({ id: 10, ...esperado });
  });

  it("grava celular como null quando vazio (sucesso)", async () => {
    volunteers.create.mockResolvedValue(11);

    const resultado = await service.create(corpoValido({ celular: "   " }));

    expect(resultado.celular).toBeNull();
  });

  it("lança 409 quando o e-mail já está em uso (erro)", async () => {
    volunteers.findByEmail.mockResolvedValue(voluntario({ id: 2 }));

    await expect(service.create(corpoValido())).rejects.toMatchObject({
      statusCode: 409,
      message: "Já existe um voluntário com este e-mail.",
    });
    expect(volunteers.create).not.toHaveBeenCalled();
  });

  it.each([
    ["sem nome", { nome: "" }, "O campo 'nome' é obrigatório."],
    ["sem e-mail", { email: undefined }, "O campo 'email' é obrigatório."],
    ["e-mail inválido", { email: "ana@" }, "O e-mail informado é inválido."],
  ])("lança 400 e não grava quando: %s (erro)", async (_caso, alteracao, mensagem) => {
    await expect(service.create(corpoValido(alteracao))).rejects.toMatchObject({
      statusCode: 400,
      message: mensagem,
    });
    expect(volunteers.findByEmail).not.toHaveBeenCalled();
    expect(volunteers.create).not.toHaveBeenCalled();
  });

  it("lança 400 quando o corpo não é enviado (erro)", async () => {
    await expect(service.create()).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe("VolunteerService.update", () => {
  it("atualiza e devolve os novos dados (sucesso)", async () => {
    volunteers.findById.mockResolvedValue(voluntario());

    const resultado = await service.update(1, corpoValido({ nome: "Ana Lima" }));

    expect(volunteers.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ nome: "Ana Lima" }),
    );
    expect(resultado).toMatchObject({ id: 1, nome: "Ana Lima" });
  });

  it("permite manter o próprio e-mail (caso de borda)", async () => {
    volunteers.findById.mockResolvedValue(voluntario({ id: 1 }));
    volunteers.findByEmail.mockResolvedValue(voluntario({ id: 1 })); // o dono é ele mesmo

    await service.update(1, corpoValido());

    expect(volunteers.update).toHaveBeenCalled();
  });

  it("lança 409 quando o e-mail pertence a outro voluntário (erro)", async () => {
    volunteers.findById.mockResolvedValue(voluntario({ id: 1 }));
    volunteers.findByEmail.mockResolvedValue(voluntario({ id: 2 }));

    await expect(service.update(1, corpoValido())).rejects.toMatchObject({ statusCode: 409 });
    expect(volunteers.update).not.toHaveBeenCalled();
  });

  it("lança 404 quando o voluntário não existe (erro)", async () => {
    volunteers.findById.mockResolvedValue(null);

    await expect(service.update(99, corpoValido())).rejects.toMatchObject({ statusCode: 404 });
    expect(volunteers.update).not.toHaveBeenCalled();
  });

  it("lança 400 com dados inválidos (erro)", async () => {
    volunteers.findById.mockResolvedValue(voluntario());

    await expect(service.update(1, corpoValido({ email: "invalido" }))).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(volunteers.update).not.toHaveBeenCalled();
  });
});

describe("VolunteerService.remove", () => {
  it("remove o voluntário existente (sucesso)", async () => {
    volunteers.remove.mockResolvedValue(true);

    await expect(service.remove("1")).resolves.toBeUndefined();
    expect(volunteers.remove).toHaveBeenCalledWith(1);
  });

  it("lança 404 quando nada foi removido (erro)", async () => {
    volunteers.remove.mockResolvedValue(false);

    await expect(service.remove(99)).rejects.toMatchObject({
      statusCode: 404,
      message: "Voluntário não encontrado.",
    });
  });
});
