const AppError = require("../../../src/errors/AppError");
const {
  parseId,
  requireText,
  requireEmail,
  requireDate,
  requirePositiveInteger,
  optionalText,
} = require("../../../src/utils/validators");

describe("parseId", () => {
  it.each([
    ["1", 1],
    [42, 42],
  ])("converte %p em %p (sucesso)", (entrada, esperado) => {
    expect(parseId(entrada)).toBe(esperado);
  });

  it.each(["abc", "0", "-3", "1.5", "", undefined])("rejeita %p com 400 (erro)", (entrada) => {
    expect(() => parseId(entrada)).toThrow(AppError);
    expect(() => parseId(entrada)).toThrow("O id informado é inválido.");
  });

  it("usa o rótulo informado na mensagem de erro", () => {
    expect(() => parseId("x", "id do evento")).toThrow("O id do evento informado é inválido.");
  });
});

describe("requireText", () => {
  it("retorna o texto sem espaços nas pontas (sucesso)", () => {
    expect(requireText("  Mutirão  ", "nome")).toBe("Mutirão");
  });

  it.each(["", "   ", undefined, null, 123])("rejeita %p (erro)", (entrada) => {
    expect(() => requireText(entrada, "nome")).toThrow("O campo 'nome' é obrigatório.");
  });
});

describe("requireEmail", () => {
  it("normaliza para minúsculas e remove espaços (sucesso)", () => {
    expect(requireEmail("  Admin@IFRS.edu.br ")).toBe("admin@ifrs.edu.br");
  });

  it.each(["admin", "admin@", "@ifrs.edu.br", "admin@ifrs", "a b@ifrs.edu.br"])(
    "rejeita o e-mail %p (erro)",
    (entrada) => {
      expect(() => requireEmail(entrada)).toThrow("O e-mail informado é inválido.");
    },
  );

  it("rejeita e-mail ausente como campo obrigatório (erro)", () => {
    expect(() => requireEmail(undefined)).toThrow("O campo 'email' é obrigatório.");
  });
});

describe("requireDate", () => {
  it("aceita data no formato AAAA-MM-DD (sucesso)", () => {
    expect(requireDate("2026-12-20", "data")).toBe("2026-12-20");
  });

  it.each(["20/12/2026", "2026-12-20T10:00", "2026-13-01", "hoje"])(
    "rejeita %p (erro)",
    (entrada) => {
      expect(() => requireDate(entrada, "data")).toThrow(
        "O campo 'data' deve estar no formato AAAA-MM-DD.",
      );
    },
  );
});

describe("requirePositiveInteger", () => {
  it.each([
    [5, 5],
    ["12", 12],
  ])("converte %p em %p (sucesso)", (entrada, esperado) => {
    expect(requirePositiveInteger(entrada, "maximo_voluntarios")).toBe(esperado);
  });

  it.each([0, -1, 2.5, "abc", "", null, undefined])("rejeita %p (erro)", (entrada) => {
    expect(() => requirePositiveInteger(entrada, "maximo_voluntarios")).toThrow(
      "O campo 'maximo_voluntarios' deve ser um inteiro maior que zero.",
    );
  });
});

describe("optionalText", () => {
  it("retorna o texto aparado quando preenchido", () => {
    expect(optionalText("  obs  ")).toBe("obs");
  });

  it.each(["", "   ", undefined, null, 10])("retorna null para %p", (entrada) => {
    expect(optionalText(entrada)).toBeNull();
  });
});

describe("validações reforçadas", () => {
  it.each(["2026-02-31", "2026-04-31", "2026-02-29"])(
    "requireDate rejeita a data inexistente %p",
    (entrada) => {
      expect(() => requireDate(entrada, "data")).toThrow(AppError);
    },
  );

  it("requireDate aceita 29/02 em ano bissexto", () => {
    expect(requireDate("2028-02-29", "data")).toBe("2028-02-29");
  });

  it.each([true, [5], "0x1A", "1e2"])("requirePositiveInteger rejeita %p", (entrada) => {
    expect(() => requirePositiveInteger(entrada, "maximo_voluntarios")).toThrow(AppError);
  });

  it.each(["0x1A", "1e2"])("parseId rejeita %p", (entrada) => {
    expect(() => parseId(entrada)).toThrow(AppError);
  });
});
