const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const calendario = cargarModulo('src/datos/eventosCalendario.js');

const crearId = (() => { let n = 0; return () => `id-${++n}`; })();
const eventoBase = (cambios = {}) => ({
  titulo: 'Estudiar historia', fecha: '2028-01-31', horaInicio: '09:00', horaFin: '10:00',
  frecuenciaRepeticion: 'nunca', cantidadRepeticiones: 1,
  color: calendario.COLOR_EVENTO_PREDETERMINADO, ...cambios
});

test('calcula repeticiones civiles diarias, semanales y mensuales sin desbordar fin de mes', () => {
  assert.equal(calendario.fechaDeRepeticionEvento('2028-02-28', 'diaria', 1), '2028-02-29');
  assert.equal(calendario.fechaDeRepeticionEvento('2028-12-29', 'semanal', 1), '2029-01-05');
  assert.equal(calendario.fechaDeRepeticionEvento('2028-01-31', 'mensual', 1), '2028-02-29');
  assert.equal(calendario.fechaDeRepeticionEvento('2028-01-31', 'mensual', 2), '2028-03-31');
  assert.equal(calendario.fechaDeRepeticionEvento('2027-01-31', 'mensual', 1), '2027-02-28');
});

test('crea eventos únicos y series finitas con IDs, color y fechas coherentes', () => {
  const unico = calendario.crearSerieEventosCalendario(eventoBase({ id: 'uno' }), crearId);
  assert.equal(unico.length, 1);
  assert.equal(unico[0].id, 'uno');
  assert.equal(unico[0].frecuenciaRepeticion, 'nunca');

  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'serie', frecuenciaRepeticion: 'semanal', cantidadRepeticiones: 3, color: '#287CA3' }), crearId);
  assert.deepEqual(serie.map(item => item.fecha), ['2028-01-31', '2028-02-07', '2028-02-14']);
  assert.deepEqual(serie.map(item => item.serieIndice), [0, 1, 2]);
  assert.ok(serie.every(item => item.serieId === 'serie' && item.cantidadRepeticiones === 3 && item.color === '#287CA3'));
  assert.equal(new Set(serie.map(item => item.id)).size, 3);
});

test('valida título, fechas, horas, materia, color y límites de repetición', () => {
  const validar = evento => calendario.validarEventoCalendario({ evento, asignaturas: [{ id: 'bio' }] });
  assert.match(validar(eventoBase({ titulo: '  ' })), /nombre/);
  assert.match(validar(eventoBase({ fecha: '2027-02-29' })), /fecha válida/);
  assert.match(validar(eventoBase({ horaInicio: '9:00' })), /HH:MM/);
  assert.match(validar(eventoBase({ horaFin: '09:00' })), /posterior/);
  assert.match(validar(eventoBase({ asignaturaId: 'borrada' })), /asignatura elegida/);
  assert.match(validar(eventoBase({ color: '#ffffff' })), /color seleccionado/);
  assert.match(validar(eventoBase({ frecuenciaRepeticion: 'anual', cantidadRepeticiones: 2 })), /frecuencia/);
  assert.match(validar(eventoBase({ frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 1 })), /entre 2 y 52/);
  assert.match(validar(eventoBase({ frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 53 })), /entre 2 y 52/);
  assert.match(validar(eventoBase({ frecuenciaRepeticion: 'diaria', cantidadRepeticiones: '2.5' })), /entre 2 y 52/);
  assert.equal(validar(eventoBase({ asignaturaId: 'bio', frecuenciaRepeticion: 'mensual', cantidadRepeticiones: 52 })), '');
  assert.throws(() => calendario.crearSerieEventosCalendario(eventoBase({ frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 52, fecha: '9999-12-30' }), crearId), /supera las fechas/);
});

test('editar solo una ocurrencia conserva la serie y el resto de sus eventos', () => {
  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'base', frecuenciaRepeticion: 'semanal', cantidadRepeticiones: 3 }), crearId);
  const actualizada = calendario.actualizarSerieEventosCalendario(serie, {
    ...serie[1], titulo: 'Repaso puntual', color: '#218267', alcanceSerie: 'solo'
  }, crearId);
  assert.equal(actualizada.find(item => item.id === serie[1].id).titulo, 'Repaso puntual');
  assert.equal(actualizada.find(item => item.id === serie[1].id).color, '#218267');
  assert.deepEqual(actualizada.filter(item => item.id !== serie[1].id), [serie[0], serie[2]]);
  assert.equal(actualizada.find(item => item.id === serie[1].id).serieIndice, 1);
});

test('editar toda la serie desplaza las fechas, actualiza propiedades y puede dejar una sola', () => {
  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'base', frecuenciaRepeticion: 'semanal', cantidadRepeticiones: 3 }), crearId);
  const desplazada = calendario.actualizarSerieEventosCalendario(serie, {
    ...serie[1], fecha: '2028-02-10', titulo: 'Nuevo nombre', color: '#B95C31', alcanceSerie: 'serie'
  }, crearId);
  assert.deepEqual(desplazada.map(item => item.fecha), ['2028-02-03', '2028-02-10', '2028-02-17']);
  assert.ok(desplazada.every(item => item.titulo === 'Nuevo nombre' && item.color === '#B95C31'));
  const unico = calendario.actualizarSerieEventosCalendario(serie, { ...serie[0], frecuenciaRepeticion: 'nunca', alcanceSerie: 'serie' }, crearId);
  assert.equal(unico.length, 1);
  assert.equal(unico[0].serieId, undefined);
  assert.equal(unico[0].frecuenciaRepeticion, 'nunca');
});

test('una repetición puede activarse al editar un evento existente y cambiar sus reglas', () => {
  const original = calendario.crearSerieEventosCalendario(eventoBase({ id: 'existente' }), crearId)[0];
  const serie = calendario.actualizarSerieEventosCalendario([original], {
    ...original, frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 3
  }, crearId);
  assert.equal(serie.length, 3);
  assert.equal(serie[0].id, 'existente');
  const nuevaFrecuencia = calendario.actualizarSerieEventosCalendario(serie, {
    ...serie[1], fecha: '2028-02-02', frecuenciaRepeticion: 'mensual', cantidadRepeticiones: 2, alcanceSerie: 'serie'
  }, crearId);
  assert.deepEqual(nuevaFrecuencia.map(item => item.fecha), ['2028-02-01', '2028-03-01']);
  assert.equal(nuevaFrecuencia.length, 2);
});

test('eliminar una ocurrencia reindexa la serie; eliminar serie o evento único no deja huérfanos', () => {
  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'base', frecuenciaRepeticion: 'mensual', cantidadRepeticiones: 3 }), crearId);
  const parcial = calendario.eliminarEventoCalendario(serie, serie[1].id, 'solo');
  assert.deepEqual(parcial.map(item => item.serieIndice), [0, 1]);
  assert.ok(parcial.every(item => item.cantidadRepeticiones === 2));
  assert.equal(calendario.eliminarEventoCalendario(serie, serie[0].id, 'serie').length, 0);
  const unico = calendario.crearSerieEventosCalendario(eventoBase({ id: 'unico' }), crearId);
  assert.equal(calendario.eliminarEventoCalendario(unico, 'unico', 'solo').length, 0);
  const restantes = calendario.eliminarEventoCalendario(parcial, parcial[0].id, 'serie');
  assert.equal(restantes.length, 0);
});

test('editar la serie después de quitar una fecha conserva el hueco intencional', () => {
  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'huecos', frecuenciaRepeticion: 'semanal', cantidadRepeticiones: 4 }), crearId);
  const sinSegunda = calendario.eliminarEventoCalendario(serie, serie[1].id, 'solo');
  const editada = calendario.actualizarSerieEventosCalendario(sinSegunda, {
    ...sinSegunda[1], fecha: '2028-02-17', titulo: 'Serie editada', alcanceSerie: 'serie'
  }, crearId);
  assert.deepEqual(editada.map(item => item.fecha), ['2028-02-03', '2028-02-17', '2028-02-24']);
  assert.equal(editada.length, 3);
  assert.ok(editada.every(item => item.titulo === 'Serie editada'));
});

test('normaliza eventos heredados y descarta metadatos de serie incompletos', () => {
  const legado = calendario.normalizarEventoCalendario({ id: 'viejo', titulo: 'Antes' });
  assert.equal(legado.color, calendario.COLOR_EVENTO_PREDETERMINADO);
  assert.equal(legado.frecuenciaRepeticion, 'nunca');
  const incompleto = calendario.normalizarEventoCalendario({ id: 'roto', serieId: 'serie', serieIndice: 60, frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 3, color: 'no-color' });
  assert.equal(incompleto.serieId, undefined);
  assert.equal(incompleto.color, calendario.COLOR_EVENTO_PREDETERMINADO);
  const incompleta = calendario.normalizarListaEventosCalendario([{ id: 'huérfano', serieId: 'rota', serieIndice: 0, frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 2 }]);
  assert.equal(incompleta[0].serieId, undefined);
  assert.equal(incompleta[0].frecuenciaRepeticion, 'nunca');
});

test('respaldo acepta series completas y rechaza grupos incompletos o colores manipulados', () => {
  const { validarDatosRespaldo } = cargarModulo('src/datos/validacionRespaldo.js');
  const serie = calendario.crearSerieEventosCalendario(eventoBase({ id: 'serie-respaldo', frecuenciaRepeticion: 'diaria', cantidadRepeticiones: 2 }), crearId);
  assert.deepEqual(validarDatosRespaldo({ eventosSemana: serie }).eventosSemana, serie);
  assert.throws(() => validarDatosRespaldo({ eventosSemana: serie.slice(0, 1) }), /incompleta/);
  assert.throws(() => validarDatosRespaldo({ eventosSemana: [{ ...serie[0], color: '#ffffff' }, serie[1]] }), /color/);
});

test('reparte en columnas los eventos que coinciden y deja enteros los demás', () => {
  const evento = (id, horaInicio, horaFin) => ({ id, horaInicio, horaFin });
  const { repartirEventosSolapados } = require('./cargarModulo.cjs').cargarModulo('src/datos/eventosCalendario.js');
  const reparto = repartirEventosSolapados([evento('a', '09:00', '11:00'), evento('b', '09:00', '10:00'), evento('c', '10:00', '11:00'), evento('d', '11:00', '12:00')]);
  assert.deepEqual({ ...reparto.get('a') }, { columna: 0, columnas: 2 });
  assert.deepEqual({ ...reparto.get('b') }, { columna: 1, columnas: 2 });
  // c reutiliza el carril que deja libre b.
  assert.deepEqual({ ...reparto.get('c') }, { columna: 1, columnas: 2 });
  assert.deepEqual({ ...reparto.get('d') }, { columna: 0, columnas: 1 });
  // Un evento muy corto ocupa en pantalla más que su duración.
  assert.equal(repartirEventosSolapados([evento('a', '09:00', '09:10'), evento('b', '09:15', '10:00')], 30).get('b').columna, 1);
});
