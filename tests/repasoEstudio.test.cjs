const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { actualizarPreguntaEstudio, calificarPregunta, crearEventoRepaso, crearMazosProyecto, crearPreguntaEstudio, desvincularTarjetasDeProyecto, idMazoProyecto, moverTarjetasDeBloqueAlMazoGeneral, normalizarHistorialRepasos, normalizarPreguntasEstudio, obtenerPreguntasAprender, obtenerPreguntasAprenderDisponibles, obtenerPreguntasNuevas, obtenerPreguntasVencidas, resumirActividadRepasos, resumirMazoEstudio, trasladarTarjetasDeBloqueAProyecto } = cargarModulo('src/datos/repasoEstudio.js');
const { validarDatosRespaldo } = cargarModulo('src/datos/validacionRespaldo.js');
const { normalizarDatos } = cargarModulo('src/datos/normalizacion.js');
const { META_REPASOS_DIARIA_POR_MAZO, resumirCuotaRepasosDiaria } = cargarModulo('src/datos/preferenciasEstudioActivo.js');

test('crea preguntas con identidad explícita de mazo y exige pregunta y respuesta', () => {
  const item = crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Biología' }, tema: 'Célula', pista: 'Piensa en la producción de energía.', tipoEjercicio: 'explicar', pregunta: '¿Qué es una mitocondria?', respuesta: 'Orgánulo que participa en la producción de energía.' }, '2026-12-03');
  assert.equal(item.asignaturaId, 'a1');
  assert.equal(item.mazoId, 'a1');
  assert.equal(item.proximaRevision, '2026-12-03');
  assert.equal(item.pista, 'Piensa en la producción de energía.');
  assert.equal(item.tipoEjercicio, 'explicar');
  assert.equal(crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R' }).tipoEjercicio, 'recordar');
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R', pista: 'x'.repeat(1001) }), /pista supera/);
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R', tipoEjercicio: 'inventado' }), /tipo de ejercicio/);
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: '   ', respuesta: 'x' }), /pregunta y su respuesta/);
  assert.throws(() => crearPreguntaEstudio({ pregunta: 'P', respuesta: 'R' }), /Selecciona una asignatura/);
});

test('los mazos de proyecto y bloque tienen identidad aislada y conservan su relación e historial', () => {
  const [general, bloque] = crearMazosProyecto([{ id: 'proyecto-1', nombre: 'Tesis', bloques: [{ id: 'bloque-1', titulo: 'Capítulo 1' }] }]);
  assert.equal(general.id, idMazoProyecto('proyecto-1'));
  assert.equal(bloque.id, idMazoProyecto('proyecto-1', 'bloque-1'));
  assert.notEqual(general.id, bloque.id);
  const tarjeta = crearPreguntaEstudio({ asignatura: bloque, pregunta: 'P', respuesta: 'R' }, '2026-12-08');
  assert.equal(tarjeta.proyectoId, 'proyecto-1');
  assert.equal(tarjeta.bloqueId, 'bloque-1');
  assert.equal(tarjeta.contextoMazoId, bloque.id);
  const evento = crearEventoRepaso(tarjeta, 'bien', '2026-12-08');
  assert.equal(evento.proyectoId, 'proyecto-1');
  assert.equal(evento.mazoId, bloque.id);
  assert.equal(evento.bloqueId, 'bloque-1');
  assert.equal(normalizarHistorialRepasos([evento])[0].contextoMazoId, bloque.id);
  assert.equal(resumirMazoEstudio([tarjeta], bloque.id, '2026-12-08').total, 1);
  assert.equal(resumirMazoEstudio([tarjeta], general.id, '2026-12-08').total, 0);
  const desvinculado = normalizarHistorialRepasos([{ ...evento, asignaturaId: null, proyectoId: null, bloqueId: null, contextoMazoId: null, contextoNombre: 'Proyecto eliminado · Tesis' }]);
  assert.equal(desvinculado.length, 1, 'el repaso se conserva al eliminar el proyecto');

  const generalizado = moverTarjetasDeBloqueAlMazoGeneral({ preguntas: [tarjeta], historial: [evento], proyectoId: 'proyecto-1', proyectoNombre: 'Tesis', bloqueId: 'bloque-1' });
  assert.equal(generalizado.preguntas[0].asignaturaId, general.id);
  assert.equal(generalizado.preguntas[0].bloqueId, null);
  assert.equal(generalizado.historial[0].proyectoId, 'proyecto-1');
  const trasladado = trasladarTarjetasDeBloqueAProyecto({ preguntas: [tarjeta], historial: [evento], proyectoOrigenId: 'proyecto-1', proyectoDestinoId: 'proyecto-2', proyectoDestinoNombre: 'Laboratorio', bloqueId: 'bloque-1', bloqueTitulo: 'Práctica' });
  assert.equal(trasladado.preguntas[0].proyectoId, 'proyecto-2');
  assert.equal(trasladado.preguntas[0].asignaturaId, idMazoProyecto('proyecto-2', 'bloque-1'));
  assert.equal(trasladado.historial[0].proyectoId, 'proyecto-2');
  const eliminado = desvincularTarjetasDeProyecto({ preguntas: [tarjeta], historial: [evento], proyectoId: 'proyecto-1', proyectoNombre: 'Tesis' });
  assert.equal(eliminado.preguntas[0].asignaturaId, tarjeta.asignaturaId, 'se conserva el mazo para reasignarlo');
  assert.equal(eliminado.preguntas[0].proyectoId, null);
  assert.equal(eliminado.preguntas[0].bloqueId, null);
  assert.equal(eliminado.preguntas[0].contextoMazoId, tarjeta.asignaturaId);
  assert.equal(eliminado.historial[0].asignaturaId, evento.asignaturaId);
  assert.equal(eliminado.historial[0].proyectoId, null);
  assert.equal(eliminado.historial[0].contextoNombre, evento.contextoNombre);
});

test('los metadatos de archivado y finalización aparecen en todos los mazos del proyecto', () => {
  const mazos = crearMazosProyecto([{ id: 'p-archivado', nombre: 'Proyecto archivado', archivado: true, completado: true, bloques: [{ id: 'b1', titulo: 'Bloque 1' }] }]);
  assert.equal(mazos.length, 2);
  assert.ok(mazos.every(mazo => mazo.proyectoArchivado && mazo.proyectoCompletado));
});

test('la meta diaria cuenta por mazo, reinicia por fecha y nunca limita el total de repasos', () => {
  const historial = Array.from({ length: META_REPASOS_DIARIA_POR_MAZO + 1 }, (_, indice) => ({ id: `r${indice}`, asignaturaId: 'mazo-a', fecha: '2026-12-08' }));
  historial.push({ id: 'otro-mazo', asignaturaId: 'mazo-b', fecha: '2026-12-08' }, { id: 'ayer', asignaturaId: 'mazo-a', fecha: '2026-12-07' });
  assert.deepEqual(resumirCuotaRepasosDiaria(historial, 'mazo-a', '2026-12-08'), { realizados: 21, limite: 20, restantes: 0, alcanzada: true });
  assert.equal(resumirCuotaRepasosDiaria(historial, 'mazo-b', '2026-12-08').realizados, 1);
  assert.equal(resumirCuotaRepasosDiaria(historial, 'mazo-a', '2026-12-09').realizados, 0);
});

test('nuevas hoy solo considera tarjetas completas sin intentos y las ordena por antigüedad', () => {
  const nuevas = obtenerPreguntasNuevas([
    { id: 'incompleta', intentos: 0, pregunta: 'Pregunta', respuesta: '  ' },
    { id: 'antigua', intentos: 0, pregunta: 'Pregunta 1', respuesta: 'Respuesta 1', creadaEn: 10 },
    { id: 'ya-repasada', intentos: 1, pregunta: 'Pregunta 2', respuesta: 'Respuesta 2', creadaEn: 1 },
    { id: 'reciente', intentos: 0, pregunta: 'Pregunta 3', respuesta: 'Respuesta 3', creadaEn: 20 }
  ]);
  assert.deepEqual(nuevas.map(item => item.id), ['antigua', 'reciente']);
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

test('resume todo el año por asignatura, cuenta varias tarjetas diarias una vez en rachas y filtra el año seleccionado', () => {
  const historial = [
    { id: '1', preguntaId: 'q1', asignaturaId: 'a1', fecha: '2026-01-01', resultado: 'bien' },
    { id: '2', preguntaId: 'q2', asignaturaId: 'a1', fecha: '2026-01-02', resultado: 'facil' },
    { id: '3', preguntaId: 'q3', asignaturaId: 'a1', fecha: '2026-06-03', resultado: 'dificil' },
    { id: '4', preguntaId: 'q4', asignaturaId: 'a1', fecha: '2026-12-30', resultado: 'bien' },
    { id: '5', preguntaId: 'q5', asignaturaId: 'a1', fecha: '2026-12-30', resultado: 'facil' },
    { id: '6', preguntaId: 'q6', asignaturaId: 'a2', fecha: '2026-12-31', resultado: 'bien' },
    { id: '7', preguntaId: 'q7', asignaturaId: 'a1', fecha: '2025-12-31', resultado: 'bien' }
  ];
  const resumen = resumirActividadRepasos(historial, 'a1', 2026);
  assert.equal(resumen.eventos.length, 5);
  assert.equal(resumen.diasActivos, 4);
  assert.equal(resumen.mejorRacha, 2);
  assert.equal(resumirActividadRepasos(historial, 'a1', 2025).eventos.length, 1);
  assert.equal(resumirActividadRepasos([], 'a1', 2026).diasActivos, 0);
});

test('editar pregunta valida campos pero conserva el historial y la programación de repasos', () => {
  const base = calificarPregunta(crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Biología' }, pregunta: 'Vieja', respuesta: 'R', tema: 'T1' }, '2026-12-03'), 'bien', '2026-12-03');
  const editada = actualizarPreguntaEstudio(base, { asignatura: { id: 'a2', nombre: 'Historia', notas: [{ id: 'n2' }] }, nota: { id: 'n2', titulo: 'Unidad 2' }, tema: 'T2', pregunta: 'Nueva', respuesta: 'Nueva respuesta' });
  assert.equal(editada.id, base.id);
  assert.equal(editada.pregunta, 'Nueva');
  assert.equal(editada.asignaturaId, 'a2');
  assert.equal(editada.notaId, 'n2');
  assert.equal(editada.pista, '');
  assert.equal(editada.tipoEjercicio, 'recordar');
  assert.equal(editada.intentos, base.intentos);
  assert.equal(editada.proximaRevision, base.proximaRevision);
  assert.throws(() => actualizarPreguntaEstudio(base, { asignatura: { id: 'a2' }, pregunta: 'Nueva', respuesta: ' ' }), /pregunta y su respuesta/);
});

test('la cola incluye solo preguntas válidas vencidas y normaliza datos heredados', () => {
  const datos = normalizarPreguntasEstudio([
    { id: 'vieja', asignaturaId: 'a1', pregunta: ' P ', respuesta: ' R ', proximaRevision: '2026-12-02', intentos: 2 },
    { id: 'futura', asignaturaId: 'a1', pregunta: 'F', respuesta: 'R', proximaRevision: '2026-12-04' },
    { id: 'nueva-vencida', asignaturaId: 'a1', pregunta: 'N', respuesta: 'R', proximaRevision: '2026-12-01', intentos: 0 },
    { id: 'sin-respuesta', asignaturaId: 'a1', pregunta: 'S', respuesta: '', proximaRevision: '2026-12-01' },
    { id: 'huérfana', pregunta: 'H', respuesta: 'R', proximaRevision: '2026-12-01' }
  ]);
  assert.deepEqual(obtenerPreguntasVencidas(datos, '2026-12-03').map(item => item.id), ['vieja']);
  assert.equal(datos[4].asignaturaId, null, 'la tarjeta heredada se conserva para migración');
  assert.equal(datos[0].pregunta, 'P');
  assert.equal(datos[0].intentos, 2);
  assert.equal(datos[2].intentos, 0, 'una tarjeta sin intentos permanece nueva aunque su fecha esté en el pasado');
});

test('los respaldos validan la forma y límites de las tarjetas de repaso', () => {
  assert.doesNotThrow(() => validarDatosRespaldo({ preguntasEstudio: [{ id: 'q', asignaturaId: 'a1', pregunta: 'P', respuesta: 'R' }] }));
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: ' ', respuesta: 'R' }] }), /enunciado vacío/);
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: 'P', respuesta: 'R'.repeat(20001) }] }), /respuesta vacía o demasiado larga/);
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: 'P', respuesta: 'R', pista: 'x'.repeat(1001) }] }), /pista.*no es válida/);
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: 'P', respuesta: 'R', tipoEjercicio: 'otro' }] }), /tipo de ejercicio.*no es válido/);
  assert.doesNotThrow(() => validarDatosRespaldo({ preguntasEstudio: [{ id: 'q', mazoId: 'm1', pregunta: 'P', respuesta: 'R' }], historialRepasosEstudio: [{ id: 'r', preguntaId: 'q', mazoId: 'm1', fecha: '2026-12-11', resultado: 'bien' }] }));
  assert.throws(() => validarDatosRespaldo({ preguntasEstudio: [{ pregunta: 'P', respuesta: 'R', mazoId: 'm1', asignaturaId: 'm2' }] }), /identificadores de mazo incompatibles/);
});

test('la normalización general conserva pistas, tipo de ejercicio y progreso al restaurar un respaldo', () => {
  const guardado = normalizarDatos({ preguntasEstudio: [{ id: 'q1', asignaturaId: 'a1', pregunta: 'Pregunta', respuesta: 'Respuesta', pista: 'Pista', tipoEjercicio: 'comparar', intentos: 4, proximaRevision: '2027-01-01' }] });
  assert.equal(guardado.preguntasEstudio.length, 1);
  assert.equal(guardado.preguntasEstudio[0].id, 'q1');
  assert.equal(guardado.preguntasEstudio[0].intentos, 4);
  assert.equal(guardado.preguntasEstudio[0].proximaRevision, '2027-01-01');
  assert.equal(guardado.preguntasEstudio[0].pista, 'Pista');
  assert.equal(guardado.preguntasEstudio[0].tipoEjercicio, 'comparar');
  assert.equal(guardado.preguntasEstudio[0].mazoId, 'a1', 'un respaldo legado migra asignaturaId a la identidad de mazo');
});

test('la migración completa mazos ausentes o parciales, repara referencias y conserva nombres e IDs únicos', () => {
  const materia = { id: 'materia-antigua', nombre: 'Física' };
  const proyecto = { id: 'proyecto-antiguo', nombre: 'Laboratorio' };
  const tarjetaMateria = { id: 'q-materia', asignaturaId: materia.id, pregunta: 'P', respuesta: 'R', intentos: 3, intervaloDias: 9, imagenesPregunta: [] };
  const tarjetaProyecto = { id: 'q-proyecto', asignaturaId: proyecto.id, proyectoId: proyecto.id, pregunta: 'P2', respuesta: 'R2', intentos: 2 };
  const historial = [{ id: 'r-proyecto', preguntaId: tarjetaProyecto.id, asignaturaId: proyecto.id, proyectoId: proyecto.id, contextoNombre: 'Laboratorio', fecha: '2026-12-11', resultado: 'bien' }];

  for (const mazosEstudio of [undefined, [], [{ id: 'otro-mazo', nombre: 'Mismo nombre', vinculoTipo: null, vinculoId: null }]]) {
    const migrado = normalizarDatos({
      semestres: [{ id: 's1', nombre: 'Semestre 1', asignaturas: [materia] }],
      proyectos: [proyecto], preguntasEstudio: [tarjetaMateria, tarjetaProyecto], historialRepasosEstudio: historial,
    ...(mazosEstudio === undefined ? {} : { mazosEstudio: mazosEstudio.map(mazo => ({ ...mazo, nombre: 'Física' })) })
    });
    assert.equal(migrado.preguntasEstudio[0].mazoId, migrado.preguntasEstudio[0].asignaturaId);
    assert.notEqual(migrado.preguntasEstudio[0].mazoId, materia.id);
    assert.equal(migrado.preguntasEstudio[0].intentos, 3);
    assert.equal(migrado.preguntasEstudio[0].intervaloDias, 9);
    assert.equal(migrado.preguntasEstudio[1].mazoId, migrado.mazosEstudio.find(mazo => mazo.vinculoTipo === 'proyecto')?.id);
    assert.equal(migrado.historialRepasosEstudio[0].mazoId, migrado.preguntasEstudio[1].mazoId);
    assert.equal(new Set(migrado.mazosEstudio.map(mazo => mazo.id)).size, migrado.mazosEstudio.length);
    if (mazosEstudio?.length) assert.equal(new Set(migrado.mazosEstudio.map(mazo => mazo.nombre)).size < migrado.mazosEstudio.length, true, 'nombres iguales no colisionan ni sustituyen IDs');
  }

  const referenciaRota = normalizarDatos({
    proyectos: [], mazosEstudio: [{ id: 'mazo-conservado', nombre: 'Física', vinculoTipo: 'proyecto', vinculoId: 'eliminado' }],
    preguntasEstudio: [{ ...tarjetaMateria, mazoId: 'mazo-conservado', asignaturaId: 'mazo-conservado' }]
  });
  assert.equal(referenciaRota.mazosEstudio[0].vinculoTipo, null);
  assert.equal(referenciaRota.preguntasEstudio[0].mazoId, 'mazo-conservado');

  const alLimite = normalizarDatos({ mazosEstudio: Array.from({ length: 5000 }, (_, i) => ({ id: `m${i}`, nombre: i === 4999 ? 'Último' : `Mazo ${i}` })) });
  assert.equal(alLimite.mazosEstudio.length, 5000);
  assert.equal(alLimite.mazosEstudio[4999].nombre, 'Último');
});

test('los IDs repetidos de mazo se deduplican sin reemplazar el primer nombre', () => {
  const mazos = normalizarDatos({ mazosEstudio: [{ id: 'm1', nombre: 'Original' }, { id: 'm1', nombre: 'Duplicado' }] }).mazosEstudio;
  assert.deepEqual(mazos.map(item => [item.id, item.nombre]), [['m1', 'Original']]);
});

test('una pregunta requiere asignatura y una nota debe pertenecer a esa asignatura', () => {
  assert.throws(() => crearPreguntaEstudio({ pregunta: 'P', respuesta: 'R' }), /Selecciona una asignatura/);
  assert.throws(() => crearPreguntaEstudio({ asignatura: { id: 'a1', notas: [] }, nota: { id: 'n2' }, pregunta: 'P', respuesta: 'R' }), /pertenecer a la asignatura/);
});

test('el resumen y la cola del repaso se limitan al mazo seleccionado', () => {
  const propias = [
    { id: 'a-nueva', asignaturaId: 'a1', pregunta: 'P1', respuesta: 'R1', proximaRevision: '2026-12-07', intentos: 0 },
    { id: 'a-vencida', asignaturaId: 'a1', pregunta: 'P2', respuesta: 'R2', proximaRevision: '2026-12-06', intentos: 2 }
  ];
  const ajena = { id: 'b-vencida', asignaturaId: 'a2', pregunta: 'P3', respuesta: 'R3', proximaRevision: '2026-12-01', intentos: 3 };
  const resumen = resumirMazoEstudio([...propias, ajena], 'a1', '2026-12-07');
  assert.equal(resumen.total, 2);
  assert.equal(resumen.nuevas, 1);
  assert.deepEqual(resumen.vencidas.map(item => item.id), ['a-vencida']);
  assert.equal(resumen.programadas, 0);
});

test('las tarjetas nuevas no se cuentan también como vencidas el día de su creación', () => {
  const nueva = { id: 'nueva', asignaturaId: 'a1', pregunta: 'P', respuesta: 'R', proximaRevision: '2026-12-07', intentos: 0 };
  const resumen = resumirMazoEstudio([nueva], 'a1', '2026-12-07');
  assert.equal(resumen.nuevas, 1);
  assert.equal(resumen.vencidas.length, 0);
});

test('No la recordé crea una fase intradía contada como Aprender y disponible tras diez minutos', () => {
  const inicial = crearPreguntaEstudio({ asignatura: { id: 'a1', nombre: 'Física' }, pregunta: 'P', respuesta: 'R' });
  const aprendizaje = calificarPregunta(inicial, 'otra_vez');
  assert.equal(obtenerPreguntasAprender([aprendizaje]).length, 1);
  assert.equal(obtenerPreguntasAprenderDisponibles([aprendizaje], aprendizaje.aprendizajeHasta - 1).length, 0);
  assert.equal(obtenerPreguntasAprenderDisponibles([aprendizaje], aprendizaje.aprendizajeHasta).length, 1);
  assert.equal(obtenerPreguntasVencidas([aprendizaje]).length, 0);
  assert.equal(resumirMazoEstudio([aprendizaje], 'a1').aprender.length, 1);
});

test('una tarjeta en aprendizaje no desaparece al cambiar de día', () => {
  const inicial = crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R' });
  const atrasada = { ...calificarPregunta(inicial, 'otra_vez'), aprendizajeHasta: Date.now() - 3 * 86400000 };
  assert.equal(obtenerPreguntasAprender([atrasada]).length, 1);
  assert.equal(obtenerPreguntasAprenderDisponibles([atrasada]).length, 1);
  const antesDeMedianoche = new Date(2026, 11, 10, 23, 58).getTime();
  const cruzaDeDia = { ...atrasada, aprendizajeHasta: new Date(2026, 11, 11, 0, 5).getTime() };
  assert.equal(obtenerPreguntasAprender([cruzaDeDia]).length, 1);
  assert.equal(obtenerPreguntasAprenderDisponibles([cruzaDeDia], antesDeMedianoche).length, 0);
});

test('tras un fallo no se recupera el intervalo anterior', () => {
  const madura = { ...crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R' }), intentos: 5, repeticiones: 5, intervaloDias: 100 };
  const fallada = calificarPregunta(madura, 'otra_vez', '2026-12-10');
  assert.equal(fallada.intervaloDias, 0);
  for (const [resultado, dias] of [['dificil', 1], ['bien', 1], ['facil', 3]]) {
    assert.equal(calificarPregunta(fallada, resultado, '2026-12-10').intervaloDias, dias);
    // Perfil guardado antes de la corrección: conserva el intervalo viejo.
    assert.equal(calificarPregunta({ ...fallada, intervaloDias: 100 }, resultado, '2026-12-10').intervaloDias, dias);
  }
});

test('«Difícil» repetido avanza al menos un día cada vez', () => {
  let tarjeta = crearPreguntaEstudio({ asignatura: { id: 'a1' }, pregunta: 'P', respuesta: 'R' });
  const intervalos = [];
  for (let i = 0; i < 6; i += 1) {
    tarjeta = calificarPregunta(tarjeta, 'dificil', '2026-12-10');
    intervalos.push(tarjeta.intervaloDias);
  }
  assert.deepEqual(intervalos, [1, 2, 3, 4, 5, 6]);
});

test('posponer aparta la tarjeta hasta mañana sin contar un intento', () => {
  const { posponerPregunta, obtenerPreguntasNuevas } = require('./cargarModulo.cjs').cargarModulo('src/datos/repasoEstudio.js');
  const nueva = { id: 'a', pregunta: '¿A?', respuesta: 'a', intentos: 0, proximaRevision: '2026-12-31', aprendizajeHasta: 5 };
  const pospuesta = posponerPregunta(nueva, '2026-12-31');
  assert.equal(pospuesta.proximaRevision, '2027-01-01');
  assert.equal(pospuesta.intentos, 0);
  assert.equal('aprendizajeHasta' in pospuesta, false);
  assert.equal(obtenerPreguntasNuevas([pospuesta], '2026-12-31').length, 0);
  assert.equal(obtenerPreguntasNuevas([pospuesta], '2027-01-01').length, 1);
});
