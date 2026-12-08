const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { desvincularRegistrosProyecto } = cargarModulo('src/datos/eliminacionProyecto.js');

test('al borrar un proyecto cuenta y desvincula registros enlazados por proyecto, bloque o subtarea', () => {
  const proyecto = { id: 'p1', bloques: [{ id: 'b1', subtareas: [{ id: 's1' }] }] };
  const registros = [
    { id: 'r-proyecto', proyectoId: 'p1', bloqueId: 'b1', subtareaId: 's1' },
    { id: 'r-bloque', bloqueId: 'b1', subtareaId: 's1' },
    { id: 'r-subtarea', subtareaId: 's1' },
    { id: 'r-otro', proyectoId: 'p2', bloqueId: 'b2' }
  ];

  const resultado = desvincularRegistrosProyecto(registros, proyecto);

  assert.equal(resultado.cantidad, 3);
  assert.deepEqual(resultado.registros.slice(0, 3), [
    { id: 'r-proyecto', proyectoId: null, bloqueId: null, subtareaId: null },
    { id: 'r-bloque', proyectoId: null, bloqueId: null, subtareaId: null },
    { id: 'r-subtarea', proyectoId: null, subtareaId: null }
  ]);
  assert.equal(resultado.registros[3], registros[3]);
});
