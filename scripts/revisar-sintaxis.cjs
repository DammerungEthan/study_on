const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const raiz = path.resolve(__dirname, '..');
const ignorar = new Set(['node_modules', 'dist', 'release', '.expo', '.git']);
const archivos = [];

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
let fallos = 0;
for (const archivo of archivos) {
  try {
    const codigo = fs.readFileSync(archivo, 'utf8');
    // Parsear JSX/ESM requiere Babel/Expo; para módulos CommonJS de Electron
    // comprobamos sintaxis con Node y Expo valida el resto en `npm run check`.
    if (archivo.includes(`${path.sep}electron${path.sep}`) || archivo.endsWith('.cjs')) new vm.Script(codigo, { filename: archivo });
  } catch (error) {
    fallos += 1;
    console.error(`${path.relative(raiz, archivo)}: ${error.message}`);
  }
}

if (fallos) process.exitCode = 1;
else console.log(`Sintaxis Node correcta; ${archivos.length} fuentes JavaScript localizadas.`);
