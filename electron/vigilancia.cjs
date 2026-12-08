// Watcher de desarrollo: recompila y recarga la ventana tras cambios de fuente.
const path = require('node:path');

function observarCambios({ ventana, carpetaAplicacion, fs, spawn }) {
  const carpetas = ['src', 'src/pantallas', 'src/componentes', 'src/datos'];
  const archivos = ['App.js', 'app.json', 'package.json', 'babel.config.js', 'metro.config.js', 'tsconfig.json'];
  const carpetasGeneradas = new Set(['dist', 'node_modules', '.expo', '.git', 'release', 'web-build']);
  const observadores = [];
  let temporizador;
  let compilando = false;
  let compilarOtraVez = false;
  let cerrada = false;

  const compilar = () => {
    if (cerrada || ventana.isDestroyed()) return;
    if (compilando) {
      compilarOtraVez = true;
      return;
    }
    compilando = true;
    console.log('Cambios detectados. Actualizando la app…');
    const cliExpo = path.join(carpetaAplicacion, 'node_modules', 'expo', 'bin', 'cli');
    const proceso = spawn(process.execPath, [cliExpo, 'export', '--platform', 'web'], {
      cwd: carpetaAplicacion,
      env: { ...process.env, CI: '1' },
      stdio: 'inherit'
    });
    proceso.on('close', codigo => {
      compilando = false;
      if (codigo === 0 && !cerrada && !ventana.isDestroyed()) {
        ventana.webContents.reload();
        console.log('App actualizada.');
      } else if (codigo !== 0) {
        console.error(`La compilación terminó con código ${codigo}.`);
      }
      if (compilarOtraVez && !cerrada) {
        compilarOtraVez = false;
        temporizador = setTimeout(compilar, 700);
      }
    });
  };

  const programar = (ruta, nombre) => {
    const partes = `${ruta}/${String(nombre || '')}`.split(/[\\/]+/);
    if (partes.some(parte => carpetasGeneradas.has(parte) || parte.startsWith('.'))) return;
    clearTimeout(temporizador);
    temporizador = setTimeout(compilar, 700);
  };

  for (const archivo of archivos) {
    try {
      observadores.push(fs.watch(path.join(carpetaAplicacion, archivo), () => programar('.', archivo)));
    } catch (error) {
      if (error.code !== 'ENOENT') console.warn('No se pudo observar un archivo de desarrollo.', error?.name || 'Error');
    }
  }

  for (const carpeta of carpetas) {
    try {
      observadores.push(fs.watch(path.join(carpetaAplicacion, carpeta), (_tipo, nombre) => programar(carpeta, nombre)));
    } catch (error) {
      console.warn('No se pudo observar una carpeta de desarrollo.', error?.name || 'Error');
    }
  }

  ventana.once('closed', () => {
    cerrada = true;
    clearTimeout(temporizador);
    observadores.forEach(observador => observador.close());
  });
}


module.exports = { observarCambios };
