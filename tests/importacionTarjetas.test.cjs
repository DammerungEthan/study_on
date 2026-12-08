const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { previsualizarImportacionTarjetas } = cargarModulo('src/datos/importacionTarjetas.js');

test('previsualiza pista y tipo opcionales, usando recordar por defecto', () => {
  const base = { asignatura: { id: 'a1' }, filas: [['P', 'R', 'Pista', 'APLICAR'], ['P2', 'R2', '', '']], columnas: { pregunta: '0', respuesta: '1', pista: '2', tipoEjercicio: '3' } };
  const resultado = previsualizarImportacionTarjetas(base);
  assert.equal(resultado.operaciones[0].pista, 'Pista');
  assert.equal(resultado.operaciones[0].tipoEjercicio, 'aplicar');
  assert.equal(resultado.operaciones[1].tipoEjercicio, 'recordar');
});

test('rechaza pistas largas y tipos desconocidos durante la vista previa', () => {
  const resultado = previsualizarImportacionTarjetas({
    asignatura: { id: 'a1' },
    filas: [['P1', 'R1', 'x'.repeat(1001), 'recordar'], ['P2', 'R2', '', 'memorizar']],
    columnas: { pregunta: '0', respuesta: '1', pista: '2', tipoEjercicio: '3' }
  });
  assert.equal(resultado.conteo.errores, 2);
  assert.match(resultado.errores[0].problema, /pista supera/);
  assert.match(resultado.errores[1].problema, /tipo de ejercicio no es válido/);
});
