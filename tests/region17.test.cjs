const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { festivosDe, paisDelSistema, regionesDe } = require('../electron/festivos.cjs');
const { normalizarAccionConfiguracion } = require('../electron/configuracion.cjs');
const mazos = cargarModulo('src/datos/mazos.js');
const { moverNota } = cargarModulo('src/datos/apuntes.js');

const fechas = consulta => festivosDe(consulta).map(item => item.fecha);

test('los festivos salen del país y la región elegidos', () => {
  const colombia = fechas({ pais: 'CO', anios: [2027] });
  for (const fecha of ['2027-01-01', '2027-01-11', '2027-07-20', '2027-08-07', '2027-12-25']) assert.ok(colombia.includes(fecha), fecha);
  assert.ok(fechas({ pais: 'ES', region: 'MD', anios: [2028] }).includes('2028-05-02'));
  assert.ok(!fechas({ pais: 'ES', anios: [2028] }).includes('2028-05-02'));
  assert.ok(regionesDe('US').some(item => item.codigo === 'CA'));
});

test('un país, región o año no válidos no rompen el calendario', () => {
  assert.deepEqual(festivosDe({ pais: 'no', anios: [2027] }), []);
  assert.deepEqual(festivosDe({ pais: 'ZZ', anios: [2027] }), []);
  assert.deepEqual(festivosDe({ pais: 'CO' }), []);
  assert.deepEqual(festivosDe({ pais: 'CO', anios: [1.5, 9999] }), []);
  assert.ok(fechas({ pais: 'CO', region: '../x', idioma: 'zz-zz', anios: [2027] }).length > 10);
});

test('la región del equipo sale del sistema o del idioma', () => {
  assert.equal(paisDelSistema('MX', {}), 'MX');
  assert.equal(paisDelSistema('', { LANG: 'es_CO.UTF-8' }), 'CO');
  assert.equal(paisDelSistema('', { LANG: 'C' }), '');
});

test('Configuración solo acepta países y regiones con forma válida', () => {
  const accion = (campo, valor) => normalizarAccionConfiguracion({ tipo: 'preferencia', campo, valor });
  assert.equal(accion('paisFestivos', 'ES').valor, 'ES');
  assert.equal(accion('regionFestivos', '').valor, '');
  assert.throws(() => accion('paisFestivos', 'España'));
  assert.throws(() => accion('regionFestivos', '<script>'));
});

const datos = {
  mazosEstudio: [{ id: 'm1', nombre: 'Uno' }, { id: 'm2', nombre: 'Dos' }],
  preguntasEstudio: [{ id: 'a', mazoId: 'm1' }, { id: 'b', asignaturaId: 'm1' }, { id: 'c', mazoId: 'm2' }],
  historialRepasosEstudio: [{ id: 'r', mazoId: 'm1' }, { id: 's', mazoId: 'm2' }]
};

test('borrar un mazo quita sus tarjetas y conserva los repasos', () => {
  assert.deepEqual(mazos.resumirBorradoMazo(datos, 'm1'), { tarjetas: 2, repasos: 1 });
  const nuevo = mazos.eliminarMazo(datos, 'm1');
  assert.deepEqual(nuevo.mazosEstudio.map(item => item.id), ['m2']);
  assert.deepEqual(nuevo.preguntasEstudio.map(item => item.id), ['c']);
  assert.equal(nuevo.historialRepasosEstudio.length, 2);
  assert.equal(nuevo.historialRepasosEstudio[0].mazoId, null);
  assert.match(nuevo.historialRepasosEstudio[0].contextoNombre, /Uno/);
  assert.equal(datos.preguntasEstudio.length, 3);
  assert.equal(mazos.renombrarMazo(datos, 'm2', '  Tres ').mazosEstudio[1].nombre, 'Tres');
  assert.ok(mazos.validarNombreMazo('   '));
});

test('mover una nota de proyecto a una carpeta cambia carpeta y bloque a la vez', () => {
  const notas = [{ id: 'n1', bloqueId: 'b1', carpetaId: null }, { id: 'n2', bloqueId: null, carpetaId: 'f' }];
  const movidas = moverNota(notas, 'n1', 'carpetaId', 'f', null, { carpetaId: 'f', bloqueId: null });
  assert.deepEqual(movidas.find(item => item.id === 'n1'), { id: 'n1', bloqueId: null, carpetaId: 'f' });
  assert.deepEqual(movidas.map(item => item.id), ['n2', 'n1']);
});
