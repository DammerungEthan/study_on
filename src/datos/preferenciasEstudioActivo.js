const CLAVE_ESTADO_MAZOS = 'study-on:estudio-activo:grupos:v1';
const CLAVE_SESIONES_REPASO = 'study-on:estudio-activo:sesiones:v1';
const CLAVE_METAS_DIARIAS = 'study-on:estudio-activo:metas-diarias:v1';

export const normalizarGruposMazosAbiertos = valor => {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  return Object.fromEntries(Object.entries(valor)
    .filter(([clave, abierto]) => typeof clave === 'string' && clave.length > 0 && clave.length <= 180 && typeof abierto === 'boolean')
    .slice(0, 200));
};

export const leerGruposMazosAbiertos = almacenamiento => {
  try {
    const contenido = almacenamiento?.getItem?.(CLAVE_ESTADO_MAZOS);
    return normalizarGruposMazosAbiertos(typeof contenido === 'string' ? JSON.parse(contenido) : null);
  } catch { return {}; }
};

export const guardarGruposMazosAbiertos = (valor, almacenamiento) => {
  try {
    almacenamiento?.setItem?.(CLAVE_ESTADO_MAZOS, JSON.stringify(normalizarGruposMazosAbiertos(valor)));
    return true;
  } catch { return false; }
};

export const META_REPASOS_DIARIA_POR_MAZO = 20;
export const MIN_META_REPASOS_DIARIA = 1;
export const MAX_META_REPASOS_DIARIA = 500;

const normalizarMetasDiarias = valor => {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  return Object.fromEntries(Object.entries(valor)
    .filter(([mazoId, meta]) => typeof mazoId === 'string' && mazoId.length > 0 && mazoId.length <= 180 && Number.isInteger(meta) && meta >= MIN_META_REPASOS_DIARIA && meta <= MAX_META_REPASOS_DIARIA)
    .slice(-500));
};

export const leerMetaDiariaMazo = (mazoId, almacenamiento) => {
  if (typeof mazoId !== 'string' || !mazoId) return META_REPASOS_DIARIA_POR_MAZO;
  try {
    const contenido = almacenamiento?.getItem?.(CLAVE_METAS_DIARIAS);
    const metas = normalizarMetasDiarias(contenido ? JSON.parse(contenido) : null);
    return metas[mazoId] ?? META_REPASOS_DIARIA_POR_MAZO;
  } catch { return META_REPASOS_DIARIA_POR_MAZO; }
};

export const guardarMetaDiariaMazo = (mazoId, meta, almacenamiento) => {
  if (typeof mazoId !== 'string' || !mazoId || mazoId.length > 180 || !Number.isInteger(meta) || meta < MIN_META_REPASOS_DIARIA || meta > MAX_META_REPASOS_DIARIA || typeof almacenamiento?.setItem !== 'function') return false;
  try {
    const contenido = almacenamiento.getItem?.(CLAVE_METAS_DIARIAS);
    const metas = normalizarMetasDiarias(contenido ? JSON.parse(contenido) : null);
    metas[mazoId] = meta;
    almacenamiento.setItem(CLAVE_METAS_DIARIAS, JSON.stringify(normalizarMetasDiarias(metas)));
    return true;
  } catch { return false; }
};

const normalizarSesionRepaso = sesion => {
  if (!sesion || typeof sesion !== 'object' || Array.isArray(sesion)) return null;
  const cola = [...new Set((Array.isArray(sesion.cola) ? sesion.cola : []).filter(id => typeof id === 'string' && id.length > 0 && id.length <= 160))].slice(0, 5000);
  if (!cola.length) return null;
  const total = Math.max(cola.length, Math.min(5000, Math.round(Number(sesion.total) || cola.length)));
  const completadas = Math.max(0, Math.min(total - cola.length, Math.round(Number(sesion.completadas) || 0)));
  const intentosPorId = sesion.intentosPorId && typeof sesion.intentosPorId === 'object' && !Array.isArray(sesion.intentosPorId)
    ? Object.fromEntries(cola.filter(id => Number.isSafeInteger(sesion.intentosPorId[id]) && sesion.intentosPorId[id] >= 0).map(id => [id, sesion.intentosPorId[id]]))
    : {};
  const modo = ['repaso', 'diario', 'todo'].includes(sesion.modo) ? sesion.modo : 'diario';
  return { cola, total, completadas, intentosPorId, modo };
};

export const restaurarSesionRepaso = (sesion, preguntas) => {
  const normalizada = normalizarSesionRepaso(sesion);
  if (!normalizada) return null;
  const preguntasPorId = new Map((Array.isArray(preguntas) ? preguntas : []).filter(item => item && typeof item.id === 'string').map(item => [item.id, item]));
  const cola = normalizada.cola.filter(id => {
    const pregunta = preguntasPorId.get(id);
    return pregunta && (normalizada.intentosPorId[id] === undefined || normalizada.intentosPorId[id] === (Number(pregunta.intentos) || 0));
  });
  if (!cola.length) return null;
  const omitidas = normalizada.cola.length - cola.length;
  return { ...normalizada, cola, intentosPorId: Object.fromEntries(cola.filter(id => normalizada.intentosPorId[id] !== undefined).map(id => [id, normalizada.intentosPorId[id]])), completadas: Math.min(normalizada.total - cola.length, normalizada.completadas + omitidas) };
};

// Una tarjeta fallada vuelve al final de la cola hasta que se recuerde.
// Devuelve null cuando ya no queda nada por repasar.
export const avanzarSesionRepaso = (sesion, id, resultado, intentosPrevios = 0) => {
  const restantes = sesion.cola.filter(actual => actual !== id);
  if (resultado === 'otra_vez') {
    return { ...sesion, cola: [...restantes, id], intentosPorId: { ...sesion.intentosPorId, [id]: (Number(intentosPrevios) || 0) + 1 } };
  }
  return restantes.length ? { ...sesion, cola: restantes, completadas: sesion.completadas + 1 } : null;
};

export const leerSesionRepaso = (mazoId, almacenamiento) => {
  if (typeof mazoId !== 'string' || !mazoId) return null;
  try {
    const contenido = almacenamiento?.getItem?.(CLAVE_SESIONES_REPASO);
    const sesiones = contenido ? JSON.parse(contenido) : {};
    return normalizarSesionRepaso(sesiones?.[mazoId]);
  } catch { return null; }
};

export const guardarSesionRepaso = (mazoId, sesion, almacenamiento) => {
  if (typeof mazoId !== 'string' || !mazoId) return false;
  try {
    const contenido = almacenamiento?.getItem?.(CLAVE_SESIONES_REPASO);
    const actuales = contenido ? JSON.parse(contenido) : {};
    const sesiones = actuales && typeof actuales === 'object' && !Array.isArray(actuales) ? actuales : {};
    const normalizada = normalizarSesionRepaso(sesion);
    if (normalizada) sesiones[mazoId] = normalizada;
    else delete sesiones[mazoId];
    const entradas = Object.entries(sesiones).slice(-100);
    almacenamiento?.setItem?.(CLAVE_SESIONES_REPASO, JSON.stringify(Object.fromEntries(entradas)));
    return true;
  } catch { return false; }
};

// Índice por mazo y fecha: sin él, cada mazo recorre todo el historial.
const indices = new WeakMap();
const eventosDelDia = (historial, mazoId, fecha) => {
  if (!Array.isArray(historial) || typeof mazoId !== 'string' || !mazoId || !/^\d{4}-\d{2}-\d{2}$/.test(fecha || '')) return [];
  let indice = indices.get(historial);
  if (!indice || indice.largo !== historial.length) {
    indice = { largo: historial.length, porDia: new Map() };
    for (const evento of historial) {
      if (!evento) continue;
      const clave = `${evento.fecha}|${evento.asignaturaId}`;
      const lista = indice.porDia.get(clave);
      if (lista) lista.push(evento); else indice.porDia.set(clave, [evento]);
    }
    indices.set(historial, indice);
  }
  return indice.porDia.get(`${fecha}|${mazoId}`) || [];
};

export const resumirCuotaRepasosDiaria = (historial, mazoId, fecha, meta = META_REPASOS_DIARIA_POR_MAZO) => {
  const limite = Math.max(1, Math.min(500, Math.round(Number(meta) || META_REPASOS_DIARIA_POR_MAZO)));
  const realizados = eventosDelDia(historial, mazoId, fecha).length;
  return { realizados, limite, restantes: Math.max(0, limite - realizados), alcanzada: realizados >= limite };
};

export const resumirCuotaNuevasDiaria = (historial, mazoId, fecha, meta = META_REPASOS_DIARIA_POR_MAZO) => {
  const limite = Math.max(1, Math.min(500, Math.round(Number(meta) || META_REPASOS_DIARIA_POR_MAZO)));
  const realizados = new Set(eventosDelDia(historial, mazoId, fecha).filter(evento => evento.nueva === true).map(evento => evento.preguntaId)).size;
  return { realizados, limite, restantes: Math.max(0, limite - realizados), alcanzada: realizados >= limite };
};
