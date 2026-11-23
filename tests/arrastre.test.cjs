const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { alargarBloquePorDias, moverBloquePorDias, moverEventoConDesplazamiento, cambiarDuracionEvento } = cargarModulo('src/datos/arrastre.js');

test('mover y alargar un bloque conserva el resto de sus datos', () => {
  const bloque = { id: 'b1', fecha: '2026-12-31', dias: 2, titulo: 'Repaso' };
  assert.deepEqual(moverBloquePorDias(bloque, 1), { ...bloque, fecha: '2027-01-01', fechaOriginalInvalida: undefined });
  assert.equal(alargarBloquePorDias(bloque, 3).dias, 5);
  assert.equal(alargarBloquePorDias({ dias: 1 }, -8).dias, 1);
});

test('mueve evento semanal por columnas y ajusta inicio manteniendo duración', () => {
  const evento = { id: 'e1', fecha: '2026-11-23', horaInicio: '09:00', horaFin: '10:30' };
  const movido = moverEventoConDesplazamiento(evento, 116, 52, new Date(2026, 10, 23));
  assert.equal(movido.fecha, '2026-11-24');
  assert.equal(movido.horaInicio, '10:00');
  assert.equal(movido.horaFin, '11:30');
});

test('mantiene días dentro de la semana y duración positiva con extremos', () => {
  const evento = { fecha: '2026-11-23', horaInicio: '23:30', horaFin: '23:45' };
  const movido = moverEventoConDesplazamiento(evento, 99999, 99999, new Date(2026, 10, 23));
  assert.equal(movido.fecha, '2026-11-29');
  assert.equal(movido.horaInicio, '23:00');
  assert.equal(movido.horaFin, '23:30');
  assert.equal(cambiarDuracionEvento(evento, -10).horaFin, '23:59');
});
