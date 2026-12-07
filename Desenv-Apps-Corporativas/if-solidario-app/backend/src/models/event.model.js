const prisma = require("../config/prisma");

/**
 * @typedef {object} EventData
 * @property {string} nome
 * @property {string} descricao
 * @property {string} data Data no formato YYYY-MM-DD.
 * @property {string} local
 * @property {number} maximo_voluntarios
 */

/**
 * @typedef {EventData & { id: number, total_voluntarios: number }} Event
 */

/** Inclui a contagem de inscrições (equivalente ao COUNT do LEFT JOIN). */
const WITH_TOTAL = { _count: { select: { inscricoes: true } } };

/** Colunas de voluntário devolvidas na lista de inscritos. */
const VOLUNTEER_FIELDS = { id: true, nome: true, email: true, celular: true };

/**
 * Converte o registro do Prisma no formato devolvido pela API.
 * @param {object} row Evento com `_count.inscricoes`.
 * @returns {Event}
 */
function toEvent(row) {
  return {
    id: row.id,
    nome: row.nome,
    descricao: row.descricao,
    data: row.data.toISOString().slice(0, 10), // Date → "YYYY-MM-DD"
    local: row.local,
    maximo_voluntarios: row.maximo_voluntarios,
    total_voluntarios: row._count.inscricoes,
  };
}

/**
 * Converte os dados validados pelo service no formato do Prisma.
 * @param {EventData} event
 */
function toRow(event) {
  return {
    nome: event.nome,
    descricao: event.descricao,
    data: new Date(`${event.data}T00:00:00Z`),
    local: event.local,
    maximo_voluntarios: event.maximo_voluntarios,
  };
}

/**
 * Model de eventos: acesso às tabelas `eventos` e `eventos_voluntarios` via Prisma.
 */
class EventModel {
  /**
   * Lista todos os eventos com a quantidade de voluntários inscritos.
   * @returns {Promise<Event[]>}
   */
  async findAll() {
    const rows = await prisma.evento.findMany({
      include: WITH_TOTAL,
      orderBy: [{ data: "asc" }, { id: "asc" }],
    });
    return rows.map(toEvent);
  }

  /**
   * Busca um evento pelo id.
   * @param {number} id
   * @returns {Promise<Event|null>}
   */
  async findById(id) {
    const row = await prisma.evento.findUnique({ where: { id }, include: WITH_TOTAL });
    return row ? toEvent(row) : null;
  }

  /**
   * Insere um novo evento.
   * @param {EventData} event
   * @returns {Promise<number>} Id do evento criado.
   */
  async create(event) {
    const { id } = await prisma.evento.create({ data: toRow(event), select: { id: true } });
    return id;
  }

  /**
   * Atualiza um evento existente.
   * @param {number} id
   * @param {EventData} event
   * @returns {Promise<boolean>} `true` se algum registro foi afetado.
   */
  async update(id, event) {
    const { count } = await prisma.evento.updateMany({ where: { id }, data: toRow(event) });
    return count > 0;
  }

  /**
   * Remove um evento (as inscrições são removidas em cascata pelo banco).
   * @param {number} id
   * @returns {Promise<boolean>} `true` se o evento existia.
   */
  async remove(id) {
    const { count } = await prisma.evento.deleteMany({ where: { id } });
    return count > 0;
  }

  /**
   * Lista os voluntários inscritos em um evento, ordenados por nome.
   * @param {number} eventId
   * @returns {Promise<import("./volunteer.model").Volunteer[]>}
   */
  findVolunteers(eventId) {
    return prisma.voluntario.findMany({
      where: { inscricoes: { some: { evento_id: eventId } } },
      select: VOLUNTEER_FIELDS,
      orderBy: { nome: "asc" },
    });
  }

  /**
   * Verifica se um voluntário já está inscrito no evento.
   * @param {number} eventId
   * @param {number} volunteerId
   * @returns {Promise<boolean>}
   */
  async hasVolunteer(eventId, volunteerId) {
    const total = await prisma.eventoVoluntario.count({
      where: { evento_id: eventId, voluntario_id: volunteerId },
    });
    return total > 0;
  }

  /**
   * Inscreve um voluntário em um evento.
   * @param {number} eventId
   * @param {number} volunteerId
   * @returns {Promise<void>}
   */
  async addVolunteer(eventId, volunteerId) {
    await prisma.eventoVoluntario.create({
      data: { evento_id: eventId, voluntario_id: volunteerId },
    });
  }

  /**
   * Cancela a inscrição de um voluntário em um evento.
   * @param {number} eventId
   * @param {number} volunteerId
   * @returns {Promise<boolean>} `true` se a inscrição existia.
   */
  async removeVolunteer(eventId, volunteerId) {
    const { count } = await prisma.eventoVoluntario.deleteMany({
      where: { evento_id: eventId, voluntario_id: volunteerId },
    });
    return count > 0;
  }
}

module.exports = new EventModel();
