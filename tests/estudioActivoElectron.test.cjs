const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizarAccionEstudio, normalizarContextoEstudio, combinarContextoEstudio } = require('../electron/estudio-activo.cjs');

test('limita el contexto de mazos a asignaturas, notas y campos de tarjeta permitidos', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'mate',
    estiloControles: 'moderno', tipografia: 'academica', reducirMovimiento: true,
    asignaturas: [{ id: 'mate', nombre: 'Cálculo', extra: 'ignorado', notas: [{ id: 'n1', titulo: 'Límites', contenido: 'no se comparte' }] }],
    preguntas: [{ id: 'q1', asignaturaId: 'mate', pregunta: '¿Qué es un límite?', respuesta: 'El valor al que se aproxima una función.', pista: 'Observa los valores vecinos.', tipoEjercicio: 'aplicar', campoAjeno: 'ignorado' }],
    registrosAnuales: [{ fecha: '2026-01-03', segundos: 120 }, { fecha: 'fecha-invalida', segundos: 99 }, { fecha: '2026-01-04', segundos: -3, campoAjeno: 'ignorado' }]
  });
  assert.equal(contexto.asignaturaId, 'mate');
  assert.equal(contexto.estiloControles, 'moderno');
  assert.equal(contexto.tipografia, 'academica');
  assert.equal(contexto.reducirMovimiento, true);
  assert.equal(contexto.asignaturas[0].notas[0].contenido, undefined);
  assert.equal(contexto.preguntas[0].campoAjeno, undefined);
  assert.equal(contexto.preguntas[0].pista, 'Observa los valores vecinos.');
  assert.equal(contexto.preguntas[0].tipoEjercicio, 'aplicar');
  assert.equal(contexto.registrosAnuales, undefined, 'la ventana de tarjetas no debe recibir sesiones/minutos de estudio');
});

test('descarta la asignatura inicial obsoleta y preserva tarjetas heredadas para migración', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'borrada', asignaturas: [{ id: 'mate', nombre: 'Cálculo' }],
    preguntas: [{ id: 'legacy', asignaturaId: null, pregunta: 'P', respuesta: 'R' }]
  });
  assert.equal(contexto.asignaturaId, null);
  assert.equal(contexto.preguntas[0].id, 'legacy');
  assert.equal(contexto.preguntas[0].asignaturaId, null);
  assert.equal(contexto.estiloControles, 'clasico');
  assert.equal(contexto.tipografia, 'lato');
  assert.equal(contexto.reducirMovimiento, false);
});

test('el IPC conserva mazos de proyecto separados y valida sus vínculos de bloque', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'proyecto::p1::bloque::b1',
    asignaturas: [{ id: 'proyecto::p1::bloque::b1', nombre: 'Tesis · Capítulo 1', notas: [], tipoMazo: 'proyecto', proyectoId: 'p1', bloqueId: 'b1', contextoMazoId: 'proyecto::p1::bloque::b1', proyectoNombre: 'Tesis' }],
    preguntas: [{ id: 'q-proyecto', asignaturaId: 'proyecto::p1::bloque::b1', proyectoId: 'p1', bloqueId: 'b1', contextoMazoId: 'proyecto::p1::bloque::b1', pregunta: 'P', respuesta: 'R' }],
    historialRepasos: [{ id: 'r-proyecto', preguntaId: 'q-proyecto', asignaturaId: 'proyecto::p1::bloque::b1', proyectoId: 'p1', bloqueId: 'b1', contextoMazoId: 'proyecto::p1::bloque::b1', contextoNombre: 'Tesis · Capítulo 1', fecha: '2026-12-08', resultado: 'bien' }]
  });
  assert.equal(contexto.asignaturas[0].tipoMazo, 'proyecto');
  assert.equal(contexto.preguntas[0].bloqueId, 'b1');
  assert.equal(contexto.historialRepasos[0].proyectoId, 'p1');
  const huérfana = normalizarContextoEstudio({ asignaturas: [], preguntas: [{ id: 'q', proyectoId: 'p1', bloqueId: 'fake', asignaturaId: null, asignaturaNombre: 'Tesis', pregunta: 'P', respuesta: 'R' }] });
  assert.equal(huérfana.preguntas[0].proyectoId, null);
  assert.equal(huérfana.preguntas[0].asignaturaId, null);
  assert.match(huérfana.preguntas[0].asignaturaNombre, /Proyecto no disponible/);
});

test('preserva el semestre de cada asignatura y la clasificación de proyectos activos/archivados', () => {
  const contexto = normalizarContextoEstudio({
    asignaturas: [
      { id: 'mate', nombre: 'Matemáticas', semestreId: 's2', semestreNombre: 'Semestre 2' },
      { id: 'p-activo', nombre: 'Tesis · General', tipoMazo: 'proyecto', proyectoId: 'p1', proyectoNombre: 'Tesis', contextoMazoId: 'p-activo', proyectoArchivado: false },
      { id: 'p-archivo', nombre: 'Archivo · General', tipoMazo: 'proyecto', proyectoId: 'p2', proyectoNombre: 'Archivo', contextoMazoId: 'p-archivo', proyectoArchivado: true }
    ], preguntas: []
  });
  assert.equal(contexto.asignaturas[0].semestreId, 's2');
  assert.equal(contexto.asignaturas[0].semestreNombre, 'Semestre 2');
  assert.equal(contexto.asignaturas[1].proyectoArchivado, false);
  assert.equal(contexto.asignaturas[2].proyectoArchivado, true);
});

test('el validador IPC solo admite acciones acotadas de tarjetas', () => {
  assert.deepEqual(normalizarAccionEstudio({ tipo: 'calificar', preguntaId: 'q1', resultado: 'bien' }), { tipo: 'calificar', preguntaId: 'q1', resultado: 'bien' });
  assert.deepEqual(normalizarAccionEstudio({ tipo: 'crear', valores: { asignaturaId: 'mate', notaId: null, pregunta: 'P', respuesta: 'R', tema: '', pista: 'Pista', tipoEjercicio: 'resolver' } }), {
    tipo: 'crear', asignaturaId: 'mate', notaId: null, tema: '', pista: 'Pista', tipoEjercicio: 'resolver', pregunta: 'P', respuesta: 'R', imagenesPregunta: [], imagenesRespuesta: [], oclusionesPregunta: []
  });
  assert.throws(() => normalizarAccionEstudio({ tipo: 'crear', valores: { asignaturaId: 'mate', pregunta: 'P', respuesta: 'R', tipoEjercicio: 'otro' } }), /tipo de ejercicio/);
  assert.throws(() => normalizarAccionEstudio({ tipo: 'invoke-shell' }), /no está permitida/);
  assert.throws(() => normalizarAccionEstudio({ tipo: 'calificar', preguntaId: 'q1', resultado: 'olvidar' }), /calificación/);
});


test('al actualizar el contexto del mazo conserva el historial si un emisor lo omite', () => {
  const anterior = normalizarContextoEstudio({
    asignaturas: [{ id: 'mate', nombre: 'Cálculo' }],
    preguntas: [{ id: 'q1', asignaturaId: 'mate', pregunta: 'P', respuesta: 'R' }],
    historialRepasos: [{ id: 'r1', preguntaId: 'q1', asignaturaId: 'mate', fecha: '2026-12-08', resultado: 'bien' }]
  });
  const actualizado = combinarContextoEstudio({
    asignaturas: anterior.asignaturas,
    preguntas: anterior.preguntas
  }, anterior);
  assert.deepEqual(actualizado.historialRepasos, anterior.historialRepasos);

  const vaciadoIntencional = combinarContextoEstudio({
    asignaturas: anterior.asignaturas,
    preguntas: anterior.preguntas,
    historialRepasos: []
  }, anterior);
  assert.deepEqual(vaciadoIntencional.historialRepasos, []);
});
