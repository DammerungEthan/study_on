const test = require('node:test');
const assert = require('node:assert/strict');
const { guardarGruposMazosAbiertos, guardarMetaDiariaMazo, guardarSesionRepaso, leerGruposMazosAbiertos, leerMetaDiariaMazo, leerSesionRepaso, MAX_META_REPASOS_DIARIA, MIN_META_REPASOS_DIARIA, avanzarSesionRepaso, normalizarGruposMazosAbiertos, restaurarSesionRepaso } = require('../src/datos/preferenciasEstudioActivo.js');

test('guarda y restaura los grupos expandidos entre cierres de Estudio activo', () => {
  const mapa = new Map();
  const almacenamiento = { getItem: clave => mapa.get(clave) ?? null, setItem: (clave, valor) => mapa.set(clave, valor) };
  const estado = { universidad: true, 'semestre:s1': true, 'semestre:s2': false, 'proyectos-archivados': true };
  assert.equal(guardarGruposMazosAbiertos(estado, almacenamiento), true);
  assert.deepEqual(leerGruposMazosAbiertos(almacenamiento), estado);
});

test('ignora estado dañado y entradas inválidas de expansión', () => {
  const almacenamiento = { getItem: () => '{inválido' };
  assert.deepEqual(leerGruposMazosAbiertos(almacenamiento), {});
  assert.deepEqual(normalizarGruposMazosAbiertos({ bueno: true, falso: 'sí', '': true, [':'.repeat(181)]: false }), { bueno: true });
});

test('la sesión del modal se conserva por mazo y se reanuda solo con tarjetas pendientes', () => {
  const mapa = new Map();
  const almacenamiento = { getItem: clave => mapa.get(clave) ?? null, setItem: (clave, valor) => mapa.set(clave, valor) };
  const sesion = { cola: ['c2', 'c3'], total: 3, completadas: 1, intentosPorId: { c2: 1, c3: 0 }, modo: 'repaso' };
  assert.equal(guardarSesionRepaso('mazo-a', sesion, almacenamiento), true);
  assert.equal(guardarSesionRepaso('mazo-b', { cola: ['b1'], total: 1, completadas: 0 }, almacenamiento), true);
  assert.deepEqual(leerSesionRepaso('mazo-a', almacenamiento), sesion);
  assert.deepEqual(leerSesionRepaso('mazo-b', almacenamiento), { cola: ['b1'], total: 1, completadas: 0, intentosPorId: {}, modo: 'diario' });
  assert.equal(guardarSesionRepaso('mazo-a', null, almacenamiento), true);
  assert.equal(leerSesionRepaso('mazo-a', almacenamiento), null);
  assert.deepEqual(leerSesionRepaso('mazo-b', almacenamiento), { cola: ['b1'], total: 1, completadas: 0, intentosPorId: {}, modo: 'diario' });
});

test('ignora sesiones dañadas, colas vacías y limita valores restaurados', () => {
  const almacenamiento = { getItem: () => JSON.stringify({ 'mazo-a': { cola: [], total: 4, completadas: 4 }, 'mazo-b': { cola: ['x', 'x', 2], total: 1, completadas: 5 } }) };
  assert.equal(leerSesionRepaso('mazo-a', almacenamiento), null);
  assert.deepEqual(leerSesionRepaso('mazo-b', almacenamiento), { cola: ['x'], total: 1, completadas: 0, intentosPorId: {}, modo: 'diario' });
  assert.equal(leerSesionRepaso('mazo-a', { getItem: () => 'roto' }), null);
});

test('reanudar omite la tarjeta ya calificada antes de un cierre inesperado', () => {
  const sesion = { cola: ['ya-calificada', 'pendiente'], total: 3, completadas: 0, intentosPorId: { 'ya-calificada': 1, pendiente: 0 }, modo: 'repaso' };
  const restaurada = restaurarSesionRepaso(sesion, [{ id: 'ya-calificada', intentos: 2 }, { id: 'pendiente', intentos: 0 }]);
  assert.deepEqual(restaurada, { cola: ['pendiente'], total: 3, completadas: 1, intentosPorId: { pendiente: 0 }, modo: 'repaso' });
  assert.equal(restaurarSesionRepaso(sesion, []), null);
});

test('la meta diaria se guarda de forma independiente por asignatura o proyecto', () => {
  const mapa = new Map();
  const almacenamiento = { getItem: clave => mapa.get(clave) ?? null, setItem: (clave, valor) => mapa.set(clave, valor) };
  assert.equal(leerMetaDiariaMazo('asignatura:1', almacenamiento), 20);
  assert.equal(guardarMetaDiariaMazo('asignatura:1', 35, almacenamiento), true);
  assert.equal(guardarMetaDiariaMazo('proyecto:1', 8, almacenamiento), true);
  assert.equal(leerMetaDiariaMazo('asignatura:1', almacenamiento), 35);
  assert.equal(leerMetaDiariaMazo('proyecto:1', almacenamiento), 8);
  assert.equal(leerMetaDiariaMazo('asignatura:2', almacenamiento), 20);
});

test('valida límites enteros de la meta y recupera preferencias dañadas', () => {
  const mapa = new Map();
  const almacenamiento = { getItem: clave => mapa.get(clave) ?? null, setItem: (clave, valor) => mapa.set(clave, valor) };
  assert.equal(guardarMetaDiariaMazo('mazo', MIN_META_REPASOS_DIARIA, almacenamiento), true);
  assert.equal(guardarMetaDiariaMazo('mazo', MAX_META_REPASOS_DIARIA, almacenamiento), true);
  for (const meta of [0, -1, 1.5, MAX_META_REPASOS_DIARIA + 1, '10', NaN]) assert.equal(guardarMetaDiariaMazo('mazo', meta, almacenamiento), false);
  mapa.set('study-on:estudio-activo:metas-diarias:v1', '{roto');
  assert.equal(leerMetaDiariaMazo('mazo', almacenamiento), 20);
  assert.equal(guardarMetaDiariaMazo('mazo', 10, { getItem: () => null, setItem: () => { throw new Error('sin espacio'); } }), false);
});

test('una tarjeta fallada vuelve al final de la sesión y sobrevive a reanudarla', () => {
  const sesion = { cola: ['a', 'b'], total: 2, completadas: 0, intentosPorId: { a: 0, b: 0 }, modo: 'diario' };
  const fallada = avanzarSesionRepaso(sesion, 'a', 'otra_vez', 0);
  assert.deepEqual(fallada.cola, ['b', 'a']);
  assert.equal(fallada.completadas, 0);
  assert.deepEqual(restaurarSesionRepaso(fallada, [{ id: 'a', intentos: 1 }, { id: 'b', intentos: 0 }]).cola, ['b', 'a']);
  const sola = avanzarSesionRepaso(fallada, 'b', 'bien', 0);
  assert.deepEqual(sola.cola, ['a']);
  assert.deepEqual(avanzarSesionRepaso(sola, 'a', 'otra_vez', 1).cola, ['a']);
  assert.equal(avanzarSesionRepaso(sola, 'a', 'bien', 1), null);
});
