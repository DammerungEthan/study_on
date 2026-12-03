const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { validarCalificacion, calcularPromedioMateria, calcularPromedioSemestre } = cargarModulo('src/datos/calificaciones.js');

test('valida rangos, porcentaje total y nombres duplicados', () => {
  const existentes = [{ id: 'e1', nombre: 'Parcial 1', nota: 4, porcentaje: 40 }];
  const nueva = { id: 'e2', nombre: 'Quiz', nota: 5, porcentaje: 60 };
  assert.equal(validarCalificacion({ evaluacion: nueva, evaluaciones: existentes }), '');
  assert.match(validarCalificacion({ evaluacion: { ...nueva, nota: 5.1 }, evaluaciones: existentes }), /entre 0 y 5/);
  assert.match(validarCalificacion({ evaluacion: { ...nueva, porcentaje: 61 }, evaluaciones: existentes }), /máximo es 100/);
  assert.match(validarCalificacion({ evaluacion: { ...nueva, nombre: ' parcial 1 ' }, evaluaciones: existentes }), /Ya existe/);
});

test('calcula aporte ponderado y promedio de semestre según materias', () => {
  assert.deepEqual(calcularPromedioMateria([{ nota: 4, porcentaje: 40 }, { nota: 5, porcentaje: 20 }]), { promedio: 2.6, porcentajeEvaluado: 60 });
  assert.equal(calcularPromedioSemestre([{ evaluaciones: [{ nota: 4, porcentaje: 100 }] }, { evaluaciones: [{ nota: 3, porcentaje: 50 }] }]), 2.75);
  assert.equal(calcularPromedioSemestre([]), 0);
});
