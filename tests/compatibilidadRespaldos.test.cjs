const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cargarModulo } = require('./cargarModulo.cjs');

const storage = cargarModulo('src/datos/almacenamiento.js', {
  '@react-native-async-storage/async-storage': { getItem: async () => null, setItem: async () => {}, removeItem: async () => {}, getAllKeys: async () => [] }
});
const { normalizarDatos } = cargarModulo('src/datos/normalizacion.js');

// Cada versión publicada deja aquí su respaldo; los archivos no se editan.
const carpeta = path.join(__dirname, 'fixtures');
const respaldos = fs.readdirSync(carpeta).filter(nombre => /^respaldo-.*\.json$/.test(nombre));

// La versión nueva puede añadir campos, pero no perder ni cambiar los que ya había.
const conserva = (original, actual, ruta) => {
  if (original === null || typeof original !== 'object') return assert.equal(actual, original, ruta);
  assert.ok(actual && typeof actual === 'object', `${ruta} desapareció`);
  if (Array.isArray(original)) assert.equal(actual.length, original.length, `${ruta}.length`);
  // Los cuerpos de las notas se instalan aparte; se comprueban más abajo.
  for (const [clave, valor] of Object.entries(original)) if (clave !== 'contenido') conserva(valor, actual[clave], `${ruta}.${clave}`);
};

test('hay al menos un respaldo de una versión publicada', () => {
  assert.ok(respaldos.includes('respaldo-1.2.0.json'));
});

for (const nombre of respaldos) {
  test(`importa ${nombre} sin perder datos`, async () => {
    const bruto = fs.readFileSync(path.join(carpeta, nombre), 'utf8');
    const original = JSON.parse(bruto).datos;
    const restaurado = await storage.restaurarContenidosRespaldo(storage.importarRespaldo(bruto), {
      clave: 'compatibilidad', sanitizar: html => html, separarImagenes: async html => html,
      generarId: () => 'id-generado', diferirGuardado: true
    });
    conserva(original, normalizarDatos(restaurado.datos), 'datos');
    const notas = [
      ...original.proyectos.flatMap(p => [...p.notas, ...p.notasEliminadas]),
      ...original.semestres.flatMap(s => s.asignaturas.flatMap(a => [...a.notas, ...(a.notasEliminadas || [])]))
    ];
    assert.ok(notas.length);
    assert.ok(notas.every(nota => nota.contenido), 'el respaldo de ejemplo debe traer el texto de cada nota');
    for (const nota of notas) assert.equal(restaurado.contenidos[nota.id], nota.contenido, `contenido de ${nota.id}`);
  });
}
