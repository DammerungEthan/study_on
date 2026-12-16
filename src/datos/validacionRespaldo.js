const MAX_ELEMENTOS_LISTA = 50000;
const MAX_PROYECTOS = 2000;
const MAX_SEMESTRES = 200;
const MAX_MATERIAS_POR_SEMESTRE = 1000;
const MAX_NOTAS_POR_CARPETA = 20000;
const MAX_BYTES_NOTA = 12 * 1024 * 1024;
const MAX_PREGUNTAS_ESTUDIO = 5000;
const MAX_HISTORIAL_REPASOS = 100000;
export const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;
import { validarImagenesTarjeta } from './mediosTarjetas';
import { COLORES_EVENTO, FRECUENCIAS_EVENTO, MAX_EVENTOS_REPETIDOS } from './eventosCalendario';

const esObjeto = valor => Boolean(valor && typeof valor === 'object' && !Array.isArray(valor));
const listaOpcional = (objeto, clave, maximo = MAX_ELEMENTOS_LISTA) => {
  if (objeto[clave] === undefined || objeto[clave] === null) return [];
  if (!Array.isArray(objeto[clave])) throw new Error(`El campo «${clave}» debe ser una lista.`);
  if (objeto[clave].length > maximo) throw new Error(`El campo «${clave}» supera el límite de ${maximo} elementos.`);
  return objeto[clave];
};
const validarObjetos = (lista, etiqueta) => {
  lista.forEach((elemento, indice) => {
    if (!esObjeto(elemento)) throw new Error(`${etiqueta} ${indice + 1} no es un objeto válido.`);
  });
};
const validarNotas = (notas, etiqueta) => {
  validarObjetos(notas, etiqueta);
  for (const [indice, nota] of notas.entries()) {
    if (nota.contenido !== undefined && typeof nota.contenido !== 'string') {
      throw new Error(`${etiqueta} ${indice + 1} tiene un contenido de nota inválido.`);
    }
    if (typeof nota.contenido === 'string' && new Blob([nota.contenido]).size > MAX_BYTES_NOTA) {
      throw new Error(`${etiqueta} ${indice + 1} supera el límite de 12 MB.`);
    }
  }
};

// Comprueba forma y límites antes de normalizar o escribir cuerpos/medios.
// Mantiene compatibilidad con los campos antiguos y no valida fechas aquí:
// las fechas mal formadas se conservan para corregirse desde la interfaz.
export const validarDatosRespaldo = datos => {
  if (!esObjeto(datos)) throw new Error('El respaldo no contiene datos válidos de Study On.');

  const proyectos = listaOpcional(datos, 'proyectos', MAX_PROYECTOS);
  const semestres = listaOpcional(datos, 'semestres', MAX_SEMESTRES);
  const tareas = listaOpcional(datos, 'tareas');
  const evaluaciones = listaOpcional(datos, 'evaluaciones');
  const registros = listaOpcional(datos, 'registros');
  const eventos = listaOpcional(datos, 'eventosSemana');
  const preguntasEstudio = listaOpcional(datos, 'preguntasEstudio', MAX_PREGUNTAS_ESTUDIO);
  const historialRepasosEstudio = listaOpcional(datos, 'historialRepasosEstudio', MAX_HISTORIAL_REPASOS);
  const mazosEstudio = listaOpcional(datos, 'mazosEstudio', MAX_PREGUNTAS_ESTUDIO);
  validarObjetos(proyectos, 'Proyecto');
  validarObjetos(tareas, 'Tarea');
  validarObjetos(evaluaciones, 'Evaluación');
  validarObjetos(registros, 'Sesión');
  validarObjetos(eventos, 'Evento');
  const series = new Map();
  for (const [indice, evento] of eventos.entries()) {
    if (evento.color !== undefined && !COLORES_EVENTO.includes(evento.color)) throw new Error(`El color del evento ${indice + 1} no es válido.`);
    const tieneMetadatosSerie = evento.serieId !== undefined || evento.serieIndice !== undefined || evento.frecuenciaRepeticion !== undefined || evento.cantidadRepeticiones !== undefined;
    if (!tieneMetadatosSerie) continue; // Compatibilidad con eventos de respaldos anteriores.
    if (evento.frecuenciaRepeticion === 'nunca' && !evento.serieId) {
      if (evento.serieIndice !== undefined || (evento.cantidadRepeticiones !== undefined && evento.cantidadRepeticiones !== 1)) throw new Error(`La repetición del evento ${indice + 1} no es válida.`);
      continue;
    }
    if (typeof evento.serieId !== 'string' || !evento.serieId || evento.serieId.length > 160
      || !FRECUENCIAS_EVENTO.includes(evento.frecuenciaRepeticion) || evento.frecuenciaRepeticion === 'nunca'
      || !Number.isInteger(evento.serieIndice) || evento.serieIndice < 0 || evento.serieIndice >= MAX_EVENTOS_REPETIDOS
      || !Number.isInteger(evento.cantidadRepeticiones) || evento.cantidadRepeticiones < 2 || evento.cantidadRepeticiones > MAX_EVENTOS_REPETIDOS
      || evento.serieIndice >= evento.cantidadRepeticiones) throw new Error(`La repetición del evento ${indice + 1} no es válida.`);
    if (!series.has(evento.serieId)) series.set(evento.serieId, []);
    series.get(evento.serieId).push(evento);
  }
  for (const [serieId, serie] of series) {
    const referencia = serie[0];
    const indicesSerie = new Set(serie.map(evento => evento.serieIndice));
    if (serie.length !== referencia.cantidadRepeticiones || indicesSerie.size !== serie.length
      || serie.some(evento => evento.cantidadRepeticiones !== referencia.cantidadRepeticiones || evento.frecuenciaRepeticion !== referencia.frecuenciaRepeticion)) {
      throw new Error(`La serie de eventos «${serieId}» está incompleta o tiene datos inconsistentes.`);
    }
  }
  validarObjetos(preguntasEstudio, 'Pregunta de estudio');
  validarObjetos(historialRepasosEstudio, 'Evento de repaso');
  validarObjetos(mazosEstudio, 'Mazo de estudio');
  const idsMazos = new Set();
  for (const [indice, mazo] of mazosEstudio.entries()) {
    if (typeof mazo.id !== 'string' || !mazo.id.trim() || mazo.id.length > 160 || idsMazos.has(mazo.id)
      || typeof mazo.nombre !== 'string' || !mazo.nombre.trim() || mazo.nombre.length > 200
      || (mazo.vinculoTipo !== undefined && mazo.vinculoTipo !== null && !['asignatura', 'proyecto'].includes(mazo.vinculoTipo))
      || (mazo.vinculoTipo && (typeof mazo.vinculoId !== 'string' || !mazo.vinculoId.trim() || mazo.vinculoId.length > 160))) {
      throw new Error(`El mazo de estudio ${indice + 1} no es válido.`);
    }
    idsMazos.add(mazo.id);
  }
  for (const [indice, evento] of historialRepasosEstudio.entries()) {
    const mazoIdEvento = evento.mazoId || evento.asignaturaId;
    if (typeof evento.id !== 'string' || !evento.id || evento.id.length > 100
      || typeof evento.preguntaId !== 'string' || !evento.preguntaId || evento.preguntaId.length > 160
      || typeof mazoIdEvento !== 'string' || !mazoIdEvento || mazoIdEvento.length > 160
      || (evento.mazoId && evento.asignaturaId && evento.mazoId !== evento.asignaturaId)
      || typeof evento.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(evento.fecha)
      || !['otra_vez', 'dificil', 'bien', 'facil'].includes(evento.resultado)) {
      throw new Error('El evento de repaso ' + (indice + 1) + ' no es válido.');
    }
    const [anio, mes, dia] = evento.fecha.split('-').map(Number);
    const fecha = new Date(0); fecha.setUTCFullYear(anio, mes - 1, dia);
    if (fecha.getUTCFullYear() !== anio || fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== dia) throw new Error('La fecha del evento de repaso ' + (indice + 1) + ' no es válida.');
  }
  for (const [indice, item] of preguntasEstudio.entries()) {
    if (typeof item.pregunta !== 'string' || item.pregunta.trim().length === 0 || item.pregunta.length > 10000) {
      throw new Error(`La pregunta de estudio ${indice + 1} tiene un enunciado vacío o demasiado largo.`);
    }
    if (typeof item.respuesta !== 'string' || item.respuesta.trim().length === 0 || item.respuesta.length > 20000) {
      throw new Error(`La pregunta de estudio ${indice + 1} tiene una respuesta vacía o demasiado larga.`);
    }
    if (item.asignaturaId !== undefined && item.asignaturaId !== null && typeof item.asignaturaId !== 'string') throw new Error(`La asignatura de la pregunta ${indice + 1} no es válida.`);
    if (item.mazoId !== undefined && item.mazoId !== null && (typeof item.mazoId !== 'string' || !item.mazoId.trim() || item.mazoId.length > 160)) throw new Error(`El mazo de la pregunta ${indice + 1} no es válido.`);
    if (item.mazoId && item.asignaturaId && item.mazoId !== item.asignaturaId) throw new Error(`La pregunta ${indice + 1} contiene identificadores de mazo incompatibles.`);
    if (item.pista !== undefined && (typeof item.pista !== 'string' || item.pista.length > 1000)) throw new Error(`La pista de la pregunta ${indice + 1} no es válida.`);
    if (item.tipoEjercicio !== undefined && !['recordar', 'explicar', 'comparar', 'resolver', 'aplicar'].includes(item.tipoEjercicio)) throw new Error(`El tipo de ejercicio de la pregunta ${indice + 1} no es válido.`);
    validarImagenesTarjeta(item.imagenesPregunta || [], item.imagenesRespuesta || []);
    if (item.proximaRevision !== undefined && (typeof item.proximaRevision !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.proximaRevision))) throw new Error(`La fecha de repaso de la pregunta ${indice + 1} no es válida.`);
  }
  validarObjetos(semestres, 'Semestre');

  for (const [indice, proyecto] of proyectos.entries()) {
    validarNotas(listaOpcional(proyecto, 'notas', MAX_NOTAS_POR_CARPETA), `Nota del proyecto ${indice + 1}`);
    validarNotas(listaOpcional(proyecto, 'notasEliminadas', MAX_NOTAS_POR_CARPETA), `Nota eliminada del proyecto ${indice + 1}`);
    validarObjetos(listaOpcional(proyecto, 'carpetasNotas', 1000), 'Carpeta de notas');
    listaOpcional(proyecto, 'bloques', MAX_ELEMENTOS_LISTA).forEach((bloque, indiceBloque) => {
      if (!esObjeto(bloque)) throw new Error(`El bloque ${indiceBloque + 1} del proyecto ${indice + 1} no es válido.`);
      validarObjetos(listaOpcional(bloque, 'subtareas', 1000), 'Subtarea');
    });
    validarObjetos(listaOpcional(proyecto, 'enlaces', 1000), 'Enlace de proyecto');
  }

  for (const [indiceSemestre, semestre] of semestres.entries()) {
    const materias = listaOpcional(semestre, 'asignaturas', MAX_MATERIAS_POR_SEMESTRE);
    for (const [indiceMateria, materia] of materias.entries()) {
      if (typeof materia === 'string') continue;
      if (!esObjeto(materia)) throw new Error(`La materia ${indiceMateria + 1} del semestre ${indiceSemestre + 1} no es válida.`);
      validarNotas(listaOpcional(materia, 'notas', MAX_NOTAS_POR_CARPETA), `Nota de la materia ${indiceMateria + 1}`);
      listaOpcional(materia, 'carpetas', MAX_NOTAS_POR_CARPETA).forEach((carpeta, indiceCarpeta) => {
        if (!esObjeto(carpeta)) throw new Error(`La carpeta ${indiceCarpeta + 1} de la materia ${indiceMateria + 1} no es válida.`);
        validarNotas(listaOpcional(carpeta, 'notas', MAX_NOTAS_POR_CARPETA), 'Nota de carpeta');
      });
    }
  }

  if (datos.notasReanudacion !== undefined && datos.notasReanudacion !== null && !esObjeto(datos.notasReanudacion)) {
    throw new Error('El campo «notasReanudacion» debe ser un objeto.');
  }
  return datos;
};

export const validarTamanoRespaldo = bruto => {
  if (typeof bruto !== 'string') throw new Error('El respaldo debe ser texto JSON.');
  if (new Blob([bruto]).size > MAX_BYTES_RESPALDO) throw new Error('El respaldo supera el límite de 50 MB y no se podrá importar en Study On. Reduce su tamaño antes de exportar.');
};

export const mensajeErrorImportacionRespaldo = error => {
  const mensaje = typeof error?.message === 'string' ? error.message : '';
  if (mensaje.includes('versión de Study On más nueva')) return 'Este respaldo se creó con una versión más reciente de Study On. Actualiza la aplicación para importarlo; tus datos actuales se conservaron.';
  if (mensaje.includes('formato de respaldo no es compatible')) return 'El archivo usa un formato de respaldo incompatible. Importa un JSON exportado por Study On; tus datos actuales se conservaron.';
  if (mensaje.includes('número de esquema inválido') || mensaje.includes('versión de aplicación inválida')) return 'El archivo indica una versión de respaldo inválida. Comprueba que sea un respaldo original de Study On; tus datos actuales se conservaron.';
  if (mensaje.includes('50 MB')) return 'El respaldo supera el límite de 50 MB. Tus datos actuales se conservaron.';
  if (error?.name === 'SyntaxError' || mensaje.includes('texto JSON')) return 'El archivo no contiene un JSON válido. Tus datos actuales se conservaron.';
  if (mensaje.includes('No se pudo instalar el respaldo completo')) return 'No se pudo guardar el respaldo completo. El perfil anterior se conserva; comprueba el espacio y los permisos del almacenamiento.';
  if (mensaje.includes('evento ') || mensaje.includes('serie de eventos')) return 'El respaldo contiene un evento de calendario con datos inválidos o una serie incompleta. Tus datos actuales se conservaron.';
  if (mensaje.startsWith('El campo ') || mensaje.startsWith('El respaldo no contiene') || mensaje.startsWith('La pregunta de estudio') || mensaje.startsWith('El historial de repasos')) return 'El respaldo contiene datos no válidos o incompatibles. Tus datos actuales se conservaron.';
  return 'No se pudo importar el respaldo. Comprueba que sea un archivo JSON válido de Study On. Tus datos actuales se conservaron.';
};
