const { tr } = require('./i18n.cjs');
const crypto = require('node:crypto');

const destinoRespaldo = (repo, ruta) => `${repo.owner}/${repo.repo}/${ruta}`;

async function sincronizarRespaldo({ contenido, forzar = false, config, obtenerArchivo, solicitar, guardarConfig, repo, ruta, ahora = new Date() }) {
  const branch = config.branch || 'main';
  const destino = destinoRespaldo(repo, ruta);
  // Un SHA guardado para otro repositorio o archivo no permite comparar.
  if (config.destino !== destino) config = { ...config, lastSha: null, lastPayloadHash: null, lastSyncedAt: null };
  const existente = await obtenerArchivo(branch);
  const shaRemoto = existente?.sha || null;
  if (!forzar && shaRemoto !== (config.lastSha || null)) return { conflicto: true, branch, ruta };

  const hashContenido = crypto.createHash('sha256').update(contenido).digest('hex');
  if (shaRemoto && hashContenido === config.lastPayloadHash) {
    return { ok: true, sinCambios: true, ultimaSincronizacion: config.lastSyncedAt || null };
  }

  const respuesta = await solicitar(`/repos/${repo.owner}/${repo.repo}/contents/${ruta}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: tr('Actualiza respaldo Study On ({0})', ahora.toISOString()),
      content: Buffer.from(contenido, 'utf8').toString('base64'),
      branch,
      ...(shaRemoto ? { sha: shaRemoto } : {})
    })
  });
  const sincronizadoEn = ahora.toISOString();
  await guardarConfig({ ...config, destino, branch, lastSha: respuesta.content?.sha || null, lastPayloadHash: hashContenido, lastSyncedAt: sincronizadoEn });
  return { ok: true, ultimaSincronizacion: sincronizadoEn, commit: respuesta.commit?.sha || null };
}

module.exports = { destinoRespaldo, sincronizarRespaldo };
