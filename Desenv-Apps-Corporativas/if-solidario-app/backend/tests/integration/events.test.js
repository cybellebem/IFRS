const { app, request, ADMIN, USER, loginToken, bearer, novoEvento } = require("./helpers");

let adminToken;
let userToken;

beforeAll(async () => {
  adminToken = await loginToken(ADMIN);
  userToken = await loginToken(USER);
});

/** Cria um evento pela API (como admin) e devolve o corpo da resposta. */
async function criarEvento(sobrescrever) {
  const res = await request(app)
    .post("/events")
    .set(bearer(adminToken))
    .send(novoEvento(sobrescrever));
  expect(res.status).toBe(201);
  return res.body;
}

describe("GET /events", () => {
  it("200 com a lista de eventos e total de voluntários (sucesso)", async () => {
    const res = await request(app).get("/events").set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0); // dados do dml.sql
    expect(res.body[0]).toHaveProperty("total_voluntarios");
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).get("/events");

    expect(res.status).toBe(401);
  });
});

describe("GET /events/:id", () => {
  it("200 com o evento e a lista de voluntários (sucesso)", async () => {
    const criado = await criarEvento();

    const res = await request(app).get(`/events/${criado.id}`).set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: criado.id, nome: "Mutirão de Teste" });
    expect(res.body.voluntarios).toEqual([]);
  });

  it("404 quando o evento não existe (erro)", async () => {
    const res = await request(app).get("/events/999999").set(bearer(userToken));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Evento não encontrado." });
  });

  it("400 com id inválido (erro)", async () => {
    const res = await request(app).get("/events/abc").set(bearer(userToken));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "O id informado é inválido." });
  });
});

describe("POST /events", () => {
  it("201 com Location quando o admin cadastra (sucesso)", async () => {
    const res = await request(app).post("/events").set(bearer(adminToken)).send(novoEvento());

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/events/${res.body.id}`);
    expect(res.body).toMatchObject({
      nome: "Mutirão de Teste",
      local: "Campus Porto Alegre",
      maximo_voluntarios: 5,
    });
  });

  it("403 quando um usuário comum tenta cadastrar (erro)", async () => {
    const res = await request(app).post("/events").set(bearer(userToken)).send(novoEvento());

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: "Acesso permitido apenas para: admin." });
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).post("/events").send(novoEvento());

    expect(res.status).toBe(401);
  });

  it.each([
    ["sem nome", { nome: "" }, "O campo 'nome' é obrigatório."],
    [
      "data inexistente",
      { data: "2027-02-31" },
      "O campo 'data' deve estar no formato AAAA-MM-DD.",
    ],
    [
      "limite zero",
      { maximo_voluntarios: 0 },
      "O campo 'maximo_voluntarios' deve ser um inteiro maior que zero.",
    ],
  ])("400 %s (erro)", async (_caso, alteracao, mensagem) => {
    const res = await request(app)
      .post("/events")
      .set(bearer(adminToken))
      .send(novoEvento(alteracao));

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: mensagem });
  });
});

describe("PUT /events/:id", () => {
  it("200 quando o admin atualiza (sucesso)", async () => {
    const criado = await criarEvento();

    const res = await request(app)
      .put(`/events/${criado.id}`)
      .set(bearer(adminToken))
      .send(novoEvento({ nome: "Mutirão Atualizado", maximo_voluntarios: 8 }));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ nome: "Mutirão Atualizado", maximo_voluntarios: 8 });
  });

  it("404 quando o evento não existe (erro)", async () => {
    const res = await request(app).put("/events/999999").set(bearer(adminToken)).send(novoEvento());

    expect(res.status).toBe(404);
  });

  it("403 para usuário comum (erro)", async () => {
    const criado = await criarEvento();

    const res = await request(app)
      .put(`/events/${criado.id}`)
      .set(bearer(userToken))
      .send(novoEvento());

    expect(res.status).toBe(403);
  });
});

describe("DELETE /events/:id", () => {
  it("204 e o evento deixa de existir (sucesso)", async () => {
    const criado = await criarEvento();

    const res = await request(app).delete(`/events/${criado.id}`).set(bearer(adminToken));
    expect(res.status).toBe(204);

    const depois = await request(app).get(`/events/${criado.id}`).set(bearer(adminToken));
    expect(depois.status).toBe(404);
  });

  it("404 ao excluir evento inexistente (erro)", async () => {
    const res = await request(app).delete("/events/999999").set(bearer(adminToken));

    expect(res.status).toBe(404);
  });
});

describe("Inscrições e limite de vagas", () => {
  let evento;
  let voluntario1;
  let voluntario2;

  beforeAll(async () => {
    evento = await criarEvento({ nome: "Evento com 1 vaga", maximo_voluntarios: 1 });

    const lista = await request(app).get("/volunteers").set(bearer(adminToken));
    [voluntario1, voluntario2] = lista.body; // voluntários do dml.sql
  });

  it("201 ao inscrever voluntário com vaga disponível (sucesso)", async () => {
    const res = await request(app)
      .post(`/events/${evento.id}/volunteers`)
      .set(bearer(userToken))
      .send({ voluntario_id: voluntario1.id });

    expect(res.status).toBe(201);
    expect(res.body.total_voluntarios).toBe(1);
  });

  it("409 ao inscrever o mesmo voluntário de novo (erro)", async () => {
    const res = await request(app)
      .post(`/events/${evento.id}/volunteers`)
      .set(bearer(userToken))
      .send({ voluntario_id: voluntario1.id });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Voluntário já inscrito neste evento." });
  });

  it("409 quando o evento está lotado (erro)", async () => {
    const res = await request(app)
      .post(`/events/${evento.id}/volunteers`)
      .set(bearer(userToken))
      .send({ voluntario_id: voluntario2.id });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "Evento lotado: limite máximo de voluntários atingido." });
  });

  it("404 com voluntário inexistente (erro)", async () => {
    const res = await request(app)
      .post(`/events/${evento.id}/volunteers`)
      .set(bearer(userToken))
      .send({ voluntario_id: 999999 });

    // O evento está lotado, mas o voluntário é verificado antes do limite.
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Voluntário não encontrado." });
  });

  it("204 ao cancelar a inscrição (sucesso)", async () => {
    const res = await request(app)
      .delete(`/events/${evento.id}/volunteers/${voluntario1.id}`)
      .set(bearer(userToken));

    expect(res.status).toBe(204);
  });

  it("404 ao cancelar inscrição que não existe mais (erro)", async () => {
    const res = await request(app)
      .delete(`/events/${evento.id}/volunteers/${voluntario1.id}`)
      .set(bearer(userToken));

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Inscrição não encontrada." });
  });
});

describe("PUT /events/:id com inscritos", () => {
  it("400 ao reduzir o limite abaixo do número de inscritos (erro)", async () => {
    const evento = await criarEvento({ nome: "Evento com 2 inscritos", maximo_voluntarios: 2 });
    const lista = await request(app).get("/volunteers").set(bearer(adminToken));
    const [v1, v2] = lista.body;

    for (const voluntario of [v1, v2]) {
      await request(app)
        .post(`/events/${evento.id}/volunteers`)
        .set(bearer(adminToken))
        .send({ voluntario_id: voluntario.id })
        .expect(201);
    }

    const res = await request(app)
      .put(`/events/${evento.id}`)
      .set(bearer(adminToken))
      .send(novoEvento({ maximo_voluntarios: 1 }));

    expect(res.status).toBe(400);
    expect(res.body.error).toContain("já possui 2 voluntários inscritos");
  });
});
