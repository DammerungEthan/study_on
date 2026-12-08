const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { normalizarDatos, crearDiasActividadDelAnio, crearDiasRepasosDelAnio } = cargarModulo('src/datos/normalizacion.js');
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

test('el mapa anual mantiene minutos y repasos como señales separadas y cuenta el año completo', () => {
  const dias = crearDiasActividadDelAnio(2024, [
    { fecha: '2024-02-29', segundos: 3600 },
    { fecha: '2024-02-29', segundos: 600 }
  ], [
    { fecha: '2024-02-29', resultado: 'bien' },
    { fecha: '2024-02-29', resultado: 'facil' },
    { fecha: '2023-12-31', resultado: 'bien' },
    { fecha: 'fecha-invalida', resultado: 'bien' }
  ]);
  assert.equal(dias.length, 366);
  const bisiesto = dias.find(dia => dia.key === '2024-02-29');
  assert.equal(bisiesto.seconds, 4200);
  assert.equal(bisiesto.reviews, 2);
});

test('el mapa anual aísla años, conserva bordes y admite un año sin actividad', () => {
  const dias = crearDiasActividadDelAnio(2025, [], [
    { fecha: '2024-12-31', resultado: 'bien' },
    { fecha: '2025-01-01', resultado: 'bien' },
    { fecha: '2025-12-31', resultado: 'facil' },
    { fecha: '2026-01-01', resultado: 'bien' }
  ]);
  assert.equal(dias.length, 365);
  assert.equal(dias[0].key, '2025-01-01');
  assert.equal(dias[0].reviews, 1);
  assert.equal(dias.at(-1).key, '2025-12-31');
  assert.equal(dias.at(-1).reviews, 1);
  assert.equal(dias.reduce((total, item) => total + item.reviews, 0), 2);
  assert.equal(crearDiasActividadDelAnio(2025, [], []).every(item => item.seconds === 0 && item.reviews === 0), true);
});

test('el mapa anual de tarjetas solo agrega repasos por fecha y filtra por asignatura', () => {
  const historial = [
    { id: 'r1', preguntaId: 'q1', asignaturaId: 'a1', fecha: '2024-02-29', resultado: 'bien' },
    { id: 'r2', preguntaId: 'q2', asignaturaId: 'a1', fecha: '2024-02-29', resultado: 'facil' },
    { id: 'r3', preguntaId: 'q3', asignaturaId: 'a2', fecha: '2024-02-29', resultado: 'bien' }
  ];
  const dias = crearDiasRepasosDelAnio(2024, historial, 'a1');
  assert.equal(dias.length, 366);
  assert.deepEqual(dias.find(dia => dia.key === '2024-02-29'), { key: '2024-02-29', reviews: 2 });
  assert.equal(Object.hasOwn(dias[0], 'seconds'), false);
  assert.equal(crearDiasRepasosDelAnio(2023, historial, 'a1').every(dia => dia.reviews === 0), true);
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

test('separa estado completado y archivado; no infiere completado en respaldos antiguos', () => {
  const datos = normalizarDatos({ proyectos: [
    { id: 'legacy', archivado: true, bloques: [] },
    { id: 'done', completado: true, completadoEn: 1234, archivado: false, bloques: [] },
    { id: 'bad-date', completado: true, completadoEn: 'invalida', bloques: [] }
  ] });
  assert.equal(datos.proyectos[0].archivado, true);
  assert.equal(datos.proyectos[0].completado, false);
  assert.equal(datos.proyectos[0].completadoEn, null);
  assert.equal(datos.proyectos[1].completado, true);
  assert.equal(datos.proyectos[1].completadoEn, 1234);
  assert.equal(datos.proyectos[2].completado, true);
  assert.equal(datos.proyectos[2].completadoEn, null);
});
