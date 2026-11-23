const fs = require('node:fs');
const path = require('node:path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const raiz = path.resolve(__dirname, '..');
const ignorar = new Set(['node_modules', 'dist', 'release', '.expo', '.git']);
const archivos = [];
const fallos = [];

function recorrer(carpeta) {
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    if (entrada.isDirectory()) {
      if (!ignorar.has(entrada.name) && !entrada.name.startsWith('.')) recorrer(path.join(carpeta, entrada.name));
      continue;
    }
    if (/\.(js|cjs)$/.test(entrada.name) && !entrada.name.endsWith('.bak')) archivos.push(path.join(carpeta, entrada.name));
  }
}

recorrer(raiz);
for (const archivo of archivos) {
  const relativo = path.relative(raiz, archivo);
  try {
    const ast = parser.parse(fs.readFileSync(archivo, 'utf8'), {
      sourceType: 'unambiguous',
      sourceFilename: relativo,
      plugins: ['jsx']
    });
    traverse(ast, {
      DebuggerStatement(ruta) {
        fallos.push(`${relativo}:${ruta.node.loc.start.line}: quita la instrucción debugger.`);
      },
      CallExpression(ruta) {
        if (ruta.get('callee').isIdentifier({ name: 'eval' }) && !ruta.scope.hasBinding('eval')) {
          fallos.push(`${relativo}:${ruta.node.loc.start.line}: no se permite eval directo.`);
        }
      }
    });
  } catch (error) {
    fallos.push(`${relativo}: ${error.message}`);
  }
}

if (fallos.length) {
  fallos.forEach(fallo => console.error(fallo));
  process.exitCode = 1;
} else {
  console.log(`AST válido; ${archivos.length} archivos JS/JSX revisados (sin debugger ni eval directo).`);
}
