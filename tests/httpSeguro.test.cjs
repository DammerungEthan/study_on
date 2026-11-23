const test = require('node:test');
const assert = require('node:assert/strict');
const { solicitarTextoConTiempo } = require('../electron/http-seguro.cjs');

test('aborta la solicitud completa si se demora la respuesta', async () => {
  const fetchLento = (_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('AbortError')), { once: true });
  });
  await assert.rejects(solicitarTextoConTiempo(fetchLento, 'https://api.github.com/test', {}, 5), /superó el límite de 1 segundo/);
});

test('mantiene el límite activo mientras lee el cuerpo de la respuesta', async () => {
  const fetchConCuerpoLento = async (_url, { signal }) => ({
    text: () => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('AbortError')), { once: true }))
  });
  await assert.rejects(solicitarTextoConTiempo(fetchConCuerpoLento, 'https://api.github.com/test', {}, 5), /superó el límite/);
});

test('devuelve la respuesta y el texto si la operación termina dentro del límite', async () => {
  const respuestaEsperada = { ok: true, status: 200 };
  const resultado = await solicitarTextoConTiempo(async () => ({ ...respuestaEsperada, text: async () => '{"ok":true}' }), 'https://api.github.com/test', {}, 100);
  assert.equal(resultado.respuesta.status, 200);
  assert.equal(resultado.texto, '{"ok":true}');
});
