const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const AppError = require("../errors/AppError");
const userModel = require("../models/user.model");
const logger = require("../config/logger");
const { requireEmail, requireText } = require("../utils/validators");

const TOKEN_EXPIRATION = "1h";
const INVALID_CREDENTIALS = "E-mail ou senha inválidos.";

/**
 * @typedef {object} TokenPayload
 * @property {string} email
 * @property {"admin"|"user"} role
 */

/**
 * Service de autenticação: valida credenciais e emite/verifica tokens JWT.
 * Registra tentativas de login sem nunca incluir senha ou token nos logs.
 */
class AuthService {
  /**
   * @param {typeof userModel} users Model de usuários (injetado para facilitar testes).
   * @param {typeof logger} log Logger Winston (injetado para facilitar testes).
   */
  constructor(users = userModel, log = logger) {
    this.users = users;
    this.logger = log;
  }

  /**
   * Autentica o usuário e gera um token JWT com payload `{ email, role }`.
   * A mensagem de erro é a mesma para e-mail inexistente e senha incorreta,
   * evitando enumeração de usuários; o motivo real fica apenas no log.
   * @param {{ email?: string, password?: string }} [credentials]
   * @returns {Promise<{ token: string, user: TokenPayload }>}
   * @throws {AppError} 400 se faltar dado; 401 se as credenciais forem inválidas.
   */
  async login({ email, password } = {}) {
    const normalizedEmail = requireEmail(email);
    const plainPassword = requireText(password, "password");

    const user = await this.users.findByEmail(normalizedEmail);
    if (!user) {
      this.logger.warn("Falha de login", {
        email: normalizedEmail,
        motivo: "usuário não encontrado",
      });
      throw AppError.unauthorized(INVALID_CREDENTIALS);
    }

    const isValid = await bcrypt.compare(plainPassword, user.senha);
    if (!isValid) {
      this.logger.warn("Falha de login", { email: normalizedEmail, motivo: "senha inválida" });
      throw AppError.unauthorized(INVALID_CREDENTIALS);
    }

    const payload = { email: user.email, role: user.cargo };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRATION });

    this.logger.info("Login realizado", payload);
    return { token, user: payload };
  }

  /**
   * Verifica um token JWT e devolve seu payload.
   * Registra o tipo de falha (expirado x assinatura inválida), nunca o token em si.
   * @param {string} token
   * @returns {TokenPayload}
   * @throws {AppError} 401 se o token for inválido ou estiver expirado.
   */
  verifyToken(token) {
    try {
      const { email, role } = jwt.verify(token, process.env.JWT_SECRET);
      return { email, role };
    } catch (error) {
      this.logger.warn("Token JWT rejeitado", { motivo: error.name });
      throw AppError.unauthorized("Token inválido ou expirado.");
    }
  }
}

module.exports = new AuthService();
module.exports.AuthService = AuthService;
