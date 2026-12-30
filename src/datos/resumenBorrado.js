// Cuenta lo que se pierde y lo que queda antes de un borrado importante.
const lista = valor => (Array.isArray(valor) ? valor : []);
const suma = (elementos, contar) => elementos.reduce((total, item) => total + contar(item), 0);
const mazoDe = tarjeta => tarjeta.mazoId || tarjeta.asignaturaId;

const mazosVinculados = (datos, tipo, ids) => lista(datos?.mazosEstudio).filter(mazo => mazo.vinculoTipo === tipo && ids.has(mazo.vinculoId));
const tarjetasDeMazos = (datos, mazos, extra) => {
  const idsMazos = new Set(mazos.map(mazo => mazo.id));
  return lista(datos?.preguntasEstudio).filter(tarjeta => idsMazos.has(mazoDe(tarjeta)) || extra(tarjeta)).length;
};

export const resumirBorradoMaterias = (datos, idsAsignaturas) => {
  const ids = new Set(idsAsignaturas);
  const materias = lista(datos?.semestres).flatMap(semestre => lista(semestre.asignaturas)).filter(item => ids.has(item.id));
  const mazos = mazosVinculados(datos, 'asignatura', ids);
  const vinculados = clave => lista(datos?.[clave]).filter(item => ids.has(item.asignaturaId)).length;
  return {
    materias: materias.length,
    apuntes: suma(materias, item => lista(item.notas).length),
    papelera: suma(materias, item => lista(item.notasEliminadas).length),
    carpetas: suma(materias, item => lista(item.carpetas).length),
    calificaciones: suma(materias, item => lista(item.evaluaciones).length),
    mazos: mazos.length,
    tarjetas: tarjetasDeMazos(datos, mazos, tarjeta => ids.has(tarjeta.asignaturaId)),
    proyectos: vinculados('proyectos'),
    tareas: vinculados('tareas'),
    evaluaciones: vinculados('evaluaciones'),
    eventos: vinculados('eventosSemana'),
    sesiones: vinculados('registros')
  };
};

export const resumirBorradoProyecto = (datos, proyecto, sesiones) => {
  const mazos = mazosVinculados(datos, 'proyecto', new Set([proyecto.id]));
  return {
    bloques: lista(proyecto.bloques).length,
    subtareas: suma(lista(proyecto.bloques), bloque => lista(bloque.subtareas).length),
    apuntes: lista(proyecto.notas).length,
    papelera: lista(proyecto.notasEliminadas).length,
    carpetas: lista(proyecto.carpetasNotas).length,
    enlaces: lista(proyecto.enlaces).length,
    mazos: mazos.length,
    tarjetas: tarjetasDeMazos(datos, mazos, tarjeta => tarjeta.proyectoId === proyecto.id),
    repasos: lista(datos?.historialRepasosEstudio).filter(evento => evento.proyectoId === proyecto.id).length,
    sesiones
  };
};

export const resumirTodo = datos => {
  const materias = lista(datos?.semestres).flatMap(semestre => lista(semestre.asignaturas));
  const proyectos = lista(datos?.proyectos);
  return {
    materias: materias.length,
    apuntes: suma([...materias, ...proyectos], item => lista(item.notas).length),
    mazos: lista(datos?.mazosEstudio).length,
    tarjetas: lista(datos?.preguntasEstudio).length,
    proyectos: proyectos.length,
    tareas: lista(datos?.tareas).length,
    evaluaciones: lista(datos?.evaluaciones).length,
    sesiones: lista(datos?.registros).length
  };
};
