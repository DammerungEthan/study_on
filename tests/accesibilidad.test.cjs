const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const raiz = path.join(__dirname, '..', 'src');
const archivos = carpeta => fs.readdirSync(carpeta, { withFileTypes: true }).flatMap(e => e.isDirectory()
  ? archivos(path.join(carpeta, e.name)) : e.name.endsWith('.js') ? [path.join(carpeta, e.name)] : []);

// react-native-web ignora accessibilityState: sin aria-* el lector de pantalla no se entera.
test('todo estado accesible llega también a la versión de escritorio', () => {
  const mudos = [];
  for (const archivo of archivos(raiz)) {
    traverse(parser.parse(fs.readFileSync(archivo, 'utf8'), { sourceType: 'unambiguous', plugins: ['jsx'] }), {
      JSXAttribute(p) {
        if (p.node.name.name !== 'accessibilityState') return;
        const aria = p.parent.attributes.some(a => /^aria-(checked|selected|pressed|expanded|disabled)$/.test(a.name?.name));
        if (!aria) mudos.push(`${path.basename(archivo)}:${p.node.loc.start.line}`);
      }
    });
  }
  assert.deepEqual(mudos, []);
});
