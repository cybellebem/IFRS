const { app, request, ADMIN, USER, loginToken, bearer, novoEvento } = require("./helpers");

let adminToken;
let userToken;

beforeAll(async () => {
  adminToken = await loginToken(ADMIN);
  userToken = await loginToken(USER);
});

/** Corpo válido de voluntário; o e-mail precisa ser único em cada teste. */
const novoVoluntario = (email, sobrescrever = {}) => ({
  nome: "Voluntário de Teste",
  email,
  celular: "51988887777",
  ...sobrescrever,
});

/** Cadastra um voluntário pela API (como admin) e devolve o corpo da resposta. */
async function criarVoluntario(email, sobrescrever) {
  const res = await request(app)
    .post("/volunteers")
    .set(bearer(adminToken))
    .send(novoVoluntario(email, sobrescrever));
  expect(res.status).toBe(201);
  return res.body;
}

describe("GET /volunteers", () => {
  it("200 com a lista de voluntários (sucesso)", async () => {
    const res = await request(app).get("/volunteers").set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0); // dados do dml.sql
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).get("/volunteers");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token não informado." });
  });
});

describe("GET /volunteers/:id", () => {
  it("200 com o voluntário (sucesso)", async () => {
    const criado = await criarVoluntario("busca@teste.com");

    const res = await request(app).get(`/volunteers/${criado.id}`).set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: criado.id, email: "busca@teste.com" });
  });

  it("404 quando não existe (erro)", async () => {
    const res = await request(app).get("/volunteers/999999").set(bearer(userToken));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Voluntário não encontrado." });
  });

  it("400 com id inválido (erro)", async () => {
    const res = await request(app).get("/volunteers/abc").set(bearer(userToken));

    expect(res.status).toBe(400);
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).get("/volunteers/1");

    expect(res.status).toBe(401);
  });
});

describe("POST /volunteers", () => {
  it("201 com dados normalizados quando o admin cadastra (sucesso)", async () => {
    const res = await request(app)
      .post("/volunteers")
      .set(bearer(adminToken))
      .send({ nome: "  Maria Teste ", email: " MARIA@Teste.com ", celular: "" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      nome: "Maria Teste",
      email: "maria@teste.com",
      celular: null,
    });
  });

  it("409 com e-mail já cadastrado (erro)", async () => {
    await criarVoluntario("duplicado@teste.com");

    const res = await request(app)
      .post("/volunteers")
      .set(bearer(adminToken))
      .send(novoVoluntario("DUPLICADO@teste.com")); // mesmo e-mail, outra caixa

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Já existe um voluntário com este e-mail." });
  });

  it.each([
    ["sem nome", { nome: "" }, "O campo 'nome' é obrigatório."],
    ["e-mail inválido", { email: "joao@" }, "O e-mail informado é inválido."],
  ])("400 %s (erro)", async (_caso, alteracao, mensagem) => {
    const res = await request(app)
      .post("/volunteers")
      .set(bearer(adminToken))
      .send(novoVoluntario("valido@teste.com", alteracao));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: mensagem });
  });

  it("403 para usuário comum (erro)", async () => {
    const res = await request(app)
      .post("/volunteers")
      .set(bearer(userToken))
      .send(novoVoluntario("comum@teste.com"));

    expect(res.status).toBe(403);
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).post("/volunteers").send(novoVoluntario("anon@teste.com"));

    expect(res.status).toBe(401);
  });
});

describe("PUT /volunteers/:id", () => {
  it("200 quando o admin atualiza, mantendo o próprio e-mail (sucesso)", async () => {
    const criado = await criarVoluntario("edicao@teste.com");

    const res = await request(app)
      .put(`/volunteers/${criado.id}`)
      .set(bearer(adminToken))
      .send(novoVoluntario("edicao@teste.com", { nome: "Nome Atualizado" }));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: criado.id, nome: "Nome Atualizado" });
  });

  it("409 ao usar o e-mail de outro voluntário (erro)", async () => {
    await criarVoluntario("dono@teste.com");
    const outro = await criarVoluntario("outro@teste.com");

    const res = await request(app)
      .put(`/volunteers/${outro.id}`)
      .set(bearer(adminToken))
      .send(novoVoluntario("dono@teste.com"));

    expect(res.status).toBe(409);
  });

  it("404 quando não existe (erro)", async () => {
    const res = await request(app)
      .put("/volunteers/999999")
      .set(bearer(adminToken))
      .send(novoVoluntario("fantasma@teste.com"));

    expect(res.status).toBe(404);
  });

  it("403 para usuário comum (erro)", async () => {
    const criado = await criarVoluntario("protegido@teste.com");

    const res = await request(app)
      .put(`/volunteers/${criado.id}`)
      .set(bearer(userToken))
      .send(novoVoluntario("protegido@teste.com"));

    expect(res.status).toBe(403);
  });
});

describe("DELETE /volunteers/:id", () => {
  it("204 e o voluntário deixa de existir (sucesso)", async () => {
    const criado = await criarVoluntario("excluir@teste.com");

    const res = await request(app).delete(`/volunteers/${criado.id}`).set(bearer(adminToken));
    expect(res.status).toBe(204);

    const depois = await request(app).get(`/volunteers/${criado.id}`).set(bearer(adminToken));
    expect(depois.status).toBe(404);
  });

  it("remove também as inscrições do voluntário em eventos (cascata)", async () => {
    const criado = await criarVoluntario("cascata@teste.com");
    const evento = await request(app)
      .post("/events")
      .set(bearer(adminToken))
      .send(novoEvento({ nome: "Evento da cascata" }));

    await request(app)
      .post(`/events/${evento.body.id}/volunteers`)
      .set(bearer(adminToken))
      .send({ voluntario_id: criado.id })
      .expect(201);

    await request(app).delete(`/volunteers/${criado.id}`).set(bearer(adminToken)).expect(204);

    const depois = await request(app).get(`/events/${evento.body.id}`).set(bearer(adminToken));
    expect(depois.body.voluntarios).toEqual([]);
  });

  it("404 para voluntário inexistente (erro)", async () => {
    const res = await request(app).delete("/volunteers/999999").set(bearer(adminToken));

    expect(res.status).toBe(404);
  });

  it("403 para usuário comum (erro)", async () => {
    const res = await request(app).delete("/volunteers/1").set(bearer(userToken));

    expect(res.status).toBe(403);
  });
});
