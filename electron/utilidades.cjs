const { tr } = require('./i18n.cjs');
const path = require('node:path');

function crearOpcionesDialogoGuardar(opciones = {}, carpetaDocumentos) {
  const filtros = Array.isArray(opciones.filters) ? opciones.filters
    .filter(filtro => filtro && typeof filtro.name === 'string' && Array.isArray(filtro.extensions))
    .map(filtro => ({ name: filtro.name.slice(0, 80), extensions: filtro.extensions.filter(ext => /^[a-z0-9]{1,8}$/i.test(ext)).slice(0, 10) }))
    .filter(filtro => filtro.extensions.length) : [];
  const defaultPath = typeof opciones.defaultPath === 'string' ? path.basename(opciones.defaultPath) : 'Study On';
  return { title: tr('Guardar archivo'), defaultPath: path.join(carpetaDocumentos, defaultPath), filters: filtros };
}

function resolverRutaProtocolo(carpetaWeb, rutaSolicitada) {
  const raiz = path.resolve(carpetaWeb);
  const relativa = rutaSolicitada === '/' ? 'index.html' : rutaSolicitada.replace(/^\/+/, '');
  const archivo = path.resolve(raiz, relativa);
  return archivo === path.join(raiz, 'index.html') || archivo.startsWith(`${raiz}${path.sep}`) ? archivo : null;
}

function esOrigenApp(url) {
  try {
    const origen = new URL(url);
    return origen.protocol === 'study-on:' && origen.hostname === 'app'
      && !origen.username && !origen.password && !origen.port;
  } catch {
    return false;
  }
}

function hayConflictoGitHub(shaRemoto, ultimoShaConocido, forzar = false) {
  return !forzar && (shaRemoto || null) !== (ultimoShaConocido || null);
}

function clasificarErrorEscritura(error) {
  const codigo = typeof error?.code === 'string' ? error.code : '';
  if (['ENOSPC', 'EDQUOT'].includes(codigo)) return 'espacio';
  if (['EACCES', 'EPERM', 'EROFS'].includes(codigo)) return 'permisos';
  if (codigo === 'EFBIG') return 'limite';
  return 'escritura';
}

function mostrarVentanaPantallaCompleta(ventana) {
  if (!ventana || ventana.isDestroyed()) return false;
  if (ventana.isMinimized()) ventana.restore();
  ventana.setFullScreen(true);
  ventana.show();
  ventana.focus();
  return true;
}

module.exports = { crearOpcionesDialogoGuardar, resolverRutaProtocolo, esOrigenApp, hayConflictoGitHub, clasificarErrorEscritura, mostrarVentanaPantallaCompleta };
