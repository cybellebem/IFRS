const { app, request, USER, loginToken, bearer } = require("./helpers");

let userToken;

beforeAll(async () => {
  userToken = await loginToken(USER);
});

describe("GET /dashboard", () => {
  it("200 para usuário autenticado (sucesso)", async () => {
    const res = await request(app).get("/dashboard").set(bearer(userToken));

    expect(res.status).toBe(200);
    expect(typeof res.body).toBe("object");
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).get("/dashboard");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token não informado." });
  });
});

describe("Rotas gerais", () => {
  it("GET / responde que a API está no ar (sucesso)", async () => {
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body.docs).toBe("/api-docs");
  });

  it("404 para rota inexistente (erro)", async () => {
    const res = await request(app).get("/rota-que-nao-existe");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Rota GET /rota-que-nao-existe não encontrada." });
  });
});
