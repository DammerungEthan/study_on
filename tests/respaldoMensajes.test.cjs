const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { mensajeErrorImportacionRespaldo } = cargarModulo('src/datos/validacionRespaldo.js');

test('explica compatibilidad de esquemas futuros sin ocultar que el perfil se conservó', () => {
  assert.match(mensajeErrorImportacionRespaldo(new Error('Este respaldo fue creado con una versión de Study On más nueva. Actualiza la aplicación para importarlo.')), /versión más reciente/);
  assert.match(mensajeErrorImportacionRespaldo(new SyntaxError('Unexpected token')), /JSON válido/);
  assert.match(mensajeErrorImportacionRespaldo(new Error('El campo «tareas» debe ser una lista.')), /datos no válidos o incompatibles/);
  assert.match(mensajeErrorImportacionRespaldo(new Error('fallo interno')), /tus datos actuales se conservaron/i);
});
