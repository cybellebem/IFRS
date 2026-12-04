const request = require("supertest");
const app = require("../../src/app");

const ADMIN = { email: "admin@ifrs.edu.br", password: "123456" };
const USER = { email: "usuario@ifrs.edu.br", password: "123456" };

/**
 * Faz login pela API e devolve o token JWT.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<string>}
 */
async function loginToken(credentials) {
  const res = await request(app).post("/auth/login").send(credentials);
  if (res.status !== 200) {
    throw new Error(`Login de ${credentials.email} falhou com status ${res.status}`);
  }
  return res.body.token;
}

/**
 * Monta o cabeçalho Authorization.
 * @param {string} token
 */
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

/** Corpo válido para criar/atualizar um evento. */
const novoEvento = (sobrescrever = {}) => ({
  nome: "Mutirão de Teste",
  descricao: "Evento criado pelos testes de integração",
  data: "2027-03-15",
  local: "Campus Porto Alegre",
  maximo_voluntarios: 5,
  ...sobrescrever,
});

module.exports = { app, request, ADMIN, USER, loginToken, bearer, novoEvento };
