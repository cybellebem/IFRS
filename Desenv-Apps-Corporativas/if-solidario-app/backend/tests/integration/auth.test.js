const { app, request, ADMIN, USER, loginToken, bearer } = require("./helpers");

describe("POST /auth/login", () => {
  it("200 com token e dados do admin (sucesso)", async () => {
    const res = await request(app).post("/auth/login").send(ADMIN);

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ email: ADMIN.email, role: "admin" });
  });

  it("200 com papel 'user' para o usuário comum (sucesso)", async () => {
    const res = await request(app).post("/auth/login").send(USER);

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("user");
  });

  it("aceita e-mail com maiúsculas e espaços (normalização)", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "  ADMIN@ifrs.edu.br ", password: ADMIN.password });

    expect(res.status).toBe(200);
  });

  it("401 com senha incorreta (erro)", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: ADMIN.email, password: "senha-errada" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "E-mail ou senha inválidos." });
    expect(res.body).not.toHaveProperty("token");
  });

  it("401 com a mesma mensagem para e-mail inexistente (erro)", async () => {
    const res = await request(app)
      .post("/auth/login")
      .send({ email: "ninguem@ifrs.edu.br", password: "123456" });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "E-mail ou senha inválidos." });
  });

  it("400 sem senha (erro)", async () => {
    const res = await request(app).post("/auth/login").send({ email: ADMIN.email });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "O campo 'password' é obrigatório." });
  });

  it("400 com JSON malformado (erro)", async () => {
    const res = await request(app)
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "admin@ifrs.edu.br",');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "JSON inválido no corpo da requisição." });
  });
});

describe("GET /auth/me", () => {
  it("200 com o payload do token (sucesso)", async () => {
    const token = await loginToken(ADMIN);

    const res = await request(app).get("/auth/me").set(bearer(token));

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toContain(ADMIN.email);
  });

  it("401 sem token (erro)", async () => {
    const res = await request(app).get("/auth/me");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token não informado." });
  });

  it("401 com token adulterado (erro)", async () => {
    const res = await request(app).get("/auth/me").set(bearer("abc.def.ghi"));

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Token inválido ou expirado." });
  });
});
