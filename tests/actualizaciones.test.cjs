const test = require('node:test');
const assert = require('node:assert/strict');
const { consultarActualizacion, esPosterior } = require('../electron/actualizaciones.cjs');

const responde = (cuerpo, ok = true) => async () => ({ ok, text: async () => cuerpo });

test('compara versiones por números', () => {
  assert.equal(esPosterior('v1.10.0', '1.9.3'), true);
  assert.equal(esPosterior('1.7.0', '1.7.0'), false);
  assert.equal(esPosterior('1.6.0', '1.7.0'), false);
  assert.equal(esPosterior('beta', '1.7.0'), false);
});

test('avisa de una versión nueva con una dirección propia', async () => {
  const cuerpo = JSON.stringify({ tag_name: 'v9.0.0', published_at: '2027-01-02T10:00:00Z', html_url: 'https://otra.example/x' });
  assert.deepEqual(await consultarActualizacion(responde(cuerpo), '1.7.0'), { ok: true, ultima: '9.0.0', fecha: '2027-01-02', hayNueva: true, url: 'https://github.com/DammerungEthan/study_on/releases/tag/v9.0.0' });
  assert.equal((await consultarActualizacion(responde(JSON.stringify({ tag_name: 'v1.7.0' })), '1.7.0')).hayNueva, false);
});

test('sin red o con una respuesta extraña no falla', async () => {
  for (const fetch of [async () => { throw new Error('red'); }, responde('{}', false), responde('<html>'), responde(JSON.stringify({ tag_name: '../../x' }))]) {
    assert.deepEqual(await consultarActualizacion(fetch, '1.7.0'), { ok: false });
  }
});
