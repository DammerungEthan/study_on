const { app, BrowserWindow, protocol, ipcMain, dialog, safeStorage } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const carpetaAplicacion = path.resolve(__dirname, '..');
const REPOSITORIO_GITHUB = { owner: 'DammerungEthan', repo: 'study_on' };
const RUTA_RESPALDO_GITHUB = 'study-on-data/respaldo.json';
const ARCHIVO_TOKEN_GITHUB = () => path.join(app.getPath('userData'), 'github-token.enc');
const ARCHIVO_CONFIG_GITHUB = () => path.join(app.getPath('userData'), 'github-sync.json');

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

async function leerConfigGithub() {
  try {
    return JSON.parse(await fs.promises.readFile(ARCHIVO_CONFIG_GITHUB(), 'utf8'));
  } catch {
    return { branch: 'main', lastSha: null, lastPayloadHash: null, lastSyncedAt: null };
  }
}

async function guardarConfigGithub(config) {
  await fs.promises.mkdir(app.getPath('userData'), { recursive: true });
  await fs.promises.writeFile(ARCHIVO_CONFIG_GITHUB(), JSON.stringify(config, null, 2), { mode: 0o600 });
}

async function leerTokenGithub() {
  try {
    const cifrado = await fs.promises.readFile(ARCHIVO_TOKEN_GITHUB());
    return (await safeStorage.decryptStringAsync(cifrado)).result;
  } catch {
    return null;
  }
}

async function solicitudGithub(ruta, token, opciones = {}) {
  const respuesta = await fetch(`https://api.github.com${ruta}`, {
    ...opciones,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Study-On-Desktop',
      ...(opciones.headers || {})
    }
  });
  const texto = await respuesta.text();
  let cuerpo = null;
  try { cuerpo = texto ? JSON.parse(texto) : null; } catch {}
  if (!respuesta.ok) {
    const mensaje = respuesta.status === 401 ? 'Token inválido o vencido.'
      : respuesta.status === 403 ? 'GitHub rechazó el acceso. Revisa los permisos Contents y el límite de solicitudes.'
        : respuesta.status === 404 ? 'No se encontró el repositorio, la rama o el archivo de respaldo.'
          : cuerpo?.message || `GitHub respondió HTTP ${respuesta.status}.`;
    const error = new Error(mensaje);
    error.status = respuesta.status;
    throw error;
  }
  return cuerpo;
}

async function obtenerArchivoGithub(token, branch) {
  const ruta = `/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}/contents/${RUTA_RESPALDO_GITHUB}?ref=${encodeURIComponent(branch)}`;
  try {
    return await solicitudGithub(ruta, token);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

ipcMain.handle('github:status', async () => {
  const config = await leerConfigGithub();
  const backend = process.platform === 'linux' && safeStorage.getSelectedStorageBackend
    ? safeStorage.getSelectedStorageBackend()
    : 'sistema';
  return {
    conectado: Boolean(await leerTokenGithub()),
    almacenamientoSeguro: backend !== 'basic_text',
    backend,
    branch: config.branch || 'main',
    ruta: RUTA_RESPALDO_GITHUB,
    ultimaSincronizacion: config.lastSyncedAt || null
  };
});

ipcMain.handle('github:conectar', async (_evento, tokenEntrada) => {
  const token = String(tokenEntrada || '').trim();
  if (token.length < 20) throw new Error('Pega un token personal de acceso de GitHub válido.');
  if (typeof safeStorage.isAsyncEncryptionAvailable !== 'function' || !await safeStorage.isAsyncEncryptionAvailable()) {
    throw new Error('No hay una bóveda segura del sistema disponible para guardar el token.');
  }
  if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text') {
    throw new Error('Linux no tiene una bóveda de contraseñas activa. Configura GNOME Keyring, KWallet o Secret Service y vuelve a intentarlo.');
  }

  const repo = await solicitudGithub(`/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}`, token);
  if (repo.private !== true) throw new Error('El repositorio configurado no es privado; no se guardó el token.');
  const branch = repo.default_branch || 'main';
  const cifrado = await safeStorage.encryptStringAsync(token);
  await fs.promises.mkdir(app.getPath('userData'), { recursive: true });
  await fs.promises.writeFile(ARCHIVO_TOKEN_GITHUB(), cifrado, { mode: 0o600 });
  const config = await leerConfigGithub();
  await guardarConfigGithub({ ...config, branch });
  return { conectado: true, branch, ruta: RUTA_RESPALDO_GITHUB };
});

ipcMain.handle('github:desconectar', async () => {
  await Promise.all([
    fs.promises.unlink(ARCHIVO_TOKEN_GITHUB()).catch(() => {}),
    fs.promises.unlink(ARCHIVO_CONFIG_GITHUB()).catch(() => {})
  ]);
  return { conectado: false };
});

ipcMain.handle('github:sincronizar', async (_evento, { contenido, forzar = false } = {}) => {
  const token = await leerTokenGithub();
  if (!token) throw new Error('Conecta primero tu cuenta/token de GitHub.');
  if (typeof contenido !== 'string' || !contenido) throw new Error('No hay datos de Study On para sincronizar.');
  if (Buffer.byteLength(contenido, 'utf8') > 50 * 1024 * 1024) throw new Error('El respaldo supera el máximo de 50 MB para esta sincronización. Reduce o exporta aparte las imágenes grandes.');
  let paquete;
  try { paquete = JSON.parse(contenido); } catch { throw new Error('El respaldo de Study On no es un JSON válido.'); }
  if (paquete?.formato !== 'study-on-respaldo' || !paquete.datos) throw new Error('El contenido no tiene el formato de respaldo de Study On.');

  const config = await leerConfigGithub();
  const branch = config.branch || 'main';
  const existente = await obtenerArchivoGithub(token, branch);
  const shaRemoto = existente?.sha || null;
  if (!forzar && shaRemoto !== (config.lastSha || null)) {
    return { conflicto: true, branch, ruta: RUTA_RESPALDO_GITHUB };
  }

  const hashContenido = crypto.createHash('sha256').update(contenido).digest('hex');
  if (shaRemoto && hashContenido === config.lastPayloadHash) {
    return { ok: true, sinCambios: true, ultimaSincronizacion: config.lastSyncedAt || null };
  }

  const ruta = `/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}/contents/${RUTA_RESPALDO_GITHUB}`;
  const respuesta = await solicitudGithub(ruta, token, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `Actualiza respaldo Study On (${new Date().toISOString()})`,
      content: Buffer.from(contenido, 'utf8').toString('base64'),
      branch,
      ...(shaRemoto ? { sha: shaRemoto } : {})
    })
  });
  const ahora = new Date().toISOString();
  await guardarConfigGithub({ ...config, branch, lastSha: respuesta.content?.sha || null, lastPayloadHash: hashContenido, lastSyncedAt: ahora });
  return { ok: true, ultimaSincronizacion: ahora, commit: respuesta.commit?.sha || null };
});

ipcMain.handle('github:descargar', async () => {
  const token = await leerTokenGithub();
  if (!token) throw new Error('Conecta primero tu cuenta/token de GitHub.');
  const config = await leerConfigGithub();
  const branch = config.branch || 'main';
  const archivo = await obtenerArchivoGithub(token, branch);
  if (!archivo) throw new Error('Todavía no hay un respaldo de Study On en GitHub.');
  let contenido;
  if (archivo.content && archivo.encoding === 'base64') {
    contenido = Buffer.from(archivo.content.replace(/\s/g, ''), 'base64').toString('utf8');
  } else {
    const urlRaw = `https://api.github.com/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}/contents/${RUTA_RESPALDO_GITHUB}?ref=${encodeURIComponent(branch)}`;
    const respuesta = await fetch(urlRaw, { headers: { Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Study-On-Desktop' } });
    if (!respuesta.ok) throw new Error(`No se pudo descargar el respaldo (HTTP ${respuesta.status}).`);
    contenido = await respuesta.text();
  }
  const hashContenido = crypto.createHash('sha256').update(contenido).digest('hex');
  await guardarConfigGithub({ ...config, branch, lastSha: archivo.sha, lastPayloadHash: hashContenido, lastSyncedAt: new Date().toISOString() });
  return { contenido };
});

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

ipcMain.handle('show-save-dialog', async (event, options = {}) => {
  const ventana = BrowserWindow.fromWebContents(event.sender);
  const opciones = { ...options };
  if (opciones.defaultPath && !path.isAbsolute(opciones.defaultPath)) {
    opciones.defaultPath = path.join(app.getPath('documents'), opciones.defaultPath);
  }
  return ventana ? dialog.showSaveDialog(ventana, opciones) : dialog.showSaveDialog(opciones);
});

ipcMain.handle('save-file', async (event, { filePath, content }) => {
  await fs.promises.writeFile(filePath, content, 'utf8');
  return { success: true };
});

ipcMain.handle('katex-css', async () => {
  const carpetaKatex = path.join(carpetaAplicacion, 'node_modules', 'katex', 'dist');
  let css = '';
  let carpetaFuentes = path.join(carpetaKatex, 'fonts');

  try {
    css = await fs.promises.readFile(path.join(carpetaKatex, 'katex.min.css'), 'utf8');
  } catch {
    // En paquetes sin node_modules, usar el CSS que Expo exportó a dist.
    const carpetaCss = path.join(carpetaAplicacion, 'dist', '_expo', 'static', 'css');
    try {
      const archivos = await fs.promises.readdir(carpetaCss);
      const archivo = archivos.find(nombre => nombre.startsWith('katex') && nombre.endsWith('.css'));
      if (archivo) {
        css = await fs.promises.readFile(path.join(carpetaCss, archivo), 'utf8');
        carpetaFuentes = path.join(carpetaCss, 'fonts');
      }
    } catch {}
  }

  if (!css) return '';

  const mimes = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' };
  const fuentes = [...new Set(
    [...css.matchAll(/url\(["']?fonts\/([^"')]+)["']?\)/g)].map(coincidencia => coincidencia[1])
  )];

  for (const nombre of fuentes) {
    try {
      let datos;
      try {
        datos = await fs.promises.readFile(path.join(carpetaFuentes, nombre));
      } catch {
        datos = await fs.promises.readFile(path.join(carpetaKatex, 'fonts', nombre));
      }
      const mime = mimes[path.extname(nombre).toLowerCase()] || 'application/octet-stream';
      css = css.split(`fonts/${nombre}`).join(`data:${mime};base64,${datos.toString('base64')}`);
    } catch {
      // Si falta una fuente, se conserva la referencia original.
    }
  }

  return css;
});

ipcMain.handle('export-pdf', async (event, { html, filePath }) => {
  // Se renderiza el HTML de la nota en una ventana oculta y se imprime a PDF,
  // en lugar de imprimir la interfaz completa de la aplicación.
  const ventanaPdf = new BrowserWindow({
    show: false,
    backgroundColor: '#ffffff',
    webPreferences: { javascript: false, sandbox: true }
  });

  const archivoTemporal = path.join(app.getPath('temp'), `study-on-export-${Date.now()}.html`);

  try {
    await fs.promises.writeFile(archivoTemporal, html, 'utf8');
    await ventanaPdf.loadFile(archivoTemporal);
    // Pequeña espera para que imágenes y fuentes terminen de renderizarse.
    await new Promise(resolve => setTimeout(resolve, 900));
    const pdfBuffer = await ventanaPdf.webContents.printToPDF({
      landscape: false,
      displayHeaderFooter: false,
      printBackground: true,
      preferCSSPageSize: true,
    });
    await fs.promises.writeFile(filePath, pdfBuffer);
    return { success: true };
  } finally {
    ventanaPdf.destroy();
    fs.promises.unlink(archivoTemporal).catch(() => {});
  }
});
