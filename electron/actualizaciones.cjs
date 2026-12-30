// Pregunta a GitHub cuál es la última versión publicada. No envía datos del usuario.
const { solicitarTextoConTiempo } = require('./http-seguro.cjs');

const REPOSITORIO = 'https://github.com/DammerungEthan/study_on';
const API = 'https://api.github.com/repos/DammerungEthan/study_on/releases/latest';
const FORMATO = /^v?(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/;

const partes = version => FORMATO.exec(String(version || ''))?.slice(1).map(Number) || null;
const esPosterior = (candidata, actual) => {
  const a = partes(candidata);
  const b = partes(actual);
  if (!a || !b) return false;
  const distinta = a.findIndex((valor, indice) => valor !== b[indice]);
  return distinta >= 0 && a[distinta] > b[distinta];
};

async function consultarActualizacion(fetchImpl, versionActual, timeoutMs = 8000) {
  try {
    const { respuesta, texto } = await solicitarTextoConTiempo(fetchImpl, API, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Study-On' } }, timeoutMs);
    if (!respuesta.ok || texto.length > 1_000_000) return { ok: false };
    const datos = JSON.parse(texto);
    const numeros = partes(datos.tag_name);
    if (!numeros) return { ok: false };
    const ultima = numeros.join('.');
    const fecha = /^\d{4}-\d{2}-\d{2}/.exec(String(datos.published_at || ''))?.[0] || '';
    // La dirección se construye aquí: no se usa ninguna que llegue en la respuesta.
    return { ok: true, ultima, fecha, hayNueva: esPosterior(ultima, versionActual), url: `${REPOSITORIO}/releases/tag/v${ultima}` };
  } catch {
    return { ok: false };
  }
}

module.exports = { consultarActualizacion, esPosterior };
