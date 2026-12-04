// Carrega o .env (DB_HOST, DB_USER...) — o app.js não faz isso, só o server.js.
require("dotenv").config({ quiet: true });

// Sobrescreve o que precisa ser fixo nos testes (vem depois do dotenv, então prevalece).
process.env.NODE_ENV = "test"; // deixa o Winston silencioso
process.env.JWT_SECRET = "segredo-de-teste";
