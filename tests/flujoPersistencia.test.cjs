const test = require('node:test');
const assert = require('node:assert/strict');
const { guardarAntesDeCerrar } = require('../src/datos/flujoPersistencia.js');

function dependencias(extra = {}) {
  const orden = [];
  const pendientes = { n1: '<p>nota</p>' };
  let bloqueado = true;
  return {
    orden, pendientes,
    entrada: {
      cargando: false, cargaSegura: true,
      limpiarTemporizadores: () => orden.push('limpiar'),
      colaGuardado: Promise.resolve(),
      contenidosPendientes: pendientes,
      guardarContenido: async () => { orden.push('nota'); return true; },
      guardarDatos: async () => { orden.push('datos'); return { ok: true }; },
      datos: { tareas: [] }, temporizador: { activo: true },
      escribirTemporizador: async () => { orden.push('temporizador'); return true; },
      borrarTemporizador: async () => { orden.push('borrar-temporizador'); },
      temporizadorBloqueado: () => bloqueado,
      desbloquearTemporizador: () => { orden.push('desbloquear'); bloqueado = false; },
      limpiarEspejo: () => orden.push('espejo'),
      ...extra
    }
  };
}

test('guarda notas, estado y temporizador en orden antes de limpiar el espejo', async () => {
  const { entrada, orden, pendientes } = dependencias();
  assert.deepEqual(await guardarAntesDeCerrar(entrada), { guardado: true });
  assert.deepEqual(orden, ['limpiar', 'nota', 'datos', 'temporizador', 'desbloquear', 'espejo']);
  assert.deepEqual(pendientes, {});
});

test('no escribe datos cuando la carga inicial no es segura', async () => {
  const { entrada, orden, pendientes } = dependencias({ cargaSegura: false });
  assert.deepEqual(await guardarAntesDeCerrar(entrada), { guardado: false, motivo: 'carga-insegura' });
  assert.deepEqual(orden, []);
  assert.equal(pendientes.n1, '<p>nota</p>');
});

test('detiene el cierre si falla guardar una nota pendiente', async () => {
  const { entrada, orden, pendientes } = dependencias({ guardarContenido: async () => { orden.push('nota'); return false; } });
  await assert.rejects(guardarAntesDeCerrar(entrada), /No se pudo guardar la nota/);
  assert.deepEqual(orden, ['limpiar', 'nota']);
  assert.equal(pendientes.n1, '<p>nota</p>');
});

test('no borra temporizador corrupto bloqueado si no hay sesión activa', async () => {
  const { entrada, orden } = dependencias({ temporizador: null, temporizadorBloqueado: () => true });
  await guardarAntesDeCerrar(entrada);
  assert.deepEqual(orden, ['limpiar', 'nota', 'datos', 'espejo']);
});
