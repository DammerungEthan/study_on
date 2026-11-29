const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { mapaMentalVacio, normalizarMapaMental, validarMapaMental, validarJsonMapaMental, crearHtmlMapaMental, decodificarMapaMental } = cargarModulo('src/datos/mapasMentales.js');

test('el mapa inicial tiene tema central e IDs únicos para todas las ideas', () => {
  const mapa = mapaMentalVacio();
  assert.equal(validarMapaMental(mapa), '');
  const ids = [...mapa.ramas.map(rama => rama.id), ...mapa.ramas.flatMap(rama => rama.hijos.map(hijo => hijo.id))];
  assert.equal(new Set(ids).size, ids.length);
});

test('normaliza estructuras incompletas, limita su tamaño y repara IDs repetidos', () => {
  const mapa = normalizarMapaMental({
    centro: '  ',
    ramas: Array.from({ length: 20 }, (_, indice) => ({ id: 'duplicado', texto: 'x'.repeat(140), hijos: Array.from({ length: 10 }, () => ({ id: 'duplicado', texto: 'subidea' })) }))
  });
  assert.equal(mapa.centro, 'Tema central');
  assert.equal(mapa.ramas.length, 12);
  assert.ok(mapa.ramas.every(rama => rama.texto.length === 120 && rama.hijos.length === 6));
  const ids = [...mapa.ramas.map(rama => rama.id), ...mapa.ramas.flatMap(rama => rama.hijos.map(hijo => hijo.id))];
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(validarMapaMental(mapa), '');
});

test('rechaza tema vacío, formato incompatible y valores fuera de límite', () => {
  assert.match(validarMapaMental({ version: 1, centro: ' ', ramas: [] }), /tema central/i);
  assert.match(validarMapaMental({ version: 2, centro: 'Tema', ramas: [] }), /versión/i);
  assert.match(validarMapaMental({ version: 1, centro: 'Tema', ramas: Array.from({ length: 13 }, () => ({ texto: '', hijos: [] })) }), /12 ramas/i);
  assert.match(validarMapaMental({ version: 1, centro: 'Tema', ramas: [{ texto: '', hijos: Array.from({ length: 7 }, () => ({ texto: 'hijo' })) }] }), /6 subideas/i);
  assert.equal(validarJsonMapaMental('%not-json'), false);
  assert.equal(validarJsonMapaMental('x'.repeat(150001)), false);
});

test('serializa contenido escapado y permite abrir el mismo mapa para editarlo', () => {
  const modelo = { version: 1, centro: 'Física <óptica>', ramas: [{ id: 'r', texto: 'Luz & lentes', hijos: [{ id: 'h', texto: 'Snell < n' }] }] };
  const html = crearHtmlMapaMental(modelo);
  assert.match(html, /Física &lt;óptica&gt;/);
  assert.match(html, /Luz &amp; lentes/);
  const atributo = html.match(/data-mindmap-json="([^"]+)"/)[1];
  assert.ok(decodificarMapaMental(atributo), 'el atributo codificado que inserta el editor debe seguir siendo legible tras el saneamiento');
  assert.deepEqual(decodificarMapaMental(atributo), modelo);
  assert.equal(decodificarMapaMental('corrupto'), null);
  assert.equal(decodificarMapaMental('x'.repeat(450001)), null);
});
