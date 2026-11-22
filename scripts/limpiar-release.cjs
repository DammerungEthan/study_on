const fs = require('node:fs');
const path = require('node:path');

const objetivo = path.resolve(__dirname, '..', 'release', 'linux-unpacked');
const raizRelease = path.resolve(__dirname, '..', 'release');
if (!objetivo.startsWith(`${raizRelease}${path.sep}`)) throw new Error('Ruta de limpieza fuera de release/.');
if (!fs.existsSync(objetivo)) {
  console.log('No hay release/linux-unpacked para limpiar.');
  process.exit(0);
}
fs.rmSync(objetivo, { recursive: true, force: true });
console.log('Se eliminó solo release/linux-unpacked. Ejecuta npm run pack:linux para regenerarlo.');
