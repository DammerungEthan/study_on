const { app, BrowserWindow, protocol, ipcMain, dialog } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const carpetaAplicacion = path.resolve(__dirname, '..');

app.setName('Study On');
protocol.registerSchemesAsPrivileged([{
  scheme: 'study-on',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true }
}]);

const tiposMime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8'
};

function registrarProtocoloLocal() {
  const carpetaWeb = path.join(carpetaAplicacion, 'dist');
  protocol.handle('study-on', async solicitud => {
    let rutaSolicitada;
    try {
      rutaSolicitada = decodeURIComponent(new URL(solicitud.url).pathname);
    } catch {
      return new Response('Solicitud inválida', { status: 400 });
    }

    const rutaRelativa = rutaSolicitada === '/' ? 'index.html' : rutaSolicitada.replace(/^\/+/, '');
    const archivo = path.resolve(carpetaWeb, rutaRelativa);
    if (!archivo.startsWith(`${path.resolve(carpetaWeb)}${path.sep}`) && archivo !== path.join(carpetaWeb, 'index.html')) {
      return new Response('Acceso denegado', { status: 403 });
    }

    try {
      const contenido = await fs.promises.readFile(archivo);
      return new Response(contenido, { status: 200, headers: {
        'Content-Type': tiposMime[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff'
      } });
    } catch {
      return new Response('Archivo no encontrado', { status: 404 });
    }
  });
}

async function abrirVentana() {
  const ventana = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 640,
    title: 'Study On',
    backgroundColor: '#0B1020',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('did-fail-load', (_evento, codigo, descripcion, url) => {
    console.error(`No se pudo cargar ${url} (${codigo}): ${descripcion}`);
  });
  await ventana.loadURL('study-on://app/');

  if (process.env.STUDY_ON_WATCH === '1') observarCambios(ventana);
}

function observarCambios(ventana) {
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
    const proceso = spawn('npx', ['expo', 'export', '--platform', 'web'], {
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
      if (error.code !== 'ENOENT') console.warn(`No se pudo observar ${archivo}:`, error.message);
    }
  }

  for (const carpeta of carpetas) {
    try {
      observadores.push(fs.watch(path.join(carpetaAplicacion, carpeta), (_tipo, nombre) => programar(carpeta, nombre)));
    } catch (error) {
      console.warn(`No se pudo observar ${carpeta}:`, error.message);
    }
  }

  ventana.once('closed', () => {
    cerrada = true;
    clearTimeout(temporizador);
    observadores.forEach(observador => observador.close());
  });
}

app.whenReady().then(async () => {
  registrarProtocoloLocal();
  await abrirVentana();
}).catch(error => {
  console.error('No se pudo iniciar Study On:', error);
  app.quit();
});

app.on('window-all-closed', () => app.quit());

ipcMain.handle('show-save-dialog', async (event, options) => {
  const { webContents } = event.sender;
  const ventana = BrowserWindow.fromWebContents(webContents);
  return dialog.showSaveDialog(ventana || undefined, options);
});

ipcMain.handle('save-file', async (event, { filePath, content }) => {
  await fs.promises.writeFile(filePath, content, 'utf8');
  return { success: true };
});

ipcMain.handle('export-pdf', async (event, { html, filePath }) => {
  const { webContents } = event.sender;
  const pdfBuffer = await webContents.printToPDF({
    landscape: false,
    displayHeaderFooter: false,
    printBackground: true,
    preferCSSPageSize: true,
  });
  await fs.promises.writeFile(filePath, pdfBuffer);
  return { success: true };
});
