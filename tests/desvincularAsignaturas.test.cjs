const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { desvincularAsignaturas, resumirEliminacionAsignaturas } = cargarModulo('src/datos/desvincularAsignaturas.js');

test('al quitar asignaturas conserva datos académicos y limpia vínculos, incluidas tarjetas y calendario', () => {
  const datos = {
    semestres: [{ id: 's1', asignaturas: [{ id: 'a1', notas: [{ id: 'n1' }] }, { id: 'a2', notas: [] }] }],
    proyectos: [{ id: 'p1', asignaturaId: 'a1' }, { id: 'p2', asignaturaId: 'a2' }],
    tareas: [{ id: 't1', asignaturaId: 'a1' }],
    evaluaciones: [{ id: 'e1', asignaturaId: 'a1' }],
    eventosSemana: [{ id: 'ev1', asignaturaId: 'a1' }],
    registros: [{ id: 'r1', asignaturaId: 'a1' }],
    preguntasEstudio: [
      { id: 'q1', asignaturaId: 'a1', notaId: 'n1', notaTitulo: 'Nota conservada' },
      { id: 'q2', asignaturaId: 'a2', notaId: null }
    ]
  };

  const resumen = resumirEliminacionAsignaturas(datos, ['a1']);
  assert.deepEqual(resumen, { asignaturas: 1, notas: 1, proyectos: 1, tareas: 1, evaluaciones: 1, eventos: 1, sesiones: 1 });
  const actualizado = desvincularAsignaturas(datos, ['a1'], ['n1']);
  assert.equal(actualizado.proyectos[0].asignaturaId, null);
  assert.equal(actualizado.tareas[0].asignaturaId, null);
  assert.equal(actualizado.evaluaciones[0].asignaturaId, null);
  assert.equal(actualizado.eventosSemana[0].asignaturaId, null);
  assert.equal(actualizado.registros[0].asignaturaId, null);
  assert.equal(actualizado.preguntasEstudio[0].asignaturaId, null);
  assert.equal(actualizado.preguntasEstudio[0].notaId, null);
  assert.equal(actualizado.preguntasEstudio[0].notaTitulo, 'Nota conservada');
  assert.equal(actualizado.proyectos[1], datos.proyectos[1]);
  assert.equal(actualizado.preguntasEstudio[1], datos.preguntasEstudio[1]);
});
