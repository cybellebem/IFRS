/** Opções comuns aos projetos de teste. */
const base = {
  testEnvironment: "node",
  setupFiles: ["<rootDir>/tests/setup-env.js"],
  clearMocks: true,
};

/** @type {import("jest").Config} */
module.exports = {
  collectCoverageFrom: [
    "src/**/*.js",
    "!src/server.js",
    "!src/database/**",
    "!src/docs/**",
    "!src/config/swagger.js",
  ],
  projects: [
    {
      ...base,
      displayName: "unit",
      testMatch: ["<rootDir>/tests/unit/**/*.test.js"],
    },
    {
      ...base,
      displayName: "integration",
      testMatch: ["<rootDir>/tests/integration/**/*.test.js"],
      globalSetup: "<rootDir>/tests/integration/global-setup.js",
      setupFilesAfterEnv: ["<rootDir>/tests/integration/close-db.js"],
    },
  ],
};
