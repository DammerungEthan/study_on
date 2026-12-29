const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const parser = require('@babel/parser');

const raiz = path.join(__dirname, '..');
const archivos = carpeta => fs.readdirSync(path.join(raiz, carpeta), { withFileTypes: true }).flatMap(e => {
  const ruta = `${carpeta}/${e.name}`;
  return e.isDirectory() ? archivos(ruta) : /\.c?js$/.test(ruta) ? [ruta] : [];
});
// Todas las frases que el código pide traducir: el primer argumento literal de tr().
const frases = lista => {
  const halladas = new Set();
  const ver = nodo => {
    if (!nodo || typeof nodo.type !== 'string') return;
    if (nodo.type === 'CallExpression' && nodo.callee.name === 'tr' && nodo.arguments[0]?.type === 'StringLiteral') halladas.add(nodo.arguments[0].value);
    for (const [clave, valor] of Object.entries(nodo)) if (clave !== 'loc') [].concat(valor).forEach(hijo => hijo && typeof hijo === 'object' && ver(hijo));
  };
  for (const archivo of lista) ver(parser.parse(fs.readFileSync(path.join(raiz, archivo), 'utf8'), { sourceType: 'unambiguous', plugins: ['jsx'] }).program);
  return [...halladas];
};
const marcadores = texto => [...texto.matchAll(/\{\d+\}/g)].map(m => m[0]).sort().join();

const IDIOMAS = ['en', 'pt', 'fr', 'de', 'zh', 'ja'];

for (const [nombre, lista, carpeta] of [
  ['la interfaz', ['App.js', ...archivos('src')], 'src/i18n'],
  ['el proceso de escritorio', archivos('electron'), 'electron/idiomas']
]) {
  for (const idioma of IDIOMAS) {
    test(`toda frase de ${nombre} tiene traducción (${idioma}) con los mismos datos`, () => {
      const tabla = require(path.join(raiz, carpeta, `${idioma}.json`));
      const usadas = frases(lista);
      assert.ok(usadas.length > 100);
      assert.deepEqual(usadas.filter(frase => !(frase in tabla)), []);
      assert.deepEqual(usadas.filter(frase => marcadores(frase) !== marcadores(tabla[frase])), []);
      assert.deepEqual(Object.keys(tabla), Object.keys(require(path.join(raiz, carpeta, 'en.json'))));
    });
  }
}

// La validación de respaldos reconoce un error por un fragmento de su mensaje:
// el fragmento traducido tiene que seguir dentro del mensaje traducido.
test('los fragmentos con que se reconocen errores de respaldo coinciden en cada idioma', () => {
  const pares = [
    ['versión de Study On más nueva', 'Este respaldo fue creado con una versión de Study On más nueva. Actualiza la aplicación para importarlo.'],
    ['formato de respaldo no es compatible', 'El formato de respaldo no es compatible.'],
    ['número de esquema inválido', 'El respaldo declara un número de esquema inválido.'],
    ['versión de aplicación inválida', 'El respaldo declara una versión de aplicación inválida.'],
    ['50 MB', 'El respaldo supera el límite de 50 MB.'],
    ['texto JSON', 'El respaldo debe ser texto JSON.'],
    ['No se pudo instalar el respaldo completo', 'No se pudo instalar el respaldo completo. El perfil anterior se conserva.'],
    ['serie de eventos', 'La serie de eventos «{0}» está incompleta o tiene datos inconsistentes.'],
    ['evento ', 'El color del evento {0} no es válido.'],
    ['El campo ', 'El campo «{0}» debe ser una lista.'],
    ['El respaldo no contiene', 'El respaldo no contiene datos válidos de Study On.'],
    ['La pregunta de estudio', 'La pregunta de estudio {0} tiene un enunciado vacío o demasiado largo.'],
    ['El historial de repasos', 'El historial de repasos supera el límite permitido.']
  ];
  for (const idioma of IDIOMAS) {
    // El proceso de escritorio también devuelve mensajes que la interfaz reconoce.
    const tabla = { ...require(path.join(raiz, 'electron/idiomas', `${idioma}.json`)), ...require(path.join(raiz, 'src/i18n', `${idioma}.json`)) };
    assert.deepEqual(pares.filter(([parte, mensaje]) => !tabla[mensaje].includes(tabla[parte])).map(([parte]) => `${idioma}: ${parte}`), []);
  }
});
