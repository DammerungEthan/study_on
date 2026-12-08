const test = require('node:test');
const assert = require('node:assert/strict');
const { crearRegistroSolicitudes } = require('../electron/solicitudes-pendientes.cjs');

function relojFalso() {
  let siguiente = 0;
  const timers = new Map();
  return {
    timers,
    setTimeoutFn: callback => { const id = ++siguiente; timers.set(id, callback); return id; },
    clearTimeoutFn: id => timers.delete(id)
  };
}

test('resuelve una solicitud y limpia su timeout; ignora respuestas tardías', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const promesa = registro.crear('a', 15000, () => {});
  assert.equal(registro.cantidad, 1);
  assert.equal(registro.resolver('a', { ok: true }), true);
  assert.deepEqual(await promesa, { enviada: true });
  assert.equal(reloj.timers.size, 0);
  assert.equal(registro.resolver('a', { ok: true }), false);
});

test('rechaza al cerrar todas las solicitudes pendientes y cancela timeouts', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const primera = registro.crear('a', 15000, () => {});
  const segunda = registro.crear('b', 15000, () => {});
  const rechazos = [assert.rejects(primera, /se cerró antes de guardar/), assert.rejects(segunda, /se cerró antes de guardar/)];
  assert.equal(registro.rechazarTodas('Study On se cerró antes de guardar el cambio.'), 2);
  await Promise.all(rechazos);
  assert.equal(registro.cantidad, 0);
  assert.equal(reloj.timers.size, 0);
});

test('timeout limpia el registro y una respuesta posterior no resuelve', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const promesa = registro.crear('a', 15000, () => {});
  const rechazo = assert.rejects(promesa, /no confirmó el cambio/);
  [...reloj.timers.values()][0]();
  await rechazo;
  assert.equal(registro.cantidad, 0);
  assert.equal(registro.resolver('a', { ok: true }), false);
});

test('devuelve el rechazo de una acción a la ventana que la inició', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const promesa = registro.crear('config-1', 30000, () => {}, 'Configuración no recibió respuesta.');
  const rechazo = assert.rejects(promesa, /No se pudo importar el respaldo/);
  assert.equal(registro.resolver('config-1', { ok: false, error: 'No se pudo importar el respaldo. Revisa el archivo.' }), true);
  await rechazo;
  assert.equal(registro.cantidad, 0);
  assert.equal(reloj.timers.size, 0);
});

test('conserva la cancelación como resultado neutral y limpia el timeout', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const promesa = registro.crear('exportar-cancelado', 30000, () => {});
  assert.equal(registro.resolver('exportar-cancelado', { ok: true, cancelada: true }), true);
  assert.deepEqual(await promesa, { enviada: false, cancelada: true });
  assert.equal(reloj.timers.size, 0);
});

test('si el envío falla, limpia la entrada y rechaza la promesa', async () => {
  const reloj = relojFalso();
  const registro = crearRegistroSolicitudes(reloj);
  const promesa = registro.crear('a', 15000, () => { throw new Error('ventana cerrada'); });
  await assert.rejects(promesa, /ventana cerrada/);
  assert.equal(registro.cantidad, 0);
  assert.equal(reloj.timers.size, 0);
});
