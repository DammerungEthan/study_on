import { tr } from '../i18n';
import { fechaValida } from './constantes';

export const COLORES_EVENTO = ['#765CC0', '#287CA3', '#218267', '#B95C31', '#B7446E', '#718B2F', '#9655A2', '#566F8D'];
export const FRECUENCIAS_EVENTO = ['nunca', 'diaria', 'semanal', 'mensual'];
export const MAX_EVENTOS_REPETIDOS = 52;
export const MAX_EVENTOS_CALENDARIO = 50000;
export const COLOR_EVENTO_PREDETERMINADO = COLORES_EVENTO[0];

const parsearFechaCivil = fecha => {
  if (!fechaValida(fecha)) return null;
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return { anio, mes, dia };
};

export const desplazarFechaEvento = (fecha, dias) => {
  const civil = parsearFechaCivil(fecha);
  if (!civil || !Number.isInteger(dias)) return '';
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(civil.anio, civil.mes - 1, civil.dia + dias);
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
};

export const diferenciaDiasEvento = (desde, hasta) => {
  const a = parsearFechaCivil(desde);
  const b = parsearFechaCivil(hasta);
  if (!a || !b) return null;
  return Math.round((Date.UTC(b.anio, b.mes - 1, b.dia) - Date.UTC(a.anio, a.mes - 1, a.dia)) / 86400000);
};

export const fechaDeRepeticionEvento = (fechaBase, frecuencia, indice) => {
  const base = parsearFechaCivil(fechaBase);
  if (!base || !Number.isInteger(indice) || indice < 0 || indice >= MAX_EVENTOS_REPETIDOS) return '';
  if (frecuencia === 'diaria') return desplazarFechaEvento(fechaBase, indice);
  if (frecuencia === 'semanal') return desplazarFechaEvento(fechaBase, indice * 7);
  if (frecuencia === 'mensual') {
    const mesTotal = base.mes - 1 + indice;
    const anio = base.anio + Math.floor(mesTotal / 12);
    const mes = (mesTotal % 12) + 1;
    const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
    return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(Math.min(base.dia, ultimoDia)).padStart(2, '0')}`;
  }
  return indice === 0 ? fechaBase : '';
};

export const crearSerieEventosCalendario = (evento, generarId) => {
  const frecuencia = FRECUENCIAS_EVENTO.includes(evento.frecuenciaRepeticion) ? evento.frecuenciaRepeticion : 'nunca';
  const cantidad = frecuencia === 'nunca' ? 1 : Number(evento.cantidadRepeticiones);
  if (!Number.isInteger(cantidad) || cantidad < (frecuencia === 'nunca' ? 1 : 2) || cantidad > MAX_EVENTOS_REPETIDOS) {
    throw new Error(tr('El número de eventos debe estar entre {0} y {1}.', frecuencia === 'nunca' ? 1 : 2, MAX_EVENTOS_REPETIDOS));
  }
  const serieId = evento.serieId || evento.id || generarId();
  const idBase = evento.id || serieId;
  const { alcanceSerie, ...valores } = evento;
  const serie = Array.from({ length: cantidad }, (_, indice) => ({
    ...valores,
    id: indice === 0 ? idBase : generarId(),
    fecha: fechaDeRepeticionEvento(evento.fecha, frecuencia, indice),
    color: COLORES_EVENTO.includes(evento.color) ? evento.color : COLOR_EVENTO_PREDETERMINADO,
    ...(frecuencia === 'nunca' ? { frecuenciaRepeticion: 'nunca', cantidadRepeticiones: 1 } : {
      serieId,
      serieIndice: indice,
      frecuenciaRepeticion: frecuencia,
      cantidadRepeticiones: cantidad
    })
  }));
  if (serie.some(item => !fechaValida(item.fecha))) throw new Error(tr('La repetición supera las fechas que admite el calendario. Reduce el número de eventos o cambia la fecha inicial.'));
  return serie;
};

export const validarEventoCalendario = ({ evento, asignaturas = [], eventos = [], idEditando = null }) => {
  const titulo = String(evento?.titulo || '').trim();
  if (!titulo) return tr('Escribe el nombre del evento.');
  if (titulo.length > 120) return tr('El nombre del evento no puede superar 120 caracteres.');
  if (!fechaValida(evento?.fecha)) return tr('Selecciona una fecha válida para el evento.');
  const horaValida = valor => typeof valor === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(valor);
  if (!horaValida(evento?.horaInicio) || !horaValida(evento?.horaFin)) return tr('Escribe las horas en formato HH:MM.');
  const [hi, mi] = evento.horaInicio.split(':').map(Number);
  const [hf, mf] = evento.horaFin.split(':').map(Number);
  if (hf * 60 + mf <= hi * 60 + mi) return tr('La hora final debe ser posterior a la inicial.');
  if (evento.asignaturaId && !asignaturas.some(asignatura => asignatura.id === evento.asignaturaId)) return tr('La asignatura elegida ya no existe. Selecciona otra o deja el evento sin asignatura.');
  if (evento.color && !COLORES_EVENTO.includes(evento.color)) return tr('El color seleccionado no está disponible. Elige uno de la paleta.');
  const frecuencia = evento.frecuenciaRepeticion || 'nunca';
  if (!FRECUENCIAS_EVENTO.includes(frecuencia)) return tr('Selecciona una frecuencia de repetición válida.');
  const cantidad = frecuencia === 'nunca' ? 1 : Number(evento.cantidadRepeticiones);
  if (!Number.isInteger(cantidad) || cantidad < (frecuencia === 'nunca' ? 1 : 2) || cantidad > MAX_EVENTOS_REPETIDOS) return tr('La repetición permite entre {0} y {1} eventos.', frecuencia === 'nunca' ? 1 : 2, MAX_EVENTOS_REPETIDOS);
  const reemplazados = idEditando ? (evento.serieId && evento.alcanceSerie !== 'solo' ? eventos.filter(item => item.serieId === evento.serieId).length : 1) : 0;
  const agregados = idEditando && evento.serieId && evento.alcanceSerie === 'solo' ? 1 : cantidad;
  if (eventos.length - reemplazados + agregados > MAX_EVENTOS_CALENDARIO) return tr('El calendario alcanzó su límite de eventos. Elimina eventos antiguos antes de crear esta serie.');
  return '';
};

const normalizarComoEventoUnico = evento => {
  const { serieId, serieIndice, frecuenciaRepeticion, cantidadRepeticiones, alcanceSerie, ...valores } = evento;
  return { ...valores, frecuenciaRepeticion: 'nunca', cantidadRepeticiones: 1 };
};

export const actualizarSerieEventosCalendario = (eventos, eventoEditado, generarId) => {
  const alcance = eventoEditado.alcanceSerie || 'serie';
  const { alcanceSerie, ...cambios } = eventoEditado;
  const indice = eventos.findIndex(evento => evento.id === cambios.id);
  if (indice < 0) return eventos;
  const actual = eventos[indice];
  if (!actual.serieId) {
    const frecuenciaUnica = cambios.frecuenciaRepeticion || 'nunca';
    if (frecuenciaUnica !== 'nunca') {
      const reemplazo = crearSerieEventosCalendario({ ...actual, ...cambios, id: actual.id }, generarId);
      return [...eventos.filter(evento => evento.id !== actual.id), ...reemplazo];
    }
    return eventos.map(evento => evento.id === actual.id ? { ...normalizarComoEventoUnico({ ...evento, ...cambios }), color: COLORES_EVENTO.includes(cambios.color) ? cambios.color : COLOR_EVENTO_PREDETERMINADO } : evento);
  }
  if (alcance === 'solo') {
    return eventos.map(evento => evento.id === actual.id ? {
      ...evento, ...cambios, serieId: actual.serieId, serieIndice: actual.serieIndice,
      frecuenciaRepeticion: actual.frecuenciaRepeticion, cantidadRepeticiones: actual.cantidadRepeticiones,
      color: COLORES_EVENTO.includes(cambios.color) ? cambios.color : COLOR_EVENTO_PREDETERMINADO
    } : evento);
  }
  const serie = eventos.filter(evento => evento.serieId === actual.serieId).sort((a, b) => a.serieIndice - b.serieIndice);
  const base = serie[0] || actual;
  const delta = diferenciaDiasEvento(actual.fecha, cambios.fecha);
  if (delta === null) return eventos;
  const nuevaFechaBase = desplazarFechaEvento(base.fecha, delta);
  const plantilla = { ...base, ...cambios, id: base.id, serieId: base.serieId, fecha: nuevaFechaBase };
  const frecuencia = cambios.frecuenciaRepeticion || base.frecuenciaRepeticion || 'nunca';
  const cantidad = Number(cambios.cantidadRepeticiones ?? base.cantidadRepeticiones);
  if (frecuencia === 'nunca') {
    const unico = normalizarComoEventoUnico({ ...actual, ...cambios, fecha: cambios.fecha, id: actual.id });
    return [...eventos.filter(evento => evento.serieId !== actual.serieId), unico];
  }
  // Si solo se editaron propiedades/fecha, conservar las ocurrencias existentes
  // (incluidos huecos por eventos eliminados o excepciones editadas en solitario).
  if (frecuencia === base.frecuenciaRepeticion && cantidad === serie.length) {
    const serieMovida = serie.map(evento => ({
      ...evento, ...cambios, id: evento.id, serieId: actual.serieId,
      serieIndice: evento.serieIndice, cantidadRepeticiones: serie.length,
      frecuenciaRepeticion: frecuencia, fecha: desplazarFechaEvento(evento.fecha, delta),
      color: COLORES_EVENTO.includes(cambios.color) ? cambios.color : COLOR_EVENTO_PREDETERMINADO
    }));
    return [...eventos.filter(evento => evento.serieId !== actual.serieId), ...serieMovida];
  }
  const serieNueva = crearSerieEventosCalendario({ ...plantilla, frecuenciaRepeticion: frecuencia }, generarId)
    .map((evento, nuevoIndice) => ({ ...evento, id: serie[nuevoIndice]?.id || evento.id, serieId: actual.serieId, serieIndice: nuevoIndice }));
  return [...eventos.filter(evento => evento.serieId !== actual.serieId), ...serieNueva];
};

export const eliminarEventoCalendario = (eventos, eventoId, alcance = 'solo') => {
  const evento = eventos.find(actual => actual.id === eventoId);
  if (!evento) return eventos;
  if (!evento.serieId || alcance === 'serie') return eventos.filter(actual => evento.serieId ? actual.serieId !== evento.serieId : actual.id !== evento.id);
  const restantes = eventos.filter(actual => actual.id !== evento.id);
  const serie = restantes.filter(actual => actual.serieId === evento.serieId).sort((a, b) => a.serieIndice - b.serieIndice);
  if (serie.length <= 1) {
    return restantes.map(actual => actual.serieId === evento.serieId ? normalizarComoEventoUnico(actual) : actual);
  }
  const idsSerie = new Set(serie.map(actual => actual.id));
  return restantes.filter(actual => actual.serieId !== evento.serieId || idsSerie.has(actual.id)).map(actual => actual.serieId === evento.serieId
    ? { ...actual, serieIndice: serie.findIndex(item => item.id === actual.id), cantidadRepeticiones: serie.length }
    : actual);
};

export const normalizarEventoCalendario = evento => {
  const color = COLORES_EVENTO.includes(evento?.color) ? evento.color : COLOR_EVENTO_PREDETERMINADO;
  const frecuencia = FRECUENCIAS_EVENTO.includes(evento?.frecuenciaRepeticion) ? evento.frecuenciaRepeticion : 'nunca';
  const cantidad = Number(evento?.cantidadRepeticiones);
  const tieneSerieValida = frecuencia !== 'nunca' && typeof evento?.serieId === 'string' && evento.serieId.length > 0
    && Number.isInteger(evento.serieIndice) && evento.serieIndice >= 0 && evento.serieIndice < MAX_EVENTOS_REPETIDOS
    && Number.isInteger(cantidad) && cantidad >= 2 && cantidad <= MAX_EVENTOS_REPETIDOS;
  if (!tieneSerieValida) return { ...evento, color, frecuenciaRepeticion: 'nunca', cantidadRepeticiones: 1, serieId: undefined, serieIndice: undefined };
  return { ...evento, color, frecuenciaRepeticion: frecuencia, cantidadRepeticiones: cantidad };
};

export const normalizarListaEventosCalendario = eventos => {
  const normalizados = eventos.map(normalizarEventoCalendario);
  const series = new Map();
  normalizados.forEach(evento => {
    if (!evento.serieId) return;
    if (!series.has(evento.serieId)) series.set(evento.serieId, []);
    series.get(evento.serieId).push(evento);
  });
  const seriesValidas = new Set();
  series.forEach((serie, serieId) => {
    const referencia = serie[0];
    const indices = new Set(serie.map(evento => evento.serieIndice));
    if (serie.length === referencia.cantidadRepeticiones && indices.size === serie.length
      && serie.every(evento => evento.cantidadRepeticiones === referencia.cantidadRepeticiones && evento.frecuenciaRepeticion === referencia.frecuenciaRepeticion)) seriesValidas.add(serieId);
  });
  return normalizados.map(evento => evento.serieId && !seriesValidas.has(evento.serieId)
    ? normalizarComoEventoUnico(evento)
    : evento);
};

const minutosDe = (hora, porDefecto) => {
  const [h, m] = String(hora || porDefecto).split(':').map(Number);
  return h * 60 + m;
};

// Carriles para pintar lado a lado los eventos de un día que coinciden. `minimo` son los
// minutos que ocupa en pantalla el evento más corto, para que tampoco se tapen.
export const repartirEventosSolapados = (eventos, minimo = 0) => {
  const reparto = new Map();
  const tramos = eventos.map(evento => {
    const inicio = minutosDe(evento.horaInicio, '09:00');
    return { id: evento.id, inicio, fin: Math.max(minutosDe(evento.horaFin, '10:00'), inicio + minimo) };
  }).sort((a, b) => a.inicio - b.inicio || b.fin - a.fin);
  let grupo = [], carriles = [], finGrupo = -Infinity;
  const cerrar = () => grupo.forEach(([id, columna]) => reparto.set(id, { columna, columnas: carriles.length }));
  for (const tramo of tramos) {
    if (tramo.inicio >= finGrupo) { cerrar(); grupo = []; carriles = []; }
    let columna = carriles.findIndex(fin => fin <= tramo.inicio);
    if (columna < 0) columna = carriles.length;
    carriles[columna] = tramo.fin;
    finGrupo = Math.max(finGrupo, tramo.fin);
    grupo.push([tramo.id, columna]);
  }
  cerrar();
  return reparto;
};
