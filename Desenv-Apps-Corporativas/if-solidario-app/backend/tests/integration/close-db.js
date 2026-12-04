const pool = require("../../src/config/database");

// Fecha o pool do MySQL ao fim de cada arquivo de teste,
// evitando o aviso "Jest did not exit" por conexões abertas.
afterAll(() => pool.end());
