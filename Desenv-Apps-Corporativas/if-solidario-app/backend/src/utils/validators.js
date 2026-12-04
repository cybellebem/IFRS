const AppError = require("../errors/AppError");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const POSITIVE_INTEGER_REGEX = /^[1-9]\d*$/;

/**
 * Converte o valor em inteiro positivo, aceitando apenas número ou texto com dígitos.
 * Rejeita booleanos, arrays, hexadecimal ("0x1A") e notação científica ("1e2"),
 * que `Number()` aceitaria silenciosamente.
 * @param {unknown} value
 * @returns {number|null} O inteiro, ou `null` se o valor for inválido.
 */
function toPositiveInteger(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value !== "string" || !POSITIVE_INTEGER_REGEX.test(value.trim())) {
    return null;
  }
  const number = Number(value.trim());
  return Number.isSafeInteger(number) ? number : null;
}

/**
 * Verifica se o texto AAAA-MM-DD representa uma data que existe no calendário.
 * `Date.parse("2026-02-31")` não falha (vira 03/03), por isso a data é
 * reconstruída e comparada com o texto original.
 * @param {string} text
 * @returns {boolean}
 */
function isValidCalendarDate(text) {
  if (!DATE_REGEX.test(text)) {
    return false;
  }
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

/**
 * Converte um parâmetro de rota em id inteiro positivo.
 * @param {string|number} value
 * @param {string} [label="id"] Nome do campo usado na mensagem de erro.
 * @returns {number}
 * @throws {AppError} Quando o valor não é um inteiro positivo.
 */
function parseId(value, label = "id") {
  const id = toPositiveInteger(value);
  if (id === null) {
    throw AppError.badRequest(`O ${label} informado é inválido.`);
  }
  return id;
}

/**
 * Garante que o valor seja um texto não vazio e o retorna sem espaços nas pontas.
 * @param {unknown} value
 * @param {string} field Nome do campo usado na mensagem de erro.
 * @returns {string}
 * @throws {AppError}
 */
function requireText(value, field) {
  if (typeof value !== "string" || value.trim() === "") {
    throw AppError.badRequest(`O campo '${field}' é obrigatório.`);
  }
  return value.trim();
}

/**
 * Valida e normaliza (minúsculas) um e-mail.
 * @param {unknown} value
 * @returns {string}
 * @throws {AppError}
 */
function requireEmail(value) {
  const email = requireText(value, "email").toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw AppError.badRequest("O e-mail informado é inválido.");
  }
  return email;
}

/**
 * Valida uma data existente no formato YYYY-MM-DD.
 * @param {unknown} value
 * @param {string} field
 * @returns {string}
 * @throws {AppError}
 */
function requireDate(value, field) {
  const date = requireText(value, field);
  if (!isValidCalendarDate(date)) {
    throw AppError.badRequest(`O campo '${field}' deve estar no formato AAAA-MM-DD.`);
  }
  return date;
}

/**
 * Valida um número inteiro maior que zero.
 * @param {unknown} value
 * @param {string} field
 * @returns {number}
 * @throws {AppError}
 */
function requirePositiveInteger(value, field) {
  const number = toPositiveInteger(value);
  if (number === null) {
    throw AppError.badRequest(`O campo '${field}' deve ser um inteiro maior que zero.`);
  }
  return number;
}

/**
 * Normaliza um texto opcional: retorna `null` quando vazio.
 * @param {unknown} value
 * @returns {string|null}
 */
function optionalText(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

module.exports = {
  parseId,
  requireText,
  requireEmail,
  requireDate,
  requirePositiveInteger,
  optionalText,
};
