const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { normalizarDatos } = cargarModulo('src/datos/normalizacion.js');
const { fechaKey, fechaValida } = cargarModulo('src/datos/constantes.js');

test('conserva fechas originales inválidas y deja los elementos visibles para reparar', () => {
  const datos = normalizarDatos({
    proyectos: [{ id: 'p1', bloques: [{ id: 'b1', fecha: '2026-02-31' }] }],
    tareas: [{ id: 't1', fecha: 'ayer' }],
    eventosSemana: [{ id: 'e1', fecha: '2026-13-01' }],
    registros: [{ id: 'r1', fecha: '' }]
  });
  const hoy = fechaKey(new Date());
  const elementos = [
    datos.proyectos[0].bloques[0],
    datos.tareas[0],
    datos.eventosSemana[0],
    datos.registros[0]
  ];
  for (const elemento of elementos) {
    assert.equal(fechaValida(elemento.fecha), true);
    assert.equal(elemento.fecha, hoy);
  }
  assert.equal(datos.proyectos[0].bloques[0].fechaOriginalInvalida, '2026-02-31');
  assert.equal(datos.tareas[0].fechaOriginalInvalida, 'ayer');
  assert.equal(datos.eventosSemana[0].fechaOriginalInvalida, '2026-13-01');
  assert.equal(datos.registros[0].fechaOriginalInvalida, '(vacía)');
});

test('normaliza evaluaciones antiguas sin forma estable para que el historial sea seguro', () => {
  const datos = normalizarDatos({ evaluaciones: [
    { id: 'e1', titulo: '  Parcial  ', fecha: '2026-06-15', hecha: 'false', tipo: 'desconocido', estudiar: 3 },
    'registro viejo sin campos'
  ] });
  assert.equal(datos.evaluaciones[0].titulo, 'Parcial');
  assert.equal(datos.evaluaciones[0].hecha, false);
  assert.equal(datos.evaluaciones[0].tipo, 'Otro');
  assert.equal(datos.evaluaciones[0].estudiar, '');
  assert.equal(typeof datos.evaluaciones[1].id, 'string');
  assert.equal(datos.evaluaciones[1].titulo, 'Evaluación');
  assert.equal(datos.evaluaciones[1].hecha, false);
});

test('conserva carpetas, vínculos y papelera de notas de proyecto tras normalizar', () => {
  const datos = normalizarDatos({ proyectos: [{ id: 'p', bloques: [{ id: 'b', fecha: '2026-11-01' }], carpetasNotas: [{ id: 'c', nombre: 'Fuentes', bloqueId: 'b' }], notas: [{ id: 'n', titulo: 'Bibliografía', bloqueId: 'b', carpetaId: 'c', referencias: [{ tipo: 'bloque', id: 'b' }, { tipo: 'arbitrario', id: 'x' }] }, { id: 'n3', titulo: 'Nota antigua', bloqueId: 'eliminado' }], notasEliminadas: [{ id: 'n2', titulo: 'Borrador', bloqueId: 'b', eliminadaEn: 20 }] }] });
  assert.equal(datos.proyectos[0].carpetasNotas[0].bloqueId, 'b');
  assert.deepEqual(datos.proyectos[0].notas[0].referencias, [{ tipo: 'bloque', id: 'b' }]);
  assert.equal(datos.proyectos[0].notas[0].bloqueId, 'b');
  assert.equal(datos.proyectos[0].notas[1].bloqueId, null);
  assert.equal(datos.proyectos[0].notas[0].carpetaId, 'c');
  assert.equal(datos.proyectos[0].notasEliminadas[0].id, 'n2');
  assert.equal(datos.proyectos[0].notasEliminadas[0].bloqueId, 'b');
  assert.equal(datos.proyectos[0].notasEliminadas[0].eliminadaEn, 20);
});
