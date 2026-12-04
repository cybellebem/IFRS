/**
 * Configuração separada para os testes de ponta a ponta (Selenium).
 * Fica fora do jest.config.js para que `npm test` e `npm run test:coverage`
 * não dependam do navegador nem do front-end rodando.
 * @type {import("jest").Config}
 */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/e2e/**/*.test.js"],
  testTimeout: 30000,
};
