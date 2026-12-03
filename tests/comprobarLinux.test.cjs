const test = require('node:test');
const assert = require('node:assert/strict');
const { comprobarEntornoLinux } = require('../scripts/comprobar-linux.cjs');

test('rechaza empaquetado fuera de Linux y arquitecturas no soportadas', () => {
  assert.throws(() => comprobarEntornoLinux({ plataforma: 'win32' }), /requiere Linux/);
  assert.throws(() => comprobarEntornoLinux({ plataforma: 'linux', arquitectura: 'ia32' }), /no configurada/);
});

test('detecta CLI e icono ausentes con una instrucción de recuperación', () => {
  assert.throws(() => comprobarEntornoLinux({ plataforma: 'linux', arquitectura: 'x64', raiz: '/tmp/study-on-inexistente' }), /npm ci en este sistema/);
});

test('reconoce el entorno Linux y los recursos instalados del proyecto', () => {
  assert.deepEqual(comprobarEntornoLinux(), { plataforma: 'linux', arquitectura: 'x64' });
});
