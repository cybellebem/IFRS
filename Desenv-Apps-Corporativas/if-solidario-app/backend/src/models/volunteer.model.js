const prisma = require("../config/prisma");

/**
 * @typedef {object} VolunteerData
 * @property {string} nome
 * @property {string} email
 * @property {string|null} celular
 */

/**
 * @typedef {VolunteerData & { id: number }} Volunteer
 */

/** Colunas devolvidas pela API (equivalente a "SELECT id, nome, email, celular"). */
const VOLUNTEER_FIELDS = { id: true, nome: true, email: true, celular: true };

/**
 * Model de voluntários: acesso à tabela `voluntarios` via Prisma.
 */
class VolunteerModel {
  /**
   * Lista todos os voluntários, ordenados por nome.
   * @returns {Promise<Volunteer[]>}
   */
  findAll() {
    return prisma.voluntario.findMany({ select: VOLUNTEER_FIELDS, orderBy: { nome: "asc" } });
  }

  /**
   * Busca um voluntário pelo id.
   * @param {number} id
   * @returns {Promise<Volunteer|null>}
   */
  findById(id) {
    return prisma.voluntario.findUnique({ where: { id }, select: VOLUNTEER_FIELDS });
  }

  /**
   * Busca um voluntário pelo e-mail.
   * @param {string} email
   * @returns {Promise<Volunteer|null>}
   */
  findByEmail(email) {
    return prisma.voluntario.findUnique({ where: { email }, select: VOLUNTEER_FIELDS });
  }

  /**
   * Insere um novo voluntário.
   * @param {VolunteerData} volunteer
   * @returns {Promise<number>} Id do voluntário criado.
   */
  async create(volunteer) {
    const { id } = await prisma.voluntario.create({
      data: { nome: volunteer.nome, email: volunteer.email, celular: volunteer.celular },
      select: { id: true },
    });
    return id;
  }

  /**
   * Atualiza um voluntário existente.
   * @param {number} id
   * @param {VolunteerData} volunteer
   * @returns {Promise<boolean>} `true` se algum registro foi afetado.
   */
  async update(id, volunteer) {
    const { count } = await prisma.voluntario.updateMany({
      where: { id },
      data: { nome: volunteer.nome, email: volunteer.email, celular: volunteer.celular },
    });
    return count > 0;
  }

  /**
   * Remove um voluntário (as inscrições são removidas em cascata pelo banco).
   * @param {number} id
   * @returns {Promise<boolean>} `true` se o voluntário existia.
   */
  async remove(id) {
    const { count } = await prisma.voluntario.deleteMany({ where: { id } });
    return count > 0;
  }

  /**
   * Conta o total de voluntários cadastrados.
   * @returns {Promise<number>}
   */
  count() {
    return prisma.voluntario.count();
  }
}

module.exports = new VolunteerModel();
