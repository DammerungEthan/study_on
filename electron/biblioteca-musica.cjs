const { tr } = require('./i18n.cjs');
const fs = require('node:fs');
const PLAYLISTS = ['general', 'concentracion'];

// La misma pista es la que tiene el mismo contenido, se llame como se llame. Solo
// se leen las que coinciden en formato y tamaño; una que no se pueda leer no cuenta.
async function buscarPistaIgual(pistas, origen, extension, bytes, rutaDe) {
  let contenido = null;
  for (const pista of pistas) {
    if (pista.extension !== extension || pista.bytes !== bytes) continue;
    try {
      contenido ||= await fs.promises.readFile(origen);
      if (contenido.equals(await fs.promises.readFile(rutaDe(pista)))) return pista;
    } catch { /* se importa */ }
  }
  return null;
}

function normalizarBibliotecaMusica(contenido, extensiones, limiteBytes) {
  const pistas = Array.isArray(contenido) ? contenido : contenido?.pistas;
  const normalizadas = Array.isArray(pistas) ? pistas.filter(item => item
    && typeof item.id === 'string' && /^[a-f0-9-]{36}$/i.test(item.id)
    && extensiones.has(item.extension)
    && typeof item.nombre === 'string' && item.nombre.length <= 180
    && Number.isInteger(item.bytes) && item.bytes > 0 && item.bytes <= limiteBytes)
    .map(({ id, nombre, extension, bytes }) => ({ id, nombre, extension, bytes })) : [];
  const ids = new Set(normalizadas.map(item => item.id));
  const normalizarLista = valor => [...new Set((Array.isArray(valor) ? valor : []).filter(id => ids.has(id)))];
  return {
    pistas: normalizadas,
    playlists: {
      general: normalizarLista(Array.isArray(contenido) ? normalizadas.map(item => item.id) : contenido?.playlists?.general),
      concentracion: normalizarLista(contenido?.playlists?.concentracion)
    }
  };
}

function alternarPistaEnPlaylist(playlists, id, playlist) {
  if (!PLAYLISTS.includes(playlist) || typeof id !== 'string') throw new Error(tr('La playlist solicitada no es válida.'));
  const actual = Array.isArray(playlists?.[playlist]) ? playlists[playlist] : [];
  return {
    ...playlists,
    [playlist]: actual.includes(id) ? actual.filter(actualId => actualId !== id) : [...actual, id]
  };
}

module.exports = { normalizarBibliotecaMusica, alternarPistaEnPlaylist, buscarPistaIgual };
