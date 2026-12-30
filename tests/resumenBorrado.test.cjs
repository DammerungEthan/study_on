const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { resumirBorradoMaterias, resumirBorradoProyecto, resumirTodo } = cargarModulo('src/datos/resumenBorrado.js');

const datos = {
  semestres: [{ id: 's', asignaturas: [{ id: 'm', notas: [{ id: 'n1' }, { id: 'n2' }], notasEliminadas: [{ id: 'n3' }], evaluaciones: [{}] }, { id: 'otra', notas: [{ id: 'n4' }] }] }],
  proyectos: [{ id: 'p', bloques: [{ subtareas: [{}, {}] }], notas: [{ id: 'n5' }] }],
  mazosEstudio: [{ id: 'z', vinculoTipo: 'asignatura', vinculoId: 'm' }, { id: 'y', vinculoTipo: 'proyecto', vinculoId: 'p' }],
  preguntasEstudio: [{ mazoId: 'z' }, { asignaturaId: 'z' }, { mazoId: 'y', proyectoId: 'p' }],
  tareas: [{ asignaturaId: 'm' }, { asignaturaId: 'otra' }],
  registros: [{ asignaturaId: 'm' }]
};

test('antes de borrar una materia cuenta lo que se pierde y los mazos que quedan sueltos', () => {
  const r = resumirBorradoMaterias(datos, ['m']);
  assert.deepEqual([r.materias, r.apuntes, r.papelera, r.calificaciones, r.mazos, r.tarjetas, r.tareas, r.sesiones], [1, 2, 1, 1, 1, 2, 1, 1]);
});

test('antes de borrar un proyecto o reemplazar todo cuenta su contenido', () => {
  const p = resumirBorradoProyecto(datos, datos.proyectos[0], 3);
  assert.deepEqual([p.bloques, p.subtareas, p.apuntes, p.mazos, p.tarjetas, p.sesiones], [1, 2, 1, 1, 1, 3]);
  const todo = resumirTodo(datos);
  assert.deepEqual([todo.materias, todo.apuntes, todo.mazos, todo.tarjetas, todo.proyectos], [2, 4, 2, 3, 1]);
});
