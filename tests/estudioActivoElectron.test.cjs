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
  assert.equal(contexto.preguntas[0].mazoId, 'mate');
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

test('la identidad explícita mazoId es canónica en IPC y sigue aceptando datos heredados', () => {
  const contexto = normalizarContextoEstudio({
    asignaturas: [{ id: 'm1', nombre: 'Mazo personal', tipoMazo: 'personal', notas: [] }],
    preguntas: [{ id: 'q1', mazoId: 'm1', pregunta: 'P', respuesta: 'R' }],
    historialRepasos: [{ id: 'r1', preguntaId: 'q1', mazoId: 'm1', fecha: '2026-12-11', resultado: 'bien' }]
  });
  assert.equal(contexto.preguntas[0].mazoId, 'm1');
  assert.equal(contexto.preguntas[0].asignaturaId, 'm1', 'alias emitido mientras se mantiene compatibilidad');
  assert.equal(contexto.historialRepasos[0].mazoId, 'm1');
  assert.throws(() => normalizarContextoEstudio({ asignaturas: [], preguntas: [{ id: 'q', mazoId: 'm1', asignaturaId: 'm2', pregunta: 'P', respuesta: 'R' }] }), /incompatibles/);
});

test('el IPC conserva tarjetas de mazos personales vinculados, reasignados o sin vínculo', () => {
  const contexto = normalizarContextoEstudio({
    asignaturaId: 'mazo-proyecto',
    proyectos: [{ id: 'p1', nombre: 'Tesis' }, { id: 'p2', nombre: 'Laboratorio' }],
    asignaturas: [
      { id: 'mazo-proyecto', nombre: 'Física · Tarjetas', notas: [], tipoMazo: 'personal', vinculoTipo: 'proyecto', vinculoId: 'p1' },
      { id: 'mazo-reasignado', nombre: 'Reasignado', notas: [], tipoMazo: 'personal', vinculoTipo: 'proyecto', vinculoId: 'p2' },
      { id: 'mazo-libre', nombre: 'Sin vínculo', notas: [], tipoMazo: 'personal', vinculoTipo: null, vinculoId: null },
      { id: 'mazo-proyecto-borrado', nombre: 'Proyecto eliminado', notas: [], tipoMazo: 'personal', vinculoTipo: 'proyecto', vinculoId: 'p-borrado' }
    ],
    preguntas: [
      { id: 'q-proyecto', asignaturaId: 'mazo-proyecto', proyectoId: 'p1', contextoMazoId: 'mazo-proyecto', pregunta: 'P', respuesta: 'R' },
      { id: 'q-reasignado', asignaturaId: 'mazo-reasignado', proyectoId: 'p1', contextoMazoId: 'mazo-reasignado', pregunta: 'P2', respuesta: 'R2' },
      { id: 'q-libre', asignaturaId: 'mazo-libre', proyectoId: null, contextoMazoId: 'mazo-libre', pregunta: 'P3', respuesta: 'R3' },
      { id: 'q-proyecto-borrado', asignaturaId: 'mazo-proyecto-borrado', proyectoId: 'p-borrado', contextoMazoId: 'mazo-proyecto-borrado', pregunta: 'P4', respuesta: 'R4' },
      { id: 'q-huerfano', asignaturaId: 'mazo-borrado', proyectoId: 'p1', pregunta: 'P5', respuesta: 'R5', asignaturaNombre: 'Mazo anterior' }
    ],
    historialRepasos: [{ id: 'r-proyecto', preguntaId: 'q-proyecto', asignaturaId: 'mazo-proyecto', proyectoId: 'p1', contextoMazoId: 'mazo-proyecto', contextoNombre: 'Física · Tarjetas', fecha: '2026-12-08', resultado: 'bien' }]
  });
  assert.equal(contexto.asignaturas[0].tipoMazo, 'personal');
  assert.equal(contexto.asignaturas[0].vinculoTipo, 'proyecto');
  assert.equal(contexto.preguntas[0].asignaturaId, 'mazo-proyecto');
  assert.equal(contexto.preguntas[0].mazoId, 'mazo-proyecto');
  assert.equal(contexto.preguntas[0].proyectoId, 'p1');
  assert.equal(contexto.preguntas[0].contextoMazoId, 'mazo-proyecto');
  assert.equal(contexto.preguntas[1].asignaturaId, 'mazo-reasignado');
  assert.equal(contexto.preguntas[1].proyectoId, 'p2', 'la tarjeta sigue en el mazo y hereda el vínculo reasignado');
  assert.equal(contexto.preguntas[2].asignaturaId, 'mazo-libre');
  assert.equal(contexto.preguntas[2].proyectoId, null);
  assert.equal(contexto.preguntas[2].contextoMazoId, 'mazo-libre');
  assert.equal(contexto.asignaturas[3].vinculoTipo, null, 'un vínculo a un proyecto eliminado se libera');
  assert.equal(contexto.preguntas[3].asignaturaId, 'mazo-proyecto-borrado');
  assert.equal(contexto.preguntas[3].proyectoId, null);
  assert.equal(contexto.preguntas[3].contextoMazoId, 'mazo-proyecto-borrado');
  assert.equal(contexto.preguntas[4].asignaturaId, null, 'solo se marca huérfana cuando el mazo ya no existe');
  assert.match(contexto.preguntas[4].asignaturaNombre, /Proyecto no disponible/);
  assert.equal(contexto.historialRepasos[0].proyectoId, 'p1');
  assert.equal(contexto.historialRepasos[0].mazoId, 'mazo-proyecto');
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
    tipo: 'crear', mazoId: 'mate', asignaturaId: 'mate', notaId: null, tema: '', pista: 'Pista', tipoEjercicio: 'resolver', pregunta: 'P', respuesta: 'R', imagenesPregunta: [], imagenesRespuesta: [], oclusionesPregunta: []
  });
  assert.equal(normalizarAccionEstudio({ tipo: 'crear', valores: { mazoId: 'personal-1', pregunta: 'P', respuesta: 'R' } }).mazoId, 'personal-1');
  assert.throws(() => normalizarAccionEstudio({ tipo: 'crear', valores: { mazoId: 'm1', asignaturaId: 'm2', pregunta: 'P', respuesta: 'R' } }), /incompatibles/);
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

test('la ventana de mazos conserva las tarjetas en aprendizaje', () => {
  const contexto = normalizarContextoEstudio({ asignaturas: [{ id: 'm1', nombre: 'Mazo' }], preguntas: [{ id: 'p1', mazoId: 'm1', pregunta: '¿?', respuesta: 'Sí', intentos: 1, aprendizajeHasta: 1800000000000 }] });
  assert.equal(contexto.preguntas[0].aprendizajeHasta, 1800000000000);
});

test('la ventana de mazos solo pide deshacer: no envía el estado de la tarjeta', () => {
  assert.deepEqual(normalizarAccionEstudio({ tipo: 'deshacer', preguntaId: 'p1', intentos: 99 }), { tipo: 'deshacer', preguntaId: 'p1' });
});

test('deshacer restaura la tarjeta y su historial, y no pisa cambios posteriores', async () => {
  const { deshacerCalificacion } = await require('./cargarModulo.cjs').cargarModulo('src/datos/repasoEstudio.js');
  const antes = { id: 'p1', intentos: 0 };
  const despues = { id: 'p1', intentos: 1 };
  const datos = { preguntasEstudio: [despues], historialRepasosEstudio: [{ id: 'e0' }, { id: 'e1' }] };
  const ultima = { preguntaId: 'p1', antes, despues, eventoId: 'e1' };
  const restaurado = deshacerCalificacion(datos, ultima, 'p1');
  assert.deepEqual(restaurado.preguntasEstudio, [antes]);
  assert.deepEqual(restaurado.historialRepasosEstudio, [{ id: 'e0' }]);
  assert.throws(() => deshacerCalificacion({ ...datos, preguntasEstudio: [{ id: 'p1', intentos: 2 }] }, ultima, 'p1'));
  assert.throws(() => deshacerCalificacion(datos, null, 'p1'));
});
