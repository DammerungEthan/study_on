const test = require('node:test');
const assert = require('node:assert/strict');
const { exportarHtmlPdf } = require('../electron/exportar-pdf.cjs');

test('renderiza PDF, guarda el buffer y limpia ventana y archivo temporal', async () => {
  const operaciones = [];
  const ventana = { loadFile: async ruta => operaciones.push(['cargar', ruta]), destroy: () => operaciones.push(['destruir']), webContents: { printToPDF: async opciones => { operaciones.push(['imprimir', opciones]); return Buffer.from('%PDF-test'); } } };
  const resultado = await exportarHtmlPdf({ html: '<h1>Apuntes</h1>', archivoTemporal: '/tmp/nota.html', archivoDestino: '/tmp/nota.pdf', crearVentana: () => ventana, escribir: async (...args) => operaciones.push(['escribir', ...args]), eliminar: async ruta => operaciones.push(['eliminar', ruta]), esperar: async () => {} });
  assert.deepEqual(resultado, { success: true, filePath: '/tmp/nota.pdf' });
  assert.deepEqual(operaciones.filter(x => ['destruir', 'eliminar'].includes(x[0])).map(x => x[0]), ['destruir', 'eliminar']);
  assert.equal(operaciones.find(x => x[0] === 'escribir' && x[1] === '/tmp/nota.pdf')[2].toString(), '%PDF-test');
});

test('limpia los recursos aunque falle la impresión', async () => {
  const operaciones = [];
  const ventana = { loadFile: async () => {}, destroy: () => operaciones.push('destruir'), webContents: { printToPDF: async () => { throw new Error('falló impresión'); } } };
  await assert.rejects(exportarHtmlPdf({ html: 'x', archivoTemporal: 'temp', archivoDestino: 'out', crearVentana: () => ventana, escribir: async () => {}, eliminar: async () => operaciones.push('eliminar'), esperar: async () => {} }), /falló impresión/);
  assert.deepEqual(operaciones, ['destruir', 'eliminar']);
});
