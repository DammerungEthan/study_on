const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { tituloLibre, soltarNotasBorradas, reunirTitulosDeNotas, moverNota, enviarAPapelera, restaurarDeCarpeta, crearTarjetaDesdeNota } = cargarModulo('src/datos/apuntes.js');
const { normalizarDatos } = cargarModulo('src/datos/normalizacion.js');

const notas = [{ id: 'a', carpetaId: null }, { id: 'b', carpetaId: null }, { id: 'c', carpetaId: 'f' }];
const orden = lista => lista.map(nota => `${nota.id}:${nota.carpetaId || '-'}`);

test('mover una nota reordena, la cambia de carpeta y no toca la lista original', () => {
  assert.deepEqual(orden(moverNota(notas, 'a', 'carpetaId', null, 'b')), ['b:-', 'a:-', 'c:f']);
  assert.deepEqual(orden(moverNota(notas, 'b', 'carpetaId', null, 'a')), ['b:-', 'a:-', 'c:f']);
  assert.deepEqual(orden(moverNota(notas, 'a', 'carpetaId', 'f', 'c')), ['b:-', 'a:f', 'c:f']);
  assert.deepEqual(orden(moverNota(notas, 'c', 'carpetaId', null)), ['a:-', 'b:-', 'c:-']);
  assert.equal(moverNota(notas, 'x', 'carpetaId', null), notas);
  assert.deepEqual(orden(notas), ['a:-', 'b:-', 'c:f']);
});

test('cambiar de bloque desvincula la carpeta antigua del proyecto', () => {
  const [movida] = moverNota([{ id: 'n', bloqueId: null, carpetaId: 'vieja' }], 'n', 'bloqueId', 'b1');
  assert.deepEqual(movida, { id: 'n', bloqueId: 'b1', carpetaId: null });
});

test('la papelera de una materia conserva la nota y la restaura a su carpeta si aún existe', () => {
  const materia = { notas, carpetas: [{ id: 'f' }] };
  const borrada = enviarAPapelera(materia, 'c', 10);
  assert.equal(borrada.notas.length, 2);
  assert.equal(borrada.notasEliminadas[0].eliminadaEn, 10);
  assert.equal(restaurarDeCarpeta(borrada, 'c').notas.at(-1).carpetaId, 'f');
  assert.equal(restaurarDeCarpeta({ ...borrada, carpetas: [] }, 'c').notas.at(-1).carpetaId, null);
  assert.equal(materia.notas.length, 3);
});

test('normalizar conserva la papelera de la materia', () => {
  const datos = normalizarDatos({ semestres: [{ nombre: 'S', asignaturas: [{ id: 'm', nombre: 'M', notasEliminadas: [{ id: 'n', titulo: 'T', eliminadaEn: 5, contenido: 'x' }] }] }] });
  assert.deepEqual(datos.semestres[0].asignaturas[0].notasEliminadas, [{ id: 'n', titulo: 'T', carpetaId: null, eliminadaEn: 5 }]);
});

test('crear tarjeta desde un apunte usa el mazo vinculado o crea uno', () => {
  const datos = { semestres: [{ asignaturas: [{ id: 'm', notas: [{ id: 'n', titulo: 'Derivadas' }] }] }], mazosEstudio: [], preguntasEstudio: [] };
  const origen = { tipo: 'asignatura', propietarioId: 'm', nombre: 'Cálculo', notaId: 'n', pregunta: '¿Qué es?', respuesta: 'Una razón de cambio' };
  const primero = crearTarjetaDesdeNota(datos, origen, '2026-12-29');
  assert.equal(primero.mazo, 'Cálculo');
  assert.equal(primero.datos.mazosEstudio.length, 1);
  const [tarjeta] = primero.datos.preguntasEstudio;
  assert.equal(tarjeta.mazoId, primero.datos.mazosEstudio[0].id);
  assert.equal(tarjeta.notaId, 'n');
  assert.equal(tarjeta.notaTitulo, 'Derivadas');
  const segundo = crearTarjetaDesdeNota(primero.datos, origen, '2026-12-29');
  assert.equal(segundo.datos.mazosEstudio.length, 1);
  assert.equal(segundo.datos.preguntasEstudio.length, 2);
  assert.equal(datos.preguntasEstudio.length, 0);
  assert.throws(() => crearTarjetaDesdeNota(datos, { ...origen, respuesta: ' ' }, '2026-12-29'));
});

test('las tarjetas de un proyecto también recuerdan su nota', () => {
  const origen = { proyectos: [{ id: 'p', notas: [{ id: 'n', titulo: 'Ideas' }] }], preguntasEstudio: [] };
  const { datos } = crearTarjetaDesdeNota(origen, { tipo: 'proyecto', propietarioId: 'p', nombre: 'Informe', notaId: 'n', pregunta: 'P', respuesta: 'R' }, '2026-12-29');
  assert.equal(datos.preguntasEstudio[0].proyectoId, 'p');
  assert.equal(datos.preguntasEstudio[0].notaId, 'n');
});

test('las tarjetas sueltan las notas borradas para siempre y conservan las de la papelera', () => {
  const titulos = reunirTitulosDeNotas([{ asignaturas: [{ notasEliminadas: [{ id: 'papelera', titulo: 'T' }] }] }], []);
  const tarjetas = [{ notaId: 'papelera' }, { notaId: 'borrada' }, { notaId: null }];
  assert.deepEqual(soltarNotasBorradas(tarjetas, titulos).map(item => item.notaId), ['papelera', null, null]);
  assert.equal(tarjetas[1].notaId, 'borrada');
});

test('un nombre repetido recibe un número sin pasarse de 80 caracteres', () => {
  assert.equal(tituloLibre('Ideas', []), 'Ideas');
  assert.equal(tituloLibre('Ideas', [{ titulo: 'ideas' }, { titulo: 'Ideas (2)' }]), 'Ideas (3)');
  const largo = 'a'.repeat(80);
  assert.equal(tituloLibre(largo, [{ titulo: largo }]).length, 80);
});
