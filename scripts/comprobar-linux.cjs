const fs = require('node:fs');
const path = require('node:path');

function comprobarEntornoLinux({ plataforma = process.platform, arquitectura = process.arch, raiz = path.resolve(__dirname, '..') } = {}) {
  if (plataforma !== 'linux') throw new Error(`La distribución AppImage requiere Linux; sistema detectado: ${plataforma}.`);
  if (!['x64', 'arm64'].includes(arquitectura)) throw new Error(`Arquitectura no configurada para Electron Linux: ${arquitectura}. Usa x64 o arm64.`);
  const requeridos = [
    ['Expo CLI', 'node_modules/expo/bin/cli'],
    ['Electron CLI', 'node_modules/electron/cli.js'],
    ['Electron Builder CLI', 'node_modules/electron-builder/cli.js'],
    ['Icono Linux', 'build/icon.png']
  ];
  const faltantes = requeridos.filter(([, relativo]) => !fs.existsSync(path.join(raiz, relativo))).map(([nombre]) => nombre);
  if (faltantes.length) throw new Error(`Faltan componentes para la build Linux: ${faltantes.join(', ')}. Ejecuta npm ci en este sistema; no reutilices node_modules de Windows.`);
  return { plataforma, arquitectura };
}

if (require.main === module) {
  try {
    const { plataforma, arquitectura } = comprobarEntornoLinux();
    console.log(`Entorno Linux listo (${arquitectura}). Los CLIs se ejecutarán mediante Node, no por node_modules/.bin.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { comprobarEntornoLinux };
