/**
 * Cria um objeto `res` falso do Express com `status` e `json` encadeáveis.
 * @returns {{ status: jest.Mock, json: jest.Mock }}
 */
function mockResponse() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

module.exports = { mockResponse };
