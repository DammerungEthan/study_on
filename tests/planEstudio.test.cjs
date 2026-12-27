const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { recomendarEstudio } = cargarModulo('src/datos/planEstudio.js');

const hoy = '2026-12-27';
const semestres = [{ asignaturas: [{ id: 'cal', nombre: 'Cálculo' }, { id: 'his', nombre: 'Historia' }] }];
const mazos = [{ id: 'm1', nombre: 'Derivadas', vinculoTipo: 'asignatura', vinculoId: 'cal' }, { id: 'm2', nombre: 'Inglés', vinculoTipo: null, vinculoId: null }];
const tarjeta = (id, mazoId, extra) => ({ id, mazoId, pregunta: 'p', respuesta: 'r', intentos: 0, ...extra });
const parcial = (fecha, asignaturaId = 'cal') => ({ id: `e-${asignaturaId}-${fecha}`, titulo: 'Parcial', fecha, asignaturaId, hecha: false });

test('reparte las nuevas entre los días que faltan y suma los repasos', () => {
  const preguntas = [...Array.from({ length: 8 }, (_, i) => tarjeta(`n${i}`, 'm1')), tarjeta('v', 'm1', { intentos: 1, proximaRevision: hoy })];
  const [primera] = recomendarEstudio({ hoy, semestres, mazos, preguntas, evaluaciones: [parcial('2026-12-31')] });
  assert.equal(primera.titulo, 'Estudia al menos 3 tarjetas de Cálculo');
  assert.equal(primera.detalle, 'Parcial en 4 días · 1 repaso y 2 nuevas');
  assert.equal(primera.mazoId, 'm1');
});

test('las nuevas ya vistas hoy descuentan de la parte de hoy', () => {
  const preguntas = [...Array.from({ length: 6 }, (_, i) => tarjeta(`n${i}`, 'm1'))];
  const historial = ['a', 'b'].map(preguntaId => ({ preguntaId, asignaturaId: 'm1', fecha: hoy, nueva: true }));
  assert.deepEqual(recomendarEstudio({ hoy, semestres, mazos, preguntas, historial, evaluaciones: [parcial('2026-12-31')] }), []);
});

test('avisa si una materia con evaluación no tiene tarjetas e incluye repasos de otros mazos', () => {
  const preguntas = [tarjeta('x', 'm2', { intentos: 2, proximaRevision: '2026-12-20' })];
  const plan = recomendarEstudio({ hoy, semestres, mazos, preguntas, evaluaciones: [parcial('2026-12-28', 'his')] });
  assert.deepEqual(plan.map(item => item.titulo), ['Crea tarjetas de Historia', 'Repasa 1 tarjeta de Inglés']);
  assert.equal(plan[0].detalle, 'Parcial mañana · todavía no tiene ninguna');
});

test('ignora evaluaciones hechas, pasadas o lejanas', () => {
  const evaluaciones = [{ ...parcial('2026-12-28'), hecha: true }, parcial('2026-12-26'), parcial('2027-02-01')];
  assert.deepEqual(recomendarEstudio({ hoy, semestres, mazos, preguntas: [tarjeta('n', 'm1')], evaluaciones }), []);
});

test('la validación recordada de tarjetas no devuelve datos viejos tras un cambio', () => {
  const { normalizarPreguntasEstudio } = cargarModulo('src/datos/repasoEstudio.js');
  const { resumirCuotaNuevasDiaria } = cargarModulo('src/datos/preferenciasEstudioActivo.js');
  const original = { id: 'a', mazoId: 'm1', pregunta: 'p', respuesta: 'r', intentos: 0 };
  const [primera] = normalizarPreguntasEstudio([original]);
  assert.equal(normalizarPreguntasEstudio([original])[0], primera);
  assert.equal(normalizarPreguntasEstudio([{ ...original, intentos: 2 }])[0].intentos, 2);
  const historial = [{ preguntaId: 'a', asignaturaId: 'm1', fecha: hoy, nueva: true }];
  assert.equal(resumirCuotaNuevasDiaria(historial, 'm1', hoy).realizados, 1);
  assert.equal(resumirCuotaNuevasDiaria([...historial, { ...historial[0], preguntaId: 'b' }], 'm1', hoy).realizados, 2);
});
