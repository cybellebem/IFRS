const prisma = require("../config/prisma");

/**
 * @typedef {object} User
 * @property {number} id
 * @property {string} email
 * @property {string} senha Hash bcrypt da senha.
 * @property {"admin"|"user"} cargo
 */

/**
 * Model de usuários: acesso à tabela `usuarios` via Prisma.
 */
class UserModel {
  /**
   * Busca um usuário pelo e-mail.
   * @param {string} email
   * @returns {Promise<User|null>}
   */
  findByEmail(email) {
    return prisma.usuario.findUnique({
      where: { email },
      select: { id: true, email: true, senha: true, cargo: true },
    });
  }
}

module.exports = new UserModel();
