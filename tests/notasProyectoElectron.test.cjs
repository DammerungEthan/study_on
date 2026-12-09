const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizarContextoNotasProyecto } = require('../electron/notas-proyecto.cjs');

test('acota el contexto de notas de proyecto y solo admite nota y bloque válidos', () => {
  const contexto = normalizarContextoNotasProyecto({
    proyecto: {
      id: 'p1', nombre: 'Investigación', campoPrivado: 'no',
      bloques: [{ id: 'b1', titulo: 'Marco teórico' }, { id: 'b1', titulo: 'Duplicado' }, { id: 'b2'.repeat(1000), titulo: 'Excesivo' }],
      notas: [
        { id: 'n1', titulo: 'Fuentes', bloqueId: 'b1', contenido: 'no se transmite', colorHoja: 'marfil', actualizadoEn: 123 },
        { id: 'n2', titulo: 'General', bloqueId: 'inexistente' },
        { id: 'n1', titulo: 'Duplicada' },
        { id: 'n3', titulo: 'x'.repeat(81) }
      ]
    },
    notaId: 'inexistente', escalaTexto: 200, estiloControles: 'desconocido', reducirMovimiento: true
  });
  assert.equal(contexto.proyecto.id, 'p1');
  assert.equal(contexto.proyecto.bloques.length, 1);
  assert.deepEqual(contexto.proyecto.notas.map(nota => nota.id), ['n1', 'n2']);
  assert.equal(contexto.proyecto.notas[0].contenido, undefined);
  assert.equal(contexto.proyecto.notas[1].bloqueId, null);
  assert.equal(contexto.notaId, 'n1');
  assert.equal(contexto.escalaTexto, 125);
  assert.equal(contexto.estiloControles, 'clasico');
  assert.equal(contexto.reducirMovimiento, true);
});

test('rechaza contextos sin proyecto y acota título e identificador', () => {
  assert.throws(() => normalizarContextoNotasProyecto({}), /proyecto ya no está disponible/);
  assert.throws(() => normalizarContextoNotasProyecto({ proyecto: { id: ' ', nombre: 'Proyecto' } }), /identificador de proyecto/);
  assert.throws(() => normalizarContextoNotasProyecto({ proyecto: { id: 'p', nombre: '' } }), /nombre del proyecto/);
});
