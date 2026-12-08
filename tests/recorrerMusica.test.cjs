const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { listarArchivosAudio } = require('../electron/recorrer-musica.cjs');

test('busca formatos compatibles de manera recursiva y omite otras extensiones', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'study-on-music-'));
  try {
    await fs.mkdir(path.join(temp, 'album'));
    await fs.writeFile(path.join(temp, 'album', 'tema.MP3'), 'audio');
    await fs.writeFile(path.join(temp, 'ignorar.txt'), 'texto');
    await fs.writeFile(path.join(temp, 'otra.ogg'), 'audio');
    const resultado = await listarArchivosAudio(temp, new Set(['.mp3', '.wav', '.ogg']));
    assert.deepEqual(resultado.rutas.map(ruta => path.basename(ruta)).sort(), ['otra.ogg', 'tema.MP3']);
    assert.equal(resultado.limiteAlcanzado, false);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
});

test('limita la cantidad de pistas y el número de entradas recorridas', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'study-on-music-limit-'));
  try {
    await Promise.all(Array.from({ length: 6 }, (_, i) => fs.writeFile(path.join(temp, `${i}.wav`), 'audio')));
    const resultado = await listarArchivosAudio(temp, new Set(['.wav']), { maxPistas: 2, maxEntradas: 20 });
    assert.equal(resultado.rutas.length, 2);
    assert.equal(resultado.limiteAlcanzado, true);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
});
