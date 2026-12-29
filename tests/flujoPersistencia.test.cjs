const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { guardarAntesDeAplicar, guardarAntesDeCerrar } = cargarModulo('src/datos/flujoPersistencia.js');

test('no publica una acción ni confirma éxito antes de guardar el estado principal', async () => {
  const orden = [];
  await guardarAntesDeAplicar({
    siguiente: { preguntasEstudio: [{ id: 'q1' }] },
    guardarDatos: async (datos, opciones) => { orden.push(['guardar', datos.preguntasEstudio.length, opciones.inmediato]); return { ok: true, almacenamiento: 'IndexedDB' }; },
    aplicarDatos: datos => orden.push(['aplicar', datos.preguntasEstudio[0].id])
  });
  assert.deepEqual(orden, [['guardar', 1, true], ['aplicar', 'q1']]);
});

test('un fallo al persistir deja el estado anterior y no ejecuta el commit en memoria', async () => {
  let aplicado = false;
  await assert.rejects(guardarAntesDeAplicar({
    siguiente: { preguntasEstudio: [{ id: 'q1' }] },
    guardarDatos: async () => ({ ok: false, errorCode: 'permisos' }),
    aplicarDatos: () => { aplicado = true; }
  }), error => error.code === 'permisos');
  assert.equal(aplicado, false);
});

test('un fallo al guardar una evaluación no la marca como creada ni completada en memoria', async () => {
  const anterior = { evaluaciones: [{ id: 'e1', titulo: 'Parcial', hecha: false }] };
  let actual = anterior;
  await assert.rejects(guardarAntesDeAplicar({
    siguiente: { ...anterior, evaluaciones: [{ ...anterior.evaluaciones[0], hecha: true }] },
    guardarDatos: async () => ({ ok: false, errorCode: 'espacio' }),
    aplicarDatos: estado => { actual = estado; }
  }), error => error.code === 'espacio');
  assert.equal(actual, anterior);
  assert.equal(actual.evaluaciones[0].hecha, false);
});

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
      borrarTemporizador: async () => { orden.push('borrar-temporizador'); return true; },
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

test('propaga solo el código seguro del fallo al confirmar el cierre', async () => {
  const { entrada } = dependencias({ guardarDatos: async () => ({ ok: false, errorCode: 'permisos' }) });
  await assert.rejects(guardarAntesDeCerrar(entrada), error => error.code === 'permisos' && error.message === 'No se pudo guardar el estado local.');
});

test('no borra temporizador corrupto bloqueado si no hay sesión activa', async () => {
  const { entrada, orden } = dependencias({ temporizador: null, temporizadorBloqueado: () => true });
  await guardarAntesDeCerrar(entrada);
  assert.deepEqual(orden, ['limpiar', 'nota', 'datos', 'espejo']);
});

test('no confirma el cierre si falla limpiar el temporizador persistido', async () => {
  const { entrada } = dependencias({ temporizador: null, temporizadorBloqueado: () => false, borrarTemporizador: async () => false });
  await assert.rejects(guardarAntesDeCerrar(entrada), /No se pudo limpiar el temporizador/);
});
