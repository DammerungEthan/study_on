const MAX_ELEMENTOS_LISTA = 50000;
const MAX_PROYECTOS = 2000;
const MAX_SEMESTRES = 200;
const MAX_MATERIAS_POR_SEMESTRE = 1000;
const MAX_NOTAS_POR_CARPETA = 20000;
const MAX_BYTES_NOTA = 12 * 1024 * 1024;
const MAX_PREGUNTAS_ESTUDIO = 5000;
const MAX_HISTORIAL_REPASOS = 100000;
export const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;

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
  validarObjetos(proyectos, 'Proyecto');
  validarObjetos(tareas, 'Tarea');
  validarObjetos(evaluaciones, 'Evaluación');
  validarObjetos(registros, 'Sesión');
  validarObjetos(eventos, 'Evento');
  validarObjetos(preguntasEstudio, 'Pregunta de estudio');
  validarObjetos(historialRepasosEstudio, 'Evento de repaso');
  for (const [indice, evento] of historialRepasosEstudio.entries()) {
    if (typeof evento.id !== 'string' || !evento.id || evento.id.length > 100
      || typeof evento.preguntaId !== 'string' || !evento.preguntaId || evento.preguntaId.length > 160
      || typeof evento.asignaturaId !== 'string' || !evento.asignaturaId || evento.asignaturaId.length > 160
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
