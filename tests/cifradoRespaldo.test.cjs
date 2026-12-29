const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { cifrarRespaldo, descifrarRespaldo, esRespaldoCifrado } = cargarModulo('src/datos/cifradoRespaldo.js');
const { importarRespaldo } = cargarModulo('src/datos/almacenamiento.js');
const { normalizarAccionConfiguracion } = require('../electron/configuracion.cjs');

const original = JSON.stringify({ formato: 'study-on-respaldo', datos: { tareas: [{ id: 't1', texto: 'Ejercicios de cálculo ✓' }] } });

test('un respaldo protegido no deja ver el contenido y se abre con su contraseña', async () => {
  const cifrado = await cifrarRespaldo(original, 'clave de prueba');
  assert.equal(esRespaldoCifrado(cifrado), true);
  assert.equal(esRespaldoCifrado(original), false);
  assert.ok(!cifrado.includes('Ejercicios'));
  assert.equal(await descifrarRespaldo(cifrado, 'clave de prueba'), original);
  assert.notEqual(await cifrarRespaldo(original, 'clave de prueba'), cifrado);
});

test('contraseña errónea, archivo alterado o iteraciones abusivas no abren nada', async () => {
  const cifrado = await cifrarRespaldo(original, 'clave de prueba');
  await assert.rejects(descifrarRespaldo(cifrado, 'otra contraseña'));
  const paquete = JSON.parse(cifrado);
  const datos = Buffer.from(paquete.datos, 'base64'); datos[0] ^= 1;
  await assert.rejects(descifrarRespaldo(JSON.stringify({ ...paquete, datos: datos.toString('base64') }), 'clave de prueba'));
  await assert.rejects(descifrarRespaldo(JSON.stringify({ ...paquete, iteraciones: 1e12 }), 'clave de prueba'));
  await assert.rejects(cifrarRespaldo(original, 'corta'));
});

test('sin descifrar, la importación rechaza el archivo en lugar de tomarlo por un perfil vacío', async () => {
  const cifrado = await cifrarRespaldo(original, 'clave de prueba');
  assert.throws(() => importarRespaldo(cifrado), /formato de respaldo no es compatible/);
});

test('Configuración solo admite contraseñas válidas al exportar', () => {
  assert.deepEqual(normalizarAccionConfiguracion({ tipo: 'exportar' }), { tipo: 'exportar' });
  assert.deepEqual(normalizarAccionConfiguracion({ tipo: 'exportar', clave: 'clave de prueba' }), { tipo: 'exportar', clave: 'clave de prueba' });
  assert.throws(() => normalizarAccionConfiguracion({ tipo: 'exportar', clave: 'corta' }));
});
