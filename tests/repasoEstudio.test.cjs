const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { actualizarPreguntaEstudio, calificarPregunta, crearPreguntaEstudio, normalizarPreguntasEstudio, obtenerPreguntasVencidas } = cargarModulo('src/datos/repasoEstudio.js');
const { validarDatosRespaldo } = cargarModulo('src/datos/validacionRespaldo.js');
const { normalizarDatos } = cargarModulo('src/datos/normalizacion.js');

test('crea preguntas con campos estables y exige pregunta y respuesta', () => {
  const item = crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Biología' }, tema: 'Célula', pregunta: '¿Qué es una mitocondria?', respuesta: 'Orgánulo que participa en la producción de energía.' }, '2026-12-03');
  assert.equal(item.asignaturaId, 'a1');
  assert.equal(item.proximaRevision, '2026-12-03');
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: '   ', respuesta: 'x' }), /pregunta y su respuesta/);
  assert.throws(() => crearPreguntaEstudio({ pregunta: 'P', respuesta: 'R' }), /Selecciona una asignatura/);
});

test('programa intervalos según la autoevaluación y respeta el límite anual', () => {
  const inicial = crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Biología' }, pregunta: 'P', respuesta: 'R' }, '2026-12-03');
  const bien1 = calificarPregunta(inicial, 'bien', '2026-12-03');
  assert.equal(bien1.proximaRevision, '2026-12-04');
  const bien2 = calificarPregunta(bien1, 'bien', '2026-12-04');
  assert.equal(bien2.proximaRevision, '2026-12-07');
  const otraVez = calificarPregunta(bien2, 'otra_vez', '2026-12-07');
  assert.equal(otraVez.proximaRevision, '2026-12-08');
  assert.equal(otraVez.repeticiones, 0);
  const facil = calificarPregunta({ ...inicial, intervaloDias: 365, repeticiones: 3 }, 'facil', '2026-12-03');
  assert.equal(facil.intervaloDias, 365);
});

test('editar pregunta valida campos pero conserva el historial y la programación de repasos', () => {
  const base = calificarPregunta(crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Biología' }, pregunta: 'Vieja', respuesta: 'R', tema: 'T1' }, '2026-12-03'), 'bien', '2026-12-03');
  const editada = actualizarPreguntaEstudio(base, { asignatura: { id: 'a2', nombre: 'Historia', notas: [{ id: 'n2' }] }, nota: { id: 'n2', titulo: 'Unidad 2' }, tema: 'T2', pregunta: 'Nueva', respuesta: 'Nueva respuesta' });
  assert.equal(editada.id, base.id);
  assert.equal(editada.pregunta, 'Nueva');
  assert.equal(editada.asignaturaId, 'a2');
  assert.equal(editada.notaId, 'n2');
  assert.equal(editada.intentos, base.intentos);
  assert.equal(editada.proximaRevision, base.proximaRevision);
  assert.throws(() => actualizarPreguntaEstudio(base, { asignatura: { id: 'a2' }, pregunta: 'Nueva', respuesta: ' ' }), /pregunta y su respuesta/);
});

test('la cola incluye solo preguntas válidas vencidas y normaliza datos heredados', () => {
  const datos = normalizarPreguntasEstudio([
    { id: 'vieja', asignaturaId: 'a1', pregunta: ' P ', respuesta: ' R ', proximaRevision: '2026-12-02', intentos: -4 },
    { id: 'futura', asignaturaId: 'a1', pregunta: 'F', respuesta: 'R', proximaRevision: '2026-12-04' },
    { id: 'sin-respuesta', asignaturaId: 'a1', pregunta: 'S', respuesta: '', proximaRevision: '2026-12-01' },
    { id: 'huérfana', pregunta: 'H', respuesta: 'R', proximaRevision: '2026-12-01' }
  ]);
  assert.deepEqual(obtenerPreguntasVencidas(datos, '2026-12-03').map(item => item.id), ['vieja']);
  assert.equal(datos[3].asignaturaId, null, 'la tarjeta heredada se conserva para migración');
  assert.equal(datos[0].pregunta, 'P');
  assert.equal(datos[0].intentos, 0);
});

test('los respaldos validan la forma y límites de las tarjetas de repaso', () => {
  assert.doesNotThrow(() => validarDatosRespaldo({ preguntasEstudio: [{ id: 'q', asignaturaId: 'a1', pregunta: 'P', respuesta: 'R' }] }));
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: ' ', respuesta: 'R' }] }), /enunciado vacío/);
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: 'P', respuesta: 'R'.repeat(20001) }] }), /respuesta vacía o demasiado larga/);
});

test('la normalización general conserva preguntas y progreso al restaurar un respaldo', () => {
  const guardado = normalizarDatos({ preguntasEstudio: [{ id: 'q1', asignaturaId: 'a1', pregunta: 'Pregunta', respuesta: 'Respuesta', intentos: 4, proximaRevision: '2027-01-01' }] });
  assert.equal(guardado.preguntasEstudio.length, 1);
  assert.equal(guardado.preguntasEstudio[0].id, 'q1');
  assert.equal(guardado.preguntasEstudio[0].intentos, 4);
  assert.equal(guardado.preguntasEstudio[0].proximaRevision, '2027-01-01');
});

test('una pregunta requiere asignatura y una nota debe pertenecer a esa asignatura', () => {
  assert.throws(() => crearPreguntaEstudio({ pregunta: 'P', respuesta: 'R' }), /Selecciona una asignatura/);
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1', notas: [] }, nota: { id: 'n2' }, pregunta: 'P', respuesta: 'R' }), /pertenecer a la asignatura/);
});
