const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { importarApkg, leerEntradasZip, htmlAtexto, extraerOclusiones } = require('../electron/importar-apkg.cjs');

const crcTabla = Array.from({ length: 256 }, (_, n) => {
  let valor = n;
  for (let bit = 0; bit < 8; bit += 1) valor = valor & 1 ? 0xedb88320 ^ (valor >>> 1) : valor >>> 1;
  return valor >>> 0;
});
const crc32 = datos => {
  let crc = 0xffffffff;
  for (const byte of datos) crc = crcTabla[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

function zipAlmacenado(archivos) {
  const locales = [];
  const centrales = [];
  let offset = 0;
  for (const [nombre, bruto] of Object.entries(archivos)) {
    const nombreBytes = Buffer.from(nombre);
    const datos = Buffer.isBuffer(bruto) ? bruto : Buffer.from(bruto);
    const crc = crc32(datos);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); local.writeUInt32LE(crc, 14); local.writeUInt32LE(datos.length, 18);
    local.writeUInt32LE(datos.length, 22); local.writeUInt16LE(nombreBytes.length, 26);
    locales.push(local, nombreBytes, datos);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8); central.writeUInt16LE(0, 10); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(datos.length, 20); central.writeUInt32LE(datos.length, 24);
    central.writeUInt16LE(nombreBytes.length, 28); central.writeUInt32LE(offset, 42);
    centrales.push(central, nombreBytes);
    offset += local.length + nombreBytes.length + datos.length;
  }
  const centralBytes = Buffer.concat(centrales);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(Object.keys(archivos).length, 8);
  eocd.writeUInt16LE(Object.keys(archivos).length, 10); eocd.writeUInt32LE(centralBytes.length, 12); eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locales, centralBytes, eocd]);
}

function crearColeccion() {
  const temporal = fs.mkdtempSync(path.join(os.tmpdir(), 'study-on-apkg-test-'));
  const archivo = path.join(temporal, 'collection.sqlite');
  const db = new DatabaseSync(archivo);
  db.exec('CREATE TABLE col(models TEXT); CREATE TABLE notes(id INTEGER, mid INTEGER, flds TEXT, tags TEXT); CREATE TABLE cards(nid INTEGER, ord INTEGER);');
  const modelo = { 1: { name: 'Básico', type: 0, flds: [{ name: 'Front' }, { name: 'Back' }] } };
  db.prepare('INSERT INTO col(models) VALUES (?)').run(JSON.stringify(modelo));
  db.prepare('INSERT INTO notes(id, mid, flds, tags) VALUES (?, ?, ?, ?)').run(10, 1, '<b>¿Qué es un límite?</b><img src="grafico.png">\x1fUna función se aproxima a un valor. $$x^2$$', 'calculo repaso');
  db.prepare('INSERT INTO cards(nid, ord) VALUES (?, ?)').run(10, 0);
  db.close();
  const contenido = fs.readFileSync(archivo);
  fs.rmSync(temporal, { recursive: true, force: true });
  return contenido;
}

test('lee solo los archivos del ZIP y comprueba el CRC', () => {
  const zip = zipAlmacenado({ uno: 'hola' });
  assert.equal(leerEntradasZip(zip).get('uno').toString(), 'hola');
  const corrupto = Buffer.from(zip);
  corrupto[40] ^= 1;
  assert.throws(() => leerEntradasZip(corrupto), /integridad|dañado/);
});

test('importa tarjetas básicas, etiquetas e imágenes permitidas desde .apkg', () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
  const apkg = zipAlmacenado({
    'collection.anki2': crearColeccion(),
    media: JSON.stringify({ 0: 'grafico.png' }),
    0: png
  });
  const mazo = importarApkg(apkg);
  assert.equal(mazo.tarjetas.length, 1);
  assert.equal(mazo.tarjetas[0].pregunta, '¿Qué es un límite?');
  assert.match(mazo.tarjetas[0].respuesta, /Una función se aproxima/);
  assert.equal(mazo.tarjetas[0].tema, 'calculo repaso');
  assert.equal(mazo.tarjetas[0].imagenesPregunta.length, 1);
  assert.match(mazo.tarjetas[0].imagenesPregunta[0], /^data:image\/png;base64,/);
  assert.deepEqual(mazo.mediosOmitidos, []);
});

test('convierte texto Anki a texto plano y elimina contenido activo', () => {
  assert.equal(htmlAtexto('<p>Hola &amp; mundo</p><script>alert(1)</script>'), 'Hola & mundo');
});

test('interpreta regiones nativas de Image Occlusion solo para la tarjeta correspondiente', () => {
  const campo = '{{c1::image-occlusion:rect:top=.1:left=.2:width=.3:height=.4}} {{c2::image-occlusion:ellipse:top=.5:left=.6:width=.2:height=.1}}';
  const geometriaBasica = regiones => regiones.map(({ tipo, top, left, width, height, texto }) => ({ tipo, top, left, width, height, texto }));
  assert.deepEqual(geometriaBasica(extraerOclusiones(campo, 0)), [{ tipo: 'rect', top: 0.1, left: 0.2, width: 0.3, height: 0.4, texto: '' }]);
  assert.deepEqual(geometriaBasica(extraerOclusiones(campo, 1)), [{ tipo: 'ellipse', top: 0.5, left: 0.6, width: 0.2, height: 0.1, texto: '' }]);
});
