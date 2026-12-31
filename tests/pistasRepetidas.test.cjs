const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buscarPistaIgual } = require('../electron/biblioteca-musica.cjs');

test('una pista se reconoce por su contenido, no por el nombre ni solo por el tamaño', async () => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'study-on-pistas-'));
  const escribir = (nombre, texto) => { const ruta = path.join(carpeta, nombre); fs.writeFileSync(ruta, texto); return ruta; };
  const guardada = { id: 'a', extension: '.mp3', bytes: 4 };
  escribir('a.mp3', 'aaaa');
  const rutaDe = pista => path.join(carpeta, pista.id + pista.extension);
  assert.equal(await buscarPistaIgual([guardada], escribir('otro-nombre.mp3', 'aaaa'), '.mp3', 4, rutaDe), guardada);
  assert.equal(await buscarPistaIgual([guardada], escribir('distinta.mp3', 'bbbb'), '.mp3', 4, rutaDe), null);
  assert.equal(await buscarPistaIgual([{ id: 'perdida', extension: '.mp3', bytes: 4 }], escribir('c.mp3', 'aaaa'), '.mp3', 4, rutaDe), null);
  fs.rmSync(carpeta, { recursive: true, force: true });
});
