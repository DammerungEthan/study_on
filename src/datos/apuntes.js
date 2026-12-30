// Operaciones sobre listas de apuntes. Nunca modifican los objetos recibidos.
import { tr } from '../i18n';
import { fechaKey, id } from './constantes';
import { crearPreguntaEstudio, LIMITE_PREGUNTAS_ESTUDIO } from './repasoEstudio';

// Coloca una nota en un grupo (carpeta o bloque), antes de otra o al final.
// `destino` permite cambiar a la vez carpeta y bloque en las notas de proyecto.
export const moverNota = (notas, notaId, campo, grupoId, antesDeId = null, destino = null) => {
  const nota = notas.find(item => item.id === notaId);
  if (!nota || antesDeId === notaId) return notas;
  const cambios = destino || { [campo]: grupoId || null, ...(campo === 'bloqueId' && (nota[campo] || null) !== (grupoId || null) ? { carpetaId: null } : {}) };
  const cambioGrupo = Object.keys(cambios).some(clave => (nota[clave] || null) !== (cambios[clave] || null));
  const movida = cambioGrupo ? { ...nota, ...cambios } : nota;
  const resto = notas.filter(item => item.id !== notaId);
  const indice = antesDeId ? resto.findIndex(item => item.id === antesDeId) : -1;
  if (indice < 0) return [...resto, movida];
  // Al arrastrar hacia abajo dentro del mismo grupo se coloca detrás del destino.
  const haciaAbajo = !cambioGrupo && notas.indexOf(nota) < notas.findIndex(item => item.id === antesDeId);
  resto.splice(indice + (haciaAbajo ? 1 : 0), 0, movida);
  return resto;
};

export const enviarAPapelera = (propietario, notaId, ahora = Date.now()) => {
  const nota = (propietario.notas || []).find(item => item.id === notaId);
  if (!nota) return propietario;
  return {
    ...propietario,
    notas: propietario.notas.filter(item => item.id !== notaId),
    notasEliminadas: [...(propietario.notasEliminadas || []).filter(item => item.id !== notaId), { ...nota, eliminadaEn: ahora }]
  };
};

// Si la carpeta de origen ya no existe, la nota vuelve a la lista principal.
export const restaurarDeCarpeta = (asignatura, notaId) => {
  const nota = (asignatura.notasEliminadas || []).find(item => item.id === notaId);
  if (!nota) return asignatura;
  const { eliminadaEn, ...restaurada } = nota;
  const carpetaId = (asignatura.carpetas || []).some(carpeta => carpeta.id === restaurada.carpetaId) ? restaurada.carpetaId : null;
  return {
    ...asignatura,
    notas: [...(asignatura.notas || []), { ...restaurada, carpetaId }],
    notasEliminadas: asignatura.notasEliminadas.filter(item => item.id !== notaId)
  };
};

// Todas las notas que siguen existiendo, incluidas las de las papeleras.
export const reunirTitulosDeNotas = (semestres = [], proyectos = []) => new Map(
  [...semestres.flatMap(semestre => semestre.asignaturas || []), ...proyectos]
    .flatMap(propietario => [...(propietario.notas || []), ...(propietario.notasEliminadas || [])])
    .map(nota => [nota.id, nota.titulo])
);

// Una tarjeta cuya nota se borró para siempre no puede seguir apuntando a ella.
export const soltarNotasBorradas = (preguntas, titulos) => preguntas.map(item => item.notaId && !titulos.has(item.notaId) ? { ...item, notaId: null } : item);

// «Ideas» pasa a «Ideas (2)» si ya hay otra con ese nombre en el mismo grupo.
export const tituloLibre = (titulo, notas) => {
  const usados = new Set(notas.map(nota => String(nota.titulo || '').trim().toLocaleLowerCase()));
  const base = String(titulo || '').trim();
  let propuesto = base;
  for (let numero = 2; usados.has(propuesto.toLocaleLowerCase()); numero += 1) {
    const sufijo = ` (${numero})`;
    propuesto = `${base.slice(0, 80 - sufijo.length)}${sufijo}`;
  }
  return propuesto;
};

// Crea la tarjeta en el mazo de la materia o del proyecto; si no tiene, lo crea.
// Devuelve los datos nuevos y el nombre del mazo usado.
export const crearTarjetaDesdeNota = (datos, { tipo, propietarioId, nombre, notaId, mazoId, ...campos }, hoy = fechaKey(new Date())) => {
  if ((datos.preguntasEstudio || []).length >= LIMITE_PREGUNTAS_ESTUDIO) throw new Error(tr('Has alcanzado el límite de {0} preguntas.', LIMITE_PREGUNTAS_ESTUDIO));
  const vinculados = (datos.mazosEstudio || []).filter(mazo => mazo.vinculoTipo === tipo && mazo.vinculoId === propietarioId);
  const existente = vinculados.find(mazo => mazo.id === mazoId) || vinculados[0];
  if ((datos.preguntasEstudio || []).length >= LIMITE_PREGUNTAS_ESTUDIO) throw new Error(tr('Has alcanzado el límite de {0} preguntas.', LIMITE_PREGUNTAS_ESTUDIO));
  const mazo = existente || { id: id(), nombre: String(nombre || '').trim().slice(0, 200) || tr('Apuntes'), vinculoTipo: tipo, vinculoId: propietarioId, creadoEn: Date.now() };
  const propietario = tipo === 'asignatura'
    ? (datos.semestres || []).flatMap(semestre => semestre.asignaturas || []).find(item => item.id === propietarioId)
    : (datos.proyectos || []).find(item => item.id === propietarioId);
  const notas = propietario?.notas || [];
  const tarjeta = crearPreguntaEstudio({
    asignatura: { ...mazo, notas, tipoMazo: 'personal' },
    nota: notas.find(item => item.id === notaId) || null,
    ...campos
  }, hoy);
  return {
    datos: {
      ...datos,
      mazosEstudio: existente ? datos.mazosEstudio : [...(datos.mazosEstudio || []), mazo],
      preguntasEstudio: [...(datos.preguntasEstudio || []), tarjeta]
    },
    mazo: mazo.nombre
  };
};
