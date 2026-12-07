const { execSync } = require("node:child_process");
const path = require("node:path");

/**
 * Executado uma única vez antes dos testes de integração:
 * recria o banco pelas migrations do Prisma e roda o seed,
 * para que todos os testes partam de um estado conhecido.
 */
module.exports = () => {
  execSync("npm run db:reset", {
    cwd: path.resolve(__dirname, "../.."),
    stdio: "inherit",
  });
};
