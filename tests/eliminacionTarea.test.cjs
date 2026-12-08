const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { eliminarTareaConVinculos } = cargarModulo('src/datos/eliminacionTarea.js');

test('al eliminar una tarea conserva sus sesiones y elimina el vínculo roto', () => {
  const datos = {
    tareas: [{ id: 't1' }, { id: 't2' }],
    registros: [{ id: 'r1', tareaId: 't1' }, { id: 'r2', tareaId: 't1' }, { id: 'r3', tareaId: 't2' }]
  };
  const resultado = eliminarTareaConVinculos(datos, 't1');
  assert.equal(resultado.cantidadRegistros, 2);
  assert.deepEqual(resultado.datos.tareas, [{ id: 't2' }]);
  assert.deepEqual(resultado.datos.registros, [
    { id: 'r1', tareaId: null }, { id: 'r2', tareaId: null }, { id: 'r3', tareaId: 't2' }
  ]);
  assert.equal(datos.registros[0].tareaId, 't1', 'no muta el estado original');
});
