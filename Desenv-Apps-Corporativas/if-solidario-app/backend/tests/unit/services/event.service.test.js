jest.mock("../../../src/config/database", () => ({ query: jest.fn() }));

const { EventService } = require("../../../src/services/event.service");
const AppError = require("../../../src/errors/AppError");

/** Cria um model de eventos falso, com todos os métodos usados pelo service. */
function criarEventsFake() {
  return {
    findAll: jest.fn(),
    findById: jest.fn(),
    findVolunteers: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    hasVolunteer: jest.fn(),
    addVolunteer: jest.fn(),
    removeVolunteer: jest.fn(),
  };
}

/** Evento de exemplo; sobrescreva só o que importa em cada teste. */
const evento = (sobrescrever = {}) => ({
  id: 1,
  nome: "Doação de sangue",
  descricao: "Campanha no Hemocentro",
  data: "2026-12-20",
  local: "Campus Porto Alegre",
  maximo_voluntarios: 10,
  total_voluntarios: 3,
  ...sobrescrever,
});

/** Corpo válido de requisição para criar/atualizar evento. */
const corpoValido = (sobrescrever = {}) => ({
  nome: "  Doação de sangue  ",
  descricao: "Campanha no Hemocentro",
  data: "2026-12-20",
  local: "Campus Porto Alegre",
  maximo_voluntarios: 10,
  ...sobrescrever,
});

let events;
let volunteers;
let service;

beforeEach(() => {
  events = criarEventsFake();
  volunteers = { findById: jest.fn() };
  service = new EventService(events, volunteers);
});

describe("EventService.list", () => {
  it("retorna a lista do model (sucesso)", async () => {
    events.findAll.mockResolvedValue([evento()]);

    await expect(service.list()).resolves.toEqual([evento()]);
  });
});

describe("EventService.getById", () => {
  it("retorna o evento com a lista de voluntários (sucesso)", async () => {
    events.findById.mockResolvedValue(evento());
    events.findVolunteers.mockResolvedValue([{ id: 5, nome: "Ana" }]);

    const resultado = await service.getById("1");

    expect(events.findById).toHaveBeenCalledWith(1); // "1" convertido para número
    expect(resultado).toEqual({ ...evento(), voluntarios: [{ id: 5, nome: "Ana" }] });
  });

  it("lança 404 quando o evento não existe (erro)", async () => {
    events.findById.mockResolvedValue(null);

    await expect(service.getById(99)).rejects.toMatchObject({
      statusCode: 404,
      message: "Evento não encontrado.",
    });
  });

  it("lança 400 com id inválido, sem consultar o banco (erro)", async () => {
    await expect(service.getById("abc")).rejects.toMatchObject({ statusCode: 400 });
    expect(events.findById).not.toHaveBeenCalled();
  });
});

describe("EventService.create", () => {
  it("cadastra com os dados normalizados e retorna o evento criado (sucesso)", async () => {
    events.create.mockResolvedValue(7);
    events.findById.mockResolvedValue(evento({ id: 7 }));

    const resultado = await service.create(corpoValido({ maximo_voluntarios: "10" }));

    expect(events.create).toHaveBeenCalledWith({
      nome: "Doação de sangue", // espaços removidos
      descricao: "Campanha no Hemocentro",
      data: "2026-12-20",
      local: "Campus Porto Alegre",
      maximo_voluntarios: 10, // string convertida para número
    });
    expect(resultado.id).toBe(7);
  });

  it.each([
    ["sem nome", { nome: "" }, "O campo 'nome' é obrigatório."],
    ["sem local", { local: "   " }, "O campo 'local' é obrigatório."],
    [
      "data fora do formato",
      { data: "20/12/2026" },
      "O campo 'data' deve estar no formato AAAA-MM-DD.",
    ],
    [
      "limite zero",
      { maximo_voluntarios: 0 },
      "O campo 'maximo_voluntarios' deve ser um inteiro maior que zero.",
    ],
    [
      "limite decimal",
      { maximo_voluntarios: 2.5 },
      "O campo 'maximo_voluntarios' deve ser um inteiro maior que zero.",
    ],
  ])("lança 400 e não grava quando: %s (erro)", async (_caso, alteracao, mensagem) => {
    await expect(service.create(corpoValido(alteracao))).rejects.toMatchObject({
      statusCode: 400,
      message: mensagem,
    });
    expect(events.create).not.toHaveBeenCalled();
  });

  it("lança 400 quando o corpo não é enviado (erro)", async () => {
    await expect(service.create()).rejects.toBeInstanceOf(AppError);
  });
});

describe("EventService.update", () => {
  it("atualiza e retorna o evento (sucesso)", async () => {
    events.findById
      .mockResolvedValueOnce(evento()) // busca inicial
      .mockResolvedValueOnce(evento({ maximo_voluntarios: 20 })); // após atualizar

    const resultado = await service.update(1, corpoValido({ maximo_voluntarios: 20 }));

    expect(events.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ maximo_voluntarios: 20 }),
    );
    expect(resultado.maximo_voluntarios).toBe(20);
  });

  it("aceita limite igual ao número de inscritos (caso de borda)", async () => {
    events.findById.mockResolvedValue(evento({ total_voluntarios: 5 }));

    await service.update(1, corpoValido({ maximo_voluntarios: 5 }));

    expect(events.update).toHaveBeenCalled();
  });

  it("lança 400 quando o novo limite é menor que os inscritos (erro)", async () => {
    events.findById.mockResolvedValue(evento({ total_voluntarios: 5 }));

    await expect(service.update(1, corpoValido({ maximo_voluntarios: 4 }))).rejects.toMatchObject({
      statusCode: 400,
      message: expect.stringContaining("já possui 5 voluntários inscritos"),
    });
    expect(events.update).not.toHaveBeenCalled();
  });

  it("lança 404 quando o evento não existe (erro)", async () => {
    events.findById.mockResolvedValue(null);

    await expect(service.update(99, corpoValido())).rejects.toMatchObject({ statusCode: 404 });
    expect(events.update).not.toHaveBeenCalled();
  });
});

describe("EventService.remove", () => {
  it("remove o evento existente (sucesso)", async () => {
    events.remove.mockResolvedValue(true);

    await expect(service.remove("1")).resolves.toBeUndefined();
    expect(events.remove).toHaveBeenCalledWith(1);
  });

  it("lança 404 quando nada foi removido (erro)", async () => {
    events.remove.mockResolvedValue(false);

    await expect(service.remove(99)).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe("EventService.addVolunteer (regra de limite de vagas)", () => {
  beforeEach(() => {
    volunteers.findById.mockResolvedValue({ id: 5, nome: "Ana" });
    events.hasVolunteer.mockResolvedValue(false);
  });

  it("inscreve quando há vaga e retorna o evento atualizado (sucesso)", async () => {
    events.findById
      .mockResolvedValueOnce(evento({ total_voluntarios: 3 }))
      .mockResolvedValueOnce(evento({ total_voluntarios: 4 }));

    const resultado = await service.addVolunteer("1", "5");

    expect(events.addVolunteer).toHaveBeenCalledWith(1, 5);
    expect(resultado.total_voluntarios).toBe(4);
  });

  it("inscreve o último voluntário quando resta exatamente uma vaga (caso de borda)", async () => {
    events.findById.mockResolvedValue(evento({ maximo_voluntarios: 10, total_voluntarios: 9 }));

    await service.addVolunteer(1, 5);

    expect(events.addVolunteer).toHaveBeenCalledWith(1, 5);
  });

  it("lança 409 quando o evento está lotado (erro)", async () => {
    events.findById.mockResolvedValue(evento({ maximo_voluntarios: 10, total_voluntarios: 10 }));

    await expect(service.addVolunteer(1, 5)).rejects.toMatchObject({
      statusCode: 409,
      message: "Evento lotado: limite máximo de voluntários atingido.",
    });
    expect(events.addVolunteer).not.toHaveBeenCalled();
  });

  it("lança 409 quando o voluntário já está inscrito (erro)", async () => {
    events.findById.mockResolvedValue(evento());
    events.hasVolunteer.mockResolvedValue(true);

    await expect(service.addVolunteer(1, 5)).rejects.toMatchObject({
      statusCode: 409,
      message: "Voluntário já inscrito neste evento.",
    });
    expect(events.addVolunteer).not.toHaveBeenCalled();
  });

  it("lança 404 quando o evento não existe (erro)", async () => {
    events.findById.mockResolvedValue(null);

    await expect(service.addVolunteer(99, 5)).rejects.toMatchObject({
      statusCode: 404,
      message: "Evento não encontrado.",
    });
  });

  it("lança 404 quando o voluntário não existe (erro)", async () => {
    events.findById.mockResolvedValue(evento());
    volunteers.findById.mockResolvedValue(null);

    await expect(service.addVolunteer(1, 999)).rejects.toMatchObject({
      statusCode: 404,
      message: "Voluntário não encontrado.",
    });
    expect(events.addVolunteer).not.toHaveBeenCalled();
  });

  it("lança 400 com id de voluntário inválido (erro)", async () => {
    events.findById.mockResolvedValue(evento());

    await expect(service.addVolunteer(1, "xyz")).rejects.toMatchObject({
      statusCode: 400,
      message: "O id do voluntário informado é inválido.",
    });
  });
});

describe("EventService.removeVolunteer", () => {
  it("cancela a inscrição existente (sucesso)", async () => {
    events.removeVolunteer.mockResolvedValue(true);

    await expect(service.removeVolunteer("1", "5")).resolves.toBeUndefined();
    expect(events.removeVolunteer).toHaveBeenCalledWith(1, 5);
  });

  it("lança 404 quando a inscrição não existe (erro)", async () => {
    events.removeVolunteer.mockResolvedValue(false);

    await expect(service.removeVolunteer(1, 5)).rejects.toMatchObject({
      statusCode: 404,
      message: "Inscrição não encontrada.",
    });
  });
});
