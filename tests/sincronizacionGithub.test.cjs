const test = require('node:test');
const assert = require('node:assert/strict');
const { sincronizarRespaldo } = require('../electron/sincronizar-respaldo.cjs');

const contenido = JSON.stringify({ formato: 'study-on-respaldo', datos: { tareas: [] } });
const base = { destino: 'usuario/privado/backup.json', branch: 'main', lastSha: 'sha-1', lastPayloadHash: '', lastSyncedAt: null };
const dependencias = cambios => ({
  contenido, config: base, repo: { owner: 'usuario', repo: 'privado' }, ruta: 'backup.json', ahora: new Date('2026-11-23T12:00:00Z'),
  obtenerArchivo: async () => ({ sha: 'sha-1' }), solicitar: async () => ({ content: { sha: 'sha-2' }, commit: { sha: 'commit-1' } }), guardarConfig: async config => { cambios.config = config; },
  ...cambios
});

test('sube respaldo y guarda SHA y hash nuevos tras confirmación remota', async () => {
  const cambios = {};
  const options = dependencias(cambios);
  let llamada;
  options.solicitar = async (...args) => { llamada = args; return { content: { sha: 'sha-2' }, commit: { sha: 'commit-1' } }; };
  const resultado = await sincronizarRespaldo(options);
  assert.equal(resultado.ok, true);
  assert.equal(resultado.commit, 'commit-1');
  assert.equal(cambios.config.lastSha, 'sha-2');
  const cuerpo = JSON.parse(llamada[1].body);
  assert.equal(Buffer.from(cuerpo.content, 'base64').toString(), contenido);
  assert.equal(cuerpo.sha, 'sha-1');
});

test('no reemplaza si cambió el SHA remoto desde el último guardado local', async () => {
  const options = dependencias({});
  options.obtenerArchivo = async () => ({ sha: 'sha-externo' });
  options.solicitar = async () => assert.fail('no debe subir ante conflicto');
  assert.equal((await sincronizarRespaldo(options)).conflicto, true);
});

test('omite PUT cuando el respaldo ya tiene el mismo hash', async () => {
  const crypto = require('node:crypto');
  const options = dependencias({});
  options.config = { ...base, lastPayloadHash: crypto.createHash('sha256').update(contenido).digest('hex') };
  options.solicitar = async () => assert.fail('no debe subir contenido sin cambios');
  assert.equal((await sincronizarRespaldo(options)).sinCambios, true);
});

test('propaga fallo de red y conserva la configuración anterior', async () => {
  const opciones = dependencias({});
  opciones.solicitar = async () => { throw new Error('red fuera de línea'); };
  await assert.rejects(sincronizarRespaldo(opciones), /red fuera de línea/);
});

test('ignora el SHA guardado para otro repositorio o archivo', async () => {
  for (const destino of ['usuario/anterior/backup.json', undefined]) {
    const cambios = {};
    const options = dependencias(cambios);
    options.config = { ...base, destino };
    options.obtenerArchivo = async () => null;
    assert.equal((await sincronizarRespaldo(options)).ok, true);
    assert.equal(cambios.config.destino, 'usuario/privado/backup.json');
  }
});
