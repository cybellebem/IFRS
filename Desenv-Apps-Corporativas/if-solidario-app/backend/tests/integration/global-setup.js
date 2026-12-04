const { execSync } = require("node:child_process");
const path = require("node:path");

/**
 * Executado uma única vez antes dos testes de integração:
 * recria o banco com os dados fictícios para que todos os testes
 * partam de um estado conhecido.
 */
module.exports = () => {
  execSync("node src/database/reset.js", {
    cwd: path.resolve(__dirname, "../.."),
    stdio: "inherit",
  });
};
