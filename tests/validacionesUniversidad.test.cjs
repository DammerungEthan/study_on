const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { validarEvaluacion } = cargarModulo('src/datos/validacionesUniversidad.js');

const base = {
  evaluacion: { titulo: 'Parcial 1', fecha: '2026-05-20', asignaturaId: 'mat-1', estudiar: 'Capítulos 1 y 2', tipo: 'Parcial' },
  asignaturas: [{ id: 'mat-1', nombre: 'Cálculo' }],
  evaluaciones: [],
  hoy: '2026-05-10'
};

test('acepta evaluación válida del semestre activo', () => {
  assert.equal(validarEvaluacion(base), '');
});

test('exige título, fecha, materia activa y plan de estudio', () => {
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, titulo: '  ' } }), /qué se evaluará/i);
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, fecha: '2026-02-30' } }), /fecha válida/i);
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, asignaturaId: 'materia-antigua' } }), /semestre activo/i);
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, estudiar: '' } }), /estudiar o preparar/i);
});

test('rechaza una fecha pasada al crear, pero permite corregir una evaluación histórica', () => {
  const pasada = { ...base, evaluacion: { ...base.evaluacion, fecha: '2026-05-01' } };
  assert.match(validarEvaluacion(pasada), /hoy o posterior/i);
  assert.equal(validarEvaluacion({ ...pasada, idEditando: 'eval-vieja' }), '');
});

test('detecta duplicados aunque cambien mayúsculas o acentos y excluye el registro editado', () => {
  const evaluaciones = [{ ...base.evaluacion, id: 'eval-1', titulo: 'PARCIAL 1' }];
  assert.match(validarEvaluacion({ ...base, evaluaciones, evaluacion: { ...base.evaluacion, titulo: 'parcial 1' } }), /Ya existe/);
  assert.equal(validarEvaluacion({ ...base, evaluaciones, idEditando: 'eval-1' }), '');
});

test('limita longitud del título y del plan de estudio', () => {
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, titulo: 'x'.repeat(121) } }), /120 caracteres/);
  assert.match(validarEvaluacion({ ...base, evaluacion: { ...base.evaluacion, estudiar: 'x'.repeat(2001) } }), /2000 caracteres/);
});
