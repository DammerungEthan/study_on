const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cargarModulo } = require('./cargarModulo.cjs');

const { esNotaHtml } = cargarModulo('src/datos/formatoNotas.js');
const { validarCalificacion, leerNumero } = cargarModulo('src/datos/calificaciones.js');
const leer = ruta => fs.readFileSync(path.resolve(__dirname, '..', ruta), 'utf8');

test('reconoce como HTML las notas guardadas por el editor sin marca de formato', () => {
  assert.equal(esNotaHtml({ contenido: '<b>Derivada</b>' }), true);
  assert.equal(esNotaHtml({ contenido: 'uno&nbsp;dos' }), true);
  assert.equal(esNotaHtml({ formato: 'html', contenido: '' }), true);
  assert.equal(esNotaHtml({ contenido: 'si x < 3 y y > 2' }), false);
});

test('acepta coma decimal y rechaza el campo vacío', () => {
  assert.equal(leerNumero('4,5'), 4.5);
  assert.equal(validarCalificacion({ evaluacion: { nombre: 'P', nota: '4,5', porcentaje: '12,5' } }), '');
  assert.match(validarCalificacion({ evaluacion: { nombre: 'P', nota: '', porcentaje: 10 } }), /entre 0 y 5/);
});

test('el editor no pasa el evento de blur al serializador y el repaso captura las teclas', () => {
  assert.doesNotMatch(leer('src/componentes/EditorNotas.js'), /onBlur=\{guardarContenidoEditor\}/);
  assert.match(leer('src/componentes/ModalRepasoTarjetas.js'), /addEventListener\('keydown', alPulsar, true\)/);
});
