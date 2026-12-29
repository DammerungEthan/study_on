const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { fechaValida, diaDelAnio, diasEnAnio, diasEntre } = cargarModulo('src/datos/constantes.js');

test('valida fechas civiles y años bisiestos sin depender del huso horario', () => {
  process.env.TZ = 'America/New_York';
  assert.equal(fechaValida('2024-02-29'), true);
  assert.equal(fechaValida('2025-02-29'), false);
  assert.equal(fechaValida('2026-02-30'), false);
  assert.equal(diasEnAnio(2024), 366);
  assert.equal(diasEnAnio(2025), 365);
  assert.equal(diaDelAnio('2024-02-29'), 59);
  assert.equal(diaDelAnio('2024-02-29', 2025), 59);
});

test('cuenta días civiles al cruzar cambios de horario de verano', () => {
  process.env.TZ = 'America/New_York';
  assert.equal(diasEntre('2026-03-07', '2026-03-09'), 3);
  assert.equal(diasEntre('2026-10-31', '2026-11-02'), 3);
});

test('fecha inválida no produce una posición de timeline negativa', () => {
  assert.equal(diaDelAnio('2026-02-31', 2026), 0);
});

test('la fecha corta añade el año solo cuando no es el actual', () => {
  const { fechaCorta } = cargarModulo('src/datos/constantes.js');
  const anio = new Date().getFullYear();
  assert.doesNotMatch(fechaCorta(`${anio}-03-05`), new RegExp(anio));
  assert.match(fechaCorta(`${anio + 1}-03-05`), new RegExp(anio + 1));
  assert.equal(fechaCorta(''), '');
  assert.equal(fechaCorta('sin-fecha'), '');
});
