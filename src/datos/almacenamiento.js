import { tr } from '../i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MAX_BYTES_RESPALDO, validarDatosRespaldo, validarTamanoRespaldo } from './validacionRespaldo';

const SCHEMA_VERSION_RESPALDO = 1;
const VERSION_APLICACION_RESPALDO = require('../../app.json').expo.version;

// Almacenamiento principal sobre IndexedDB (sin límite práctico de 5 MB),
// con AsyncStorage como respaldo para datos antiguos o entornos sin IndexedDB.
const NOMBRE_BASE = 'study-on';
const VERSION_BASE = 1;
const ALMACEN = 'claves';
const CLAVE_ESPEJO = 'study-on-espejo-temporal';
const PREFIJO_ASYNC_FALLBACK = 'study-on-async-fallback-v1:';
const CLAVE_INDICE_VERSIONES = 'study-on-versiones-indice';
const PREFIJO_VERSION = 'study-on-version:';
const MAX_VERSIONES = 8;

const codigoErrorEscritura = error => {
  if (error?.name === 'QuotaExceededError') return 'espacio';
  if (['SecurityError', 'NotAllowedError'].includes(error?.name)) return 'permisos';
  return 'escritura';
};

let promesaBase = null;
const mediosPendientes = new Map();
// Imágenes que han pasado por un editor en esta sesión: deshacer o pegar pueden
// devolverlas al apunte, así que no se borran hasta el siguiente arranque.
const mediosRetenidos = new Set();
export const retenerImagen = imagenId => { mediosRetenidos.add(imagenId); };
const colasContenidoNota = new Map();

const encolarOperacionNota = (clave, operacion) => {
  const anterior = colasContenidoNota.get(clave) || Promise.resolve();
  const actual = anterior.catch(() => {}).then(operacion);
  colasContenidoNota.set(clave, actual);
  const limpiar = () => {
    if (colasContenidoNota.get(clave) === actual) colasContenidoNota.delete(clave);
  };
  actual.then(limpiar, limpiar);
  return actual;
};

const abrirBase = () => {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!promesaBase) {
    promesaBase = new Promise((resolve, reject) => {
      try {
        const solicitud = indexedDB.open(NOMBRE_BASE, VERSION_BASE);
        solicitud.onupgradeneeded = () => {
          const base = solicitud.result;
          if (!base.objectStoreNames.contains(ALMACEN)) base.createObjectStore(ALMACEN);
        };
        solicitud.onsuccess = () => resolve(solicitud.result);
        solicitud.onerror = () => reject(solicitud.error || new Error(tr('No se pudo abrir IndexedDB.')));
        solicitud.onblocked = () => reject(new Error(tr('IndexedDB está bloqueado por otra conexión.')));
      } catch (error) {
        reject(error);
      }
    }).catch(error => {
      promesaBase = null;
      throw error;
    });
  }
  return promesaBase;
};

const ejecutar = async (modo, operacion) => {
  const base = await abrirBase();
  if (!base) return undefined;
  return new Promise((resolve, reject) => {
    try {
      const transaccion = base.transaction(ALMACEN, modo);
      const almacen = transaccion.objectStore(ALMACEN);
      const solicitud = operacion(almacen);
      transaccion.oncomplete = () => resolve(solicitud ? solicitud.result : undefined);
      transaccion.onerror = () => reject(transaccion.error || new Error(tr('Error de IndexedDB')));
      transaccion.onabort = () => reject(transaccion.error || new Error(tr('Transacción cancelada')));
    } catch (error) {
      reject(error);
    }
  });
};

const leerEntradasRelevantes = async clave => {
  const base = await abrirBase();
  if (!base) return null;
  return new Promise((resolve, reject) => {
    try {
      const transaccion = base.transaction(ALMACEN, 'readonly');
      const almacen = transaccion.objectStore(ALMACEN);
      const claves = almacen.getAllKeys();
      let lecturas = [];
      claves.onsuccess = () => {
        const relevantes = claves.result.filter(llave => llave === CLAVE_INDICE_VERSIONES || (typeof llave === 'string'
          && (llave.startsWith(`${clave}:nota:`) || llave.startsWith(`${clave}:imagen:`))));
        lecturas = relevantes.map(llave => [llave, almacen.get(llave)]);
      };
      transaccion.oncomplete = async () => {
        try {
          const resultado = new Map(lecturas.map(([llave, solicitud]) => [llave, solicitud.result]));
          const prefijoNota = `${clave}:nota:`;
          const prefijoImagen = `${clave}:imagen:`;
          const clavesAsync = await AsyncStorage.getAllKeys();
          for (const llave of clavesAsync) {
            if (llave !== CLAVE_INDICE_VERSIONES && !llave.startsWith(prefijoNota) && !llave.startsWith(prefijoImagen)) continue;
            const valor = await AsyncStorage.getItem(llave);
            if (valor === null) continue;
            const esFallback = typeof valor === 'string' && valor.startsWith(PREFIJO_ASYNC_FALLBACK);
            if (esFallback || !resultado.has(llave)) {
              resultado.set(llave, esFallback ? valor.slice(PREFIJO_ASYNC_FALLBACK.length) : valor);
            }
          }
          resolve([...resultado]);
        } catch (error) {
          reject(error);
        }
      };
      transaccion.onerror = () => reject(transaccion.error || new Error(tr('No se pudo revisar IndexedDB.')));
      transaccion.onabort = () => reject(transaccion.error || new Error(tr('Lectura de IndexedDB cancelada.')));
    } catch (error) {
      reject(error);
    }
  });
};

const leerDeBase = async clave => {
  try {
    const valor = await ejecutar('readonly', almacen => almacen.get(clave));
    return { ok: true, valor: valor === undefined ? null : valor };
  } catch (error) {
    return { ok: false, error };
  }
};

const escribirEnBase = async (clave, valor) => {
  try {
    const resultado = await ejecutar('readwrite', almacen => almacen.put(valor, clave));
    if (resultado === undefined) return { ok: false, error: new Error(tr('IndexedDB no está disponible.')) };
    return true;
  } catch (error) {
    return { ok: false, error };
  }
};

const escribirLoteEnBase = async entradas => {
  try {
    const base = await abrirBase();
    if (!base) return false;
    await new Promise((resolve, reject) => {
      let transaccion;
      try {
        transaccion = base.transaction(ALMACEN, 'readwrite');
        const almacen = transaccion.objectStore(ALMACEN);
        entradas.forEach(([clave, valor]) => almacen.put(valor, clave));
        transaccion.oncomplete = resolve;
        transaccion.onerror = () => reject(transaccion.error || new Error(tr('Falló la transacción de notas.')));
        transaccion.onabort = () => reject(transaccion.error || new Error(tr('Se canceló la transacción de notas.')));
      } catch (error) {
        reject(error);
      }
    });
    return true;
  } catch {
    return false;
  }
};

export const leerClave = async clave => {
  let deAsync = null;
  let errorAsync = null;
  try {
    deAsync = await AsyncStorage.getItem(clave);
    if (typeof deAsync === 'string' && deAsync.startsWith(PREFIJO_ASYNC_FALLBACK)) {
      return deAsync.slice(PREFIJO_ASYNC_FALLBACK.length);
    }
  } catch (error) {
    errorAsync = error;
  }
  const lecturaBase = await leerDeBase(clave);
  if (lecturaBase.ok && lecturaBase.valor !== null) return lecturaBase.valor;
  if (deAsync !== null) return deAsync;
  if (errorAsync) {
    if (!lecturaBase.ok) throw new Error(tr('No se pudo leer «{0}» de IndexedDB ni de AsyncStorage: {1}', clave, errorAsync.message || errorAsync));
    throw new Error(tr('No se pudo leer «{0}» de AsyncStorage: {1}', clave, errorAsync.message || errorAsync));
  }
  if (!lecturaBase.ok) throw lecturaBase.error;
  return null;
};

export const escribirClave = async (clave, valor) => {
  const guardado = await escribirEnBase(clave, valor);
  // escribirEnBase devuelve `true` o `{ ok: false, error }`. Un objeto de error
  // es truthy, así que comprobar solo su existencia ocultaba fallos de cuota.
  if (guardado === true) {
    try {
      await AsyncStorage.removeItem(clave);
    } catch {
      // Si no podemos quitar un fallback antiguo, actualizamos su copia para
      // que leerClave no prefiera un valor obsoleto al de IndexedDB.
      try { await AsyncStorage.setItem(clave, `${PREFIJO_ASYNC_FALLBACK}${valor}`); } catch {}
    }
    return true;
  }
  try {
    await AsyncStorage.setItem(clave, `${PREFIJO_ASYNC_FALLBACK}${valor}`);
    return true;
  } catch {
    return false;
  }
};

const claveContenidoNota = (clave, notaId) => `${clave}:nota:${encodeURIComponent(notaId)}`;
const claveImagenNota = (clave, imagenId) => `${clave}:imagen:${encodeURIComponent(imagenId)}`;
export const leerContenidoNota = (clave, notaId) => leerClave(claveContenidoNota(clave, notaId));
export const leerImagenNota = (clave, imagenId) => leerClave(claveImagenNota(clave, imagenId));
export const guardarImagenNota = async (clave, imagenId, blob, notaId = '') => {
  const guardado = (await escribirEnBase(claveImagenNota(clave, imagenId), blob)) === true;
  if (guardado) mediosPendientes.set(imagenId, notaId);
  return guardado;
};
export const borrarImagenNota = (clave, imagenId) => borrarClave(claveImagenNota(clave, imagenId));

const referenciasImagen = html => [...String(html || '').matchAll(/study-on-media:([\w.-]+)/g)].map(coincidencia => coincidencia[1]);

export const recolectarImagenesHuerfanas = async clave => {
  try {
    const entradas = await leerEntradasRelevantes(clave);
    if (!entradas) return;
    const usadas = new Set([...mediosPendientes.keys(), ...mediosRetenidos]);
    for (const [llave, valor] of entradas) {
      if (llave === CLAVE_INDICE_VERSIONES && typeof valor === 'string') {
        try {
          JSON.parse(valor).forEach(version => (version.mediaIds || []).forEach(imagenId => usadas.add(imagenId)));
        } catch {}
      } else if (typeof valor === 'string') {
        referenciasImagen(valor).forEach(imagenId => usadas.add(imagenId));
      }
    }
    const prefijo = `${clave}:imagen:`;
    for (const [claveGuardada] of entradas) {
      if (typeof claveGuardada !== 'string' || !claveGuardada.startsWith(prefijo)) continue;
      const imagenId = decodeURIComponent(claveGuardada.slice(prefijo.length));
      if (!usadas.has(imagenId)) await borrarImagenNota(clave, imagenId);
    }
  } catch (error) {
    console.warn('No se pudieron limpiar imágenes sin referencia.', error?.name || 'Error');
  }
};

export const guardarContenidoNota = async (clave, notaId, contenido) => {
  const llave = claveContenidoNota(clave, notaId);
  return encolarOperacionNota(llave, async () => {
    const anterior = await leerContenidoNota(clave, notaId);
    const guardado = await escribirClave(llave, contenido);
    if (guardado) {
      const nuevas = new Set(referenciasImagen(contenido));
      let necesitaLimpieza = [...new Set(referenciasImagen(anterior))].some(imagenId => !nuevas.has(imagenId));
      for (const [imagenId, notaPendiente] of mediosPendientes) {
        if (notaPendiente !== notaId) continue;
        mediosPendientes.delete(imagenId);
        necesitaLimpieza = true;
      }
      if (necesitaLimpieza) await recolectarImagenesHuerfanas(clave);
    }
    return guardado;
  });
};

// Guarda un conjunto de cuerpos de nota en una única transacción IndexedDB.
// El fallback guarda copias marcadas y compensa escrituras parciales si falla.
export const guardarContenidosNotasEnLote = async (clave, contenidos) => {
  const entradas = Object.entries(contenidos || {}).map(([notaId, contenido]) => [
    claveContenidoNota(clave, notaId), String(contenido || '')
  ]);
  if (!entradas.length) return true;

  const ejecutarConCola = indice => encolarOperacionNota(entradas[indice][0], async () => {
    if (indice + 1 < entradas.length) return ejecutarConCola(indice + 1);
    const anteriores = await Promise.all(entradas.map(([llave]) => leerClave(llave)));
    if (await escribirLoteEnBase(entradas)) {
      for (let i = 0; i < entradas.length; i++) {
        try { await AsyncStorage.removeItem(entradas[i][0]); } catch {
          try { await AsyncStorage.setItem(entradas[i][0], `${PREFIJO_ASYNC_FALLBACK}${entradas[i][1]}`); } catch {}
        }
      }
    } else {
      let escritas = 0;
      try {
        for (const [llave, contenido] of entradas) {
          await AsyncStorage.setItem(llave, `${PREFIJO_ASYNC_FALLBACK}${contenido}`);
          escritas++;
        }
      } catch {
        for (let indiceRollback = escritas - 1; indiceRollback >= 0; indiceRollback--) {
          const llave = entradas[indiceRollback][0];
          try {
            if (anteriores[indiceRollback] === null) await AsyncStorage.removeItem(llave);
            else await AsyncStorage.setItem(llave, `${PREFIJO_ASYNC_FALLBACK}${anteriores[indiceRollback]}`);
          } catch {}
        }
        return false;
      }
    }

    const notas = new Set(entradas.map(([llave]) => decodeURIComponent(llave.slice(`${clave}:nota:`.length))));
    for (const [imagenId, notaId] of mediosPendientes) {
      if (notas.has(notaId)) mediosPendientes.delete(imagenId);
    }
    await recolectarImagenesHuerfanas(clave);
    return true;
  });

  try {
    return await ejecutarConCola(0);
  } catch {
    return false;
  }
};

export const borrarContenidoNota = async (clave, notaId) => {
  const llave = claveContenidoNota(clave, notaId);
  return encolarOperacionNota(llave, async () => {
    if (!await borrarClave(llave)) throw new Error(tr('No se pudo borrar el contenido de la nota del almacenamiento local.'));
    await recolectarImagenesHuerfanas(clave);
    return true;
  });
};

const blobDesdeDataUrl = dataUrl => {
  const [cabecera, datos] = String(dataUrl).split(',', 2);
  const tipo = cabecera.match(/^data:([^;]+)/i)?.[1] || 'image/jpeg';
  const binario = atob(datos || '');
  const bytes = new Uint8Array(binario.length);
  for (let indice = 0; indice < binario.length; indice++) bytes[indice] = binario.charCodeAt(indice);
  return new Blob([bytes], { type: tipo });
};

const dataUrlDesdeBlob = blob => new Promise((resolve, reject) => {
  const lector = new FileReader();
  lector.onload = () => resolve(String(lector.result || ''));
  lector.onerror = () => reject(lector.error || new Error(tr('No se pudo leer una imagen.')));
  lector.readAsDataURL(blob);
});

export const migrarNodosImagenBase64 = async (imagenes, clave, notaId, guardar = guardarImagenNota, generarId = () => `${notaId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`) => {
  for (const [indice, imagen] of imagenes.entries()) {
    const src = imagen.getAttribute('src') || '';
    if (!/^data:image\//i.test(src)) continue;
    const blob = blobDesdeDataUrl(src);
    const imagenId = generarId(indice);
    if (!await guardar(clave, imagenId, blob, notaId)) continue;
    imagen.setAttribute('src', `study-on-media:${imagenId}`);
    imagen.setAttribute('data-study-media', imagenId);
  }
  return imagenes;
};

// Migra imágenes antiguas o importadas a Blob en IndexedDB y deja una referencia pequeña en el HTML.
export const separarImagenesDeNota = async (html, clave, notaId) => {
  if (typeof document === 'undefined' || !String(html || '').includes('data:image/')) return html || '';
  const contenedor = document.createElement('div');
  contenedor.innerHTML = html || '';
  await migrarNodosImagenBase64([...contenedor.querySelectorAll('img')], clave, notaId, guardarImagenNota,
    indice => `${notaId}-${Date.now().toString(36)}-${indice}-${Math.random().toString(36).slice(2, 7)}`);
  return contenedor.innerHTML;
};

// Los respaldos portables materializan los Blob como Data URL; el guardado normal conserva solo referencias.
export const incluirImagenesEnHtml = async (html, clave, alFaltar) => {
  if (typeof document === 'undefined' || !String(html || '').includes('study-on-media:')) return html || '';
  const contenedor = document.createElement('div');
  contenedor.innerHTML = html || '';
  for (const imagen of contenedor.querySelectorAll('img')) {
    const imagenId = imagen.getAttribute('data-study-media') || imagen.getAttribute('src')?.match(/^study-on-media:([\w.-]+)/)?.[1];
    if (!imagenId) continue;
    const blob = await leerImagenNota(clave, imagenId);
    // Sin imagen se conserva la referencia: el resto del apunte se exporta igual.
    if (!(blob instanceof Blob)) { alFaltar?.(imagen); continue; }
    imagen.setAttribute('src', await dataUrlDesdeBlob(blob));
    imagen.removeAttribute('data-study-media');
  }
  return contenedor.innerHTML;
};

// Las copias de respaldo sí incluyen los cuerpos de las notas, aunque el estado
// frecuente de la app los mantenga fuera para evitar serializarlo al teclear.
const transformarNotasRespaldo = async (datos, transformar) => ({
  ...datos,
  proyectos: await Promise.all((datos.proyectos || []).map(async proyecto => ({
    ...proyecto,
    notas: await Promise.all((proyecto.notas || []).map(transformar)),
    notasEliminadas: await Promise.all((proyecto.notasEliminadas || []).map(transformar))
  }))),
  semestres: await Promise.all((datos.semestres || []).map(async semestre => ({
    ...semestre,
    asignaturas: await Promise.all((semestre.asignaturas || []).map(async asignatura => ({
      ...asignatura,
      notas: await Promise.all((asignatura.notas || []).map(transformar)),
      notasEliminadas: await Promise.all((asignatura.notasEliminadas || []).map(transformar)),
      carpetas: await Promise.all((asignatura.carpetas || []).map(async carpeta => ({
        ...carpeta,
        notas: await Promise.all((carpeta.notas || []).map(transformar))
      })))
    })))
  })))
});

const estimarTamanoRespaldoPortable = async (datos, clave) => {
  const estructura = JSON.stringify({
    formato: 'study-on-respaldo',
    version: 1,
    schemaVersion: SCHEMA_VERSION_RESPALDO,
    appVersion: VERSION_APLICACION_RESPALDO,
    exportadoEn: new Date().toISOString(),
    datos
  }, (propiedad, valor) => propiedad === 'contenido' && typeof valor === 'string' ? '' : valor, 2);
  let estimacion = new Blob([estructura]).size;
  const tamanoBlobPorId = new Map();
  const revisar = async valor => {
    if (Array.isArray(valor)) {
      for (const elemento of valor) await revisar(elemento);
      return;
    }
    if (!valor || typeof valor !== 'object') return;
    if (typeof valor.contenido === 'string') {
      estimacion += Math.max(0, new Blob([JSON.stringify(valor.contenido)]).size - 2);
      for (const imagenId of referenciasImagen(valor.contenido)) {
        let medio = tamanoBlobPorId.get(imagenId);
        if (medio === undefined) {
          const blob = await leerImagenNota(clave, imagenId);
          if (!(blob instanceof Blob)) continue;
          medio = { tamano: blob.size, tipo: blob.type || 'application/octet-stream' };
          tamanoBlobPorId.set(imagenId, medio);
        }
        const referencia = `study-on-media:${imagenId}`;
        const prefijoDataUrl = `data:${medio.tipo};base64,`;
        // Estima el reemplazo src y agrega margen por serialización del HTML.
        estimacion += Math.ceil(medio.tamano / 3) * 4 + prefijoDataUrl.length - referencia.length + 64;
      }
    }
    for (const [propiedad, anidado] of Object.entries(valor)) {
      if (propiedad !== 'contenido') await revisar(anidado);
    }
  };
  await revisar(datos);
  if (estimacion > MAX_BYTES_RESPALDO) {
    throw new Error(tr('El respaldo superaría el límite de 50 MB. Reduce o exporta aparte las imágenes grandes antes de generarlo.'));
  }
  return estimacion;
};

export const incluirContenidosNotas = async (datos, clave, pendientes = {}, incluirMedios = false, alFaltar) => {
  const conContenidos = await transformarNotasRespaldo(datos, async nota => {
    if (!nota || typeof nota !== 'object') return nota;
    const contenido = pendientes[nota.id] ?? await leerContenidoNota(clave, nota.id) ?? nota.contenido ?? '';
    return { ...nota, contenido };
  });
  if (!incluirMedios) return conContenidos;
  await estimarTamanoRespaldoPortable(conContenidos, clave);
  return transformarNotasRespaldo(conContenidos, async nota => {
    if (!nota || typeof nota.contenido !== 'string') return nota;
    return { ...nota, contenido: await incluirImagenesEnHtml(nota.contenido, clave, alFaltar) };
  });
};

export const borrarClave = async clave => {
  let baseOk = typeof indexedDB === 'undefined';
  try {
    await ejecutar('readwrite', almacen => almacen.delete(clave));
    baseOk = true;
  } catch {}
  let asyncOk = false;
  try {
    await AsyncStorage.removeItem(clave);
    asyncOk = true;
  } catch {}
  return baseOk && asyncOk;
};

// Envuelve los datos con una marca de tiempo para poder elegir la copia más
// reciente entre IndexedDB, AsyncStorage y el espejo de cierre.
export const envolverDatos = (datos, guardadoEn = Date.now()) => JSON.stringify({
  version: 2,
  guardadoEn,
  datos
});

export const desenvolverDatos = bruto => {
  const objeto = JSON.parse(bruto);
  if (objeto && typeof objeto === 'object' && objeto.datos && typeof objeto.datos === 'object') {
    return {
      datos: objeto.datos,
      guardadoEn: Number(objeto.guardadoEn) || 0,
      version: Number(objeto.version) || 2
    };
  }
  // Formato antiguo: el JSON era directamente el estado de la aplicación.
  return { datos: objeto, guardadoEn: 0, version: 1 };
};

const leerEspejo = clave => {
  if (typeof localStorage === 'undefined') return null;
  try {
    const espejo = JSON.parse(localStorage.getItem(CLAVE_ESPEJO) || 'null');
    if (!espejo || espejo.clave !== clave || !espejo.bruto) return null;
    return espejo.bruto;
  } catch {
    return null;
  }
};

export const limpiarEspejo = () => {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(CLAVE_ESPEJO);
  } catch {}
};

// Devuelve la copia más reciente y válida. Si todas están corruptas, deja
// constancia del contenido bruto para que el usuario pueda recuperarlo.
export const cargarDatos = async clave => {
  const candidatos = [];
  const erroresLectura = [];
  let copiaDañadaNoArchivada = false;
  const lecturaBase = await leerDeBase(clave);
  if (lecturaBase.ok && lecturaBase.valor) candidatos.push({ bruto: lecturaBase.valor, origen: 'IndexedDB' });
  else if (!lecturaBase.ok) erroresLectura.push(`IndexedDB: ${lecturaBase.error.message || lecturaBase.error}`);
  try {
    const deAsync = await AsyncStorage.getItem(clave);
    if (deAsync) candidatos.push({ bruto: deAsync.startsWith(PREFIJO_ASYNC_FALLBACK) ? deAsync.slice(PREFIJO_ASYNC_FALLBACK.length) : deAsync, origen: 'AsyncStorage' });
  } catch (error) {
    erroresLectura.push(`AsyncStorage: ${error.message || error}`);
  }
  const espejo = leerEspejo(clave);
  if (espejo) candidatos.push({ bruto: espejo, origen: 'espejo' });

  let mejor = null;
  const corruptos = [];
  for (const candidato of candidatos) {
    try {
      const desarrollado = desenvolverDatos(candidato.bruto);
      if (!desarrollado.datos || typeof desarrollado.datos !== 'object') throw new Error(tr('Datos vacíos'));
      if (!mejor || desarrollado.guardadoEn > mejor.guardadoEn) {
        mejor = { ...candidato, ...desarrollado };
      }
    } catch {
      corruptos.push(candidato);
    }
  }

  if (!mejor && corruptos.length) {
    // Conserva el contenido ilegible por si el usuario quiere inspeccionarlo.
    try {
      const archivado = await escribirClave(`study-on-corrupto:${Date.now()}`, corruptos[0].bruto);
      if (!archivado) {
        erroresLectura.push(tr('No se pudo apartar la copia dañada para recuperación.'));
        copiaDañadaNoArchivada = true;
      }
    } catch {
      erroresLectura.push(tr('No se pudo apartar la copia dañada para recuperación.'));
      copiaDañadaNoArchivada = true;
    }
  }

  return {
    datos: mejor?.datos || null,
    guardadoEn: mejor?.guardadoEn || 0,
    origen: mejor?.origen || null,
    corruptos: corruptos.length,
    candidatos: candidatos.length,
    copiaDañadaNoArchivada,
    error: !mejor && erroresLectura.length ? erroresLectura.join(' · ') : null,
    avisosLectura: mejor && erroresLectura.length ? erroresLectura : []
  };
};

export const guardarDatos = async (clave, datos, { inmediato = false } = {}) => {
  const bruto = envolverDatos(datos);
  if (inmediato && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(CLAVE_ESPEJO, JSON.stringify({ clave, bruto, guardadoEn: Date.now() }));
    } catch {}
  }
  const guardado = await escribirEnBase(clave, bruto);
  if (guardado === true) {
    // Retira la copia de reserva de guardados anteriores. Si no se puede,
    // la actualiza para que no quede una versión obsoleta.
    try {
      await AsyncStorage.removeItem(clave);
    } catch {
      try { await AsyncStorage.setItem(clave, bruto); } catch {}
    }
    return { ok: true, almacenamiento: 'IndexedDB' };
  }
  try {
    await AsyncStorage.setItem(clave, bruto);
    return { ok: true, almacenamiento: 'AsyncStorage', aviso: 'fallback' };
  } catch (error) {
    return { ok: false, errorCode: codigoErrorEscritura(error?.name === 'Error' ? guardado.error : error) };
  }
};

// Instala los metadatos y los cuerpos de las notas en una sola operación. La
// ruta IndexedDB es una transacción; el fallback compensa valores previos si
// AsyncStorage falla a mitad del lote.
export const guardarDatosConContenidos = async (clave, datos, contenidos = {}) => {
  const bruto = envolverDatos(datos);
  const entradas = [[clave, bruto], ...Object.entries(contenidos || {}).map(([notaId, contenido]) => [claveContenidoNota(clave, notaId), String(contenido || '')])];
  const idsNotas = new Set(Object.keys(contenidos || {}));
  let guardado = await escribirLoteEnBase(entradas);
  let almacenamiento = 'IndexedDB';
  if (!guardado) {
    almacenamiento = 'AsyncStorage';
    const anteriores = await Promise.all(entradas.map(([llave]) => AsyncStorage.getItem(llave)));
    let escritas = 0;
    try {
      for (let indice = 0; indice < entradas.length; indice += 1) {
        const [llave, valor] = entradas[indice];
        await AsyncStorage.setItem(llave, `${PREFIJO_ASYNC_FALLBACK}${valor}`);
        escritas += 1;
      }
      guardado = true;
    } catch (error) {
      for (let indice = escritas - 1; indice >= 0; indice -= 1) {
        try {
          const [llave] = entradas[indice];
          if (anteriores[indice] === null) await AsyncStorage.removeItem(llave);
          else await AsyncStorage.setItem(llave, anteriores[indice]);
        } catch {}
      }
      for (const [imagenId, notaId] of mediosPendientes) if (idsNotas.has(notaId)) mediosPendientes.delete(imagenId);
      await recolectarImagenesHuerfanas(clave);
      return { ok: false, errorCode: codigoErrorEscritura(error) };
    }
  }
  if (!guardado) return { ok: false, errorCode: 'escritura' };
  if (almacenamiento === 'IndexedDB') {
    for (const [llave] of entradas) try { await AsyncStorage.removeItem(llave); } catch {}
  }
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(CLAVE_ESPEJO, JSON.stringify({ clave, bruto, guardadoEn: Date.now() })); } catch {}
  }
  for (const [imagenId, notaId] of mediosPendientes) if (idsNotas.has(notaId)) mediosPendientes.delete(imagenId);
  await recolectarImagenesHuerfanas(clave);
  return { ok: true, almacenamiento, aviso: almacenamiento === 'AsyncStorage' ? 'fallback' : undefined };
};

export const exportarRespaldo = datos => {
  const bruto = JSON.stringify({
    formato: 'study-on-respaldo',
    version: 1,
    schemaVersion: SCHEMA_VERSION_RESPALDO,
    appVersion: VERSION_APLICACION_RESPALDO,
    exportadoEn: new Date().toISOString(),
    datos
  }, null, 2);
  validarTamanoRespaldo(bruto);
  return bruto;
};

export const importarRespaldo = bruto => {
  validarTamanoRespaldo(bruto);
  const paquete = JSON.parse(bruto);
  if (paquete?.formato !== undefined && paquete.formato !== 'study-on-respaldo') {
    throw new Error(tr('El formato de respaldo no es compatible.'));
  }
  if (paquete?.formato === 'study-on-respaldo') {
    if (paquete.schemaVersion !== undefined
      && (!Number.isInteger(paquete.schemaVersion) || paquete.schemaVersion < 1)) {
      throw new Error(tr('El respaldo declara un número de esquema inválido.'));
    }
    if (paquete.schemaVersion > SCHEMA_VERSION_RESPALDO) {
      throw new Error(tr('Este respaldo fue creado con una versión de Study On más nueva. Actualiza la aplicación para importarlo.'));
    }
    if (paquete.appVersion !== undefined && (typeof paquete.appVersion !== 'string' || paquete.appVersion.length > 40)) {
      throw new Error(tr('El respaldo declara una versión de aplicación inválida.'));
    }
  }
  const datos = paquete?.formato === 'study-on-respaldo' ? paquete.datos : paquete?.datos || paquete;
  return validarDatosRespaldo(datos);
};

// Hidrata y persiste los cuerpos de una copia antes de instalar su estado principal.
export const restaurarContenidosRespaldo = async (paquete, { clave, sanitizar, separarImagenes, guardarContenidos, generarId, diferirGuardado = false }) => {
  validarDatosRespaldo(paquete);
  const contenidos = {};
  const pendientesRestauracion = [];
  const restaurarNotas = async notas => Promise.all((notas || []).map(async nota => {
    if (!nota || typeof nota.contenido !== 'string') return nota;
    const idNota = nota.id || generarId();
    // Conserva literalmente el HTML del respaldo. La vista/editor lo sanea al
    // renderizar; la externalización de imágenes puede normalizar el DOM y se
    // deja para una edición explícita, no para una restauración silenciosa.
    const cuerpo = nota.contenido;
    contenidos[idNota] = cuerpo;
    pendientesRestauracion.push([idNota, cuerpo]);
    return { ...nota, id: idNota };
  }));
  const proyectos = await Promise.all((paquete.proyectos || []).map(async proyecto => ({
    ...proyecto,
    notas: await restaurarNotas(proyecto.notas),
    notasEliminadas: await restaurarNotas(proyecto.notasEliminadas)
  })));
  const semestres = await Promise.all((paquete.semestres || []).map(async semestre => ({
    ...semestre,
    asignaturas: await Promise.all((semestre.asignaturas || []).map(async asignatura => {
      const idAsignatura = asignatura.id || generarId();
      let notas = await restaurarNotas(asignatura.notas);
      if (!notas.length && typeof asignatura.apuntes === 'string') {
        const idNota = `nota-anterior-${idAsignatura}`;
        const cuerpo = asignatura.apuntes;
        contenidos[idNota] = cuerpo;
        pendientesRestauracion.push([idNota, cuerpo]);
      }
      const carpetas = await Promise.all((asignatura.carpetas || []).map(async carpeta => ({
        ...carpeta,
        notas: await restaurarNotas(carpeta.notas)
      })));
      const notasEliminadas = await restaurarNotas(asignatura.notasEliminadas);
      return { ...asignatura, id: idAsignatura, notas, notasEliminadas, carpetas };
    }))
  })));
  if (pendientesRestauracion.length && !diferirGuardado) {
    if (typeof guardarContenidos !== 'function') throw new Error(tr('No se configuró el guardado por lote para restaurar los apuntes.'));
    const guardados = await guardarContenidos(clave, Object.fromEntries(pendientesRestauracion));
    if (!guardados) throw new Error(tr('No se pudieron guardar todos los apuntes del respaldo. No se aplicó el resto de los datos.'));
  }
  return { datos: { ...paquete, proyectos, semestres }, contenidos };
};

export const listarVersiones = async () => {
  const bruto = await leerClave(CLAVE_INDICE_VERSIONES);
  if (!bruto) return [];
  try {
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

export const guardarVersion = async (datos, etiqueta = tr('Automática'), clave = 'study-on-local-v2') => {
  const lista = await listarVersiones();
  const id = `v-${Date.now()}`;
  let bruto;
  try {
    bruto = JSON.stringify(datos);
  } catch {
    return null;
  }
  const entrada = { id, fecha: Date.now(), etiqueta, bytes: bruto.length, mediaIds: [...new Set(referenciasImagen(bruto))] };
  const guardado = await escribirClave(`${PREFIJO_VERSION}${id}`, bruto);
  if (!guardado) return null;
  const nueva = [entrada, ...lista].slice(0, MAX_VERSIONES);
  if (!await escribirClave(CLAVE_INDICE_VERSIONES, JSON.stringify(nueva))) return null;
  for (const vieja of lista.slice(MAX_VERSIONES - 1)) {
    await borrarClave(`${PREFIJO_VERSION}${vieja.id}`);
  }
  if (lista.length >= MAX_VERSIONES) await recolectarImagenesHuerfanas(clave);
  return entrada;
};

export const leerVersion = async id => {
  const bruto = await leerClave(`${PREFIJO_VERSION}${id}`);
  if (!bruto) return null;
  try {
    return JSON.parse(bruto);
  } catch {
    return null;
  }
};

export const leerUltimaVersionValida = async () => {
  const lista = await listarVersiones();
  for (const entrada of lista) {
    const datos = await leerVersion(entrada.id);
    if (datos && typeof datos === 'object') return { datos, entrada };
  }
  return null;
};
