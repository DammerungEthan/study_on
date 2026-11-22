import AsyncStorage from '@react-native-async-storage/async-storage';

// Almacenamiento principal sobre IndexedDB (sin límite práctico de 5 MB),
// con AsyncStorage como respaldo para datos antiguos o entornos sin IndexedDB.
const NOMBRE_BASE = 'study-on';
const VERSION_BASE = 1;
const ALMACEN = 'claves';
const CLAVE_ESPEJO = 'study-on-espejo-temporal';
const CLAVE_INDICE_VERSIONES = 'study-on-versiones-indice';
const PREFIJO_VERSION = 'study-on-version:';
const MAX_VERSIONES = 8;

let promesaBase = null;

const abrirBase = () => {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (!promesaBase) {
    promesaBase = new Promise(resolve => {
      try {
        const solicitud = indexedDB.open(NOMBRE_BASE, VERSION_BASE);
        solicitud.onupgradeneeded = () => {
          const base = solicitud.result;
          if (!base.objectStoreNames.contains(ALMACEN)) base.createObjectStore(ALMACEN);
        };
        solicitud.onsuccess = () => resolve(solicitud.result);
        solicitud.onerror = () => resolve(null);
        solicitud.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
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
      transaccion.onerror = () => reject(transaccion.error || new Error('Error de IndexedDB'));
      transaccion.onabort = () => reject(transaccion.error || new Error('Transacción cancelada'));
    } catch (error) {
      reject(error);
    }
  });
};

const leerDeBase = async clave => {
  try {
    const valor = await ejecutar('readonly', almacen => almacen.get(clave));
    return valor === undefined ? null : valor;
  } catch {
    return null;
  }
};

const escribirEnBase = async (clave, valor) => {
  try {
    const resultado = await ejecutar('readwrite', almacen => almacen.put(valor, clave));
    if (resultado === undefined) return { ok: false, error: new Error('IndexedDB no está disponible.') };
    return true;
  } catch (error) {
    return { ok: false, error };
  }
};

export const leerClave = async clave => {
  const deBase = await leerDeBase(clave);
  if (deBase !== null) return deBase;
  try {
    return await AsyncStorage.getItem(clave);
  } catch {
    return null;
  }
};

export const escribirClave = async (clave, valor) => {
  const guardado = await escribirEnBase(clave, valor);
  // escribirEnBase devuelve `true` o `{ ok: false, error }`. Un objeto de error
  // es truthy, así que comprobar solo su existencia ocultaba fallos de cuota.
  if (guardado === true) return true;
  try {
    await AsyncStorage.setItem(clave, valor);
    return true;
  } catch {
    return false;
  }
};

const claveContenidoNota = (clave, notaId) => `${clave}:nota:${encodeURIComponent(notaId)}`;
export const leerContenidoNota = (clave, notaId) => leerClave(claveContenidoNota(clave, notaId));
export const guardarContenidoNota = (clave, notaId, contenido) => escribirClave(claveContenidoNota(clave, notaId), contenido);
export const borrarContenidoNota = (clave, notaId) => borrarClave(claveContenidoNota(clave, notaId));

// Las copias de respaldo sí incluyen los cuerpos de las notas, aunque el estado
// frecuente de la app los mantenga fuera para evitar serializarlo al teclear.
export const incluirContenidosNotas = async (datos, clave, pendientes = {}) => ({
  ...datos,
  semestres: await Promise.all((datos.semestres || []).map(async semestre => ({
    ...semestre,
    asignaturas: await Promise.all((semestre.asignaturas || []).map(async asignatura => ({
      ...asignatura,
      notas: await Promise.all((asignatura.notas || []).map(async nota => ({
        ...nota,
        contenido: pendientes[nota.id] ?? await leerContenidoNota(clave, nota.id) ?? nota.contenido ?? ''
      })))
    })))
  })))
});

export const borrarClave = async clave => {
  try {
    await ejecutar('readwrite', almacen => almacen.delete(clave));
  } catch {}
  try {
    await AsyncStorage.removeItem(clave);
  } catch {}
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
  const deBase = await leerDeBase(clave);
  if (deBase) candidatos.push({ bruto: deBase, origen: 'IndexedDB' });
  try {
    const deAsync = await AsyncStorage.getItem(clave);
    if (deAsync) candidatos.push({ bruto: deAsync, origen: 'AsyncStorage' });
  } catch {}
  const espejo = leerEspejo(clave);
  if (espejo) candidatos.push({ bruto: espejo, origen: 'espejo' });

  let mejor = null;
  const corruptos = [];
  for (const candidato of candidatos) {
    try {
      const desarrollado = desenvolverDatos(candidato.bruto);
      if (!desarrollado.datos || typeof desarrollado.datos !== 'object') throw new Error('Datos vacíos');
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
      await escribirClave(`study-on-corrupto:${Date.now()}`, corruptos[0].bruto);
    } catch {}
  }

  return {
    datos: mejor?.datos || null,
    guardadoEn: mejor?.guardadoEn || 0,
    origen: mejor?.origen || null,
    corruptos: corruptos.length,
    candidatos: candidatos.length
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
  if (guardado.ok) return { ok: true, almacenamiento: 'IndexedDB' };
  try {
    await AsyncStorage.setItem(clave, bruto);
    return { ok: true, almacenamiento: 'AsyncStorage', aviso: guardado.error?.message || '' };
  } catch (error) {
    return { ok: false, error: error.message || 'Fallaron IndexedDB y AsyncStorage.' };
  }
};

export const exportarRespaldo = datos => JSON.stringify({ formato: 'study-on-respaldo', version: 1, exportadoEn: new Date().toISOString(), datos }, null, 2);

export const importarRespaldo = bruto => {
  const paquete = JSON.parse(bruto);
  const datos = paquete?.formato === 'study-on-respaldo' ? paquete.datos : paquete?.datos || paquete;
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('El archivo no contiene un respaldo válido de Study On.');
  return datos;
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

export const guardarVersion = async (datos, etiqueta = 'Automática') => {
  const lista = await listarVersiones();
  const id = `v-${Date.now()}`;
  let bruto;
  try {
    bruto = JSON.stringify(datos);
  } catch {
    return null;
  }
  const entrada = { id, fecha: Date.now(), etiqueta, bytes: bruto.length };
  const guardado = await escribirClave(`${PREFIJO_VERSION}${id}`, bruto);
  if (!guardado) return null;
  const nueva = [entrada, ...lista].slice(0, MAX_VERSIONES);
  if (!await escribirClave(CLAVE_INDICE_VERSIONES, JSON.stringify(nueva))) return null;
  for (const vieja of lista.slice(MAX_VERSIONES - 1)) {
    await borrarClave(`${PREFIJO_VERSION}${vieja.id}`);
  }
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
