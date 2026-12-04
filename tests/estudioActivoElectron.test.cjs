const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizarAccionEstudio, normalizarContextoEstudio } = require('../electron/estudio-activo.cjs');

test('limita el contexto de mazos a asignaturas, notas y campos de tarjeta permitidos', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'mate',
    asignaturas: [{ id: 'mate', nombre: 'Cálculo', extra: 'ignorado', notas: [{ id: 'n1', titulo: 'Límites', contenido: 'no se comparte' }] }],
    preguntas: [{ id: 'q1', asignaturaId: 'mate', pregunta: '¿Qué es un límite?', respuesta: 'El valor al que se aproxima una función.', campoAjeno: 'ignorado' }]
  });
  assert.equal(contexto.asignaturaId, 'mate');
  assert.equal(contexto.asignaturas[0].notas[0].contenido, undefined);
  assert.equal(contexto.preguntas[0].campoAjeno, undefined);
});

test('descarta la asignatura inicial obsoleta y preserva tarjetas heredadas para migración', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'borrada', asignaturas: [{ id: 'mate', nombre: 'Cálculo' }],
    preguntas: [{ id: 'legacy', asignaturaId: null, pregunta: 'P', respuesta: 'R' }]
  });
  assert.equal(contexto.asignaturaId, null);
  assert.equal(contexto.preguntas[0].id, 'legacy');
  assert.equal(contexto.preguntas[0].asignaturaId, null);
});

test('el validador IPC solo admite acciones acotadas de tarjetas', () => {
  assert.deepEqual(normalizarAccionEstudio({ tipo: 'calificar', preguntaId: 'q1', resultado: 'bien' }), { tipo: 'calificar', preguntaId: 'q1', resultado: 'bien' });
  assert.deepEqual(normalizarAccionEstudio({ tipo: 'crear', valores: { asignaturaId: 'mate', notaId: null, pregunta: 'P', respuesta: 'R', tema: '' } }), {
    tipo: 'crear', asignaturaId: 'mate', notaId: null, tema: '', pregunta: 'P', respuesta: 'R'
  });
  assert.throws(() => normalizarAccionEstudio({ tipo: 'invoke-shell' }), /no está permitida/);
  assert.throws(() => normalizarAccionEstudio({ tipo: 'calificar', preguntaId: 'q1', resultado: 'olvidar' }), /calificación/);
});
