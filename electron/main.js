const { app, BrowserWindow, protocol, ipcMain, dialog, safeStorage, session } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { crearOpcionesDialogoGuardar, resolverRutaProtocolo, esOrigenApp } = require('./utilidades.cjs');
const { sincronizarRespaldo } = require('./sincronizar-respaldo.cjs');
const { exportarHtmlPdf } = require('./exportar-pdf.cjs');
const { observarCambios } = require('./vigilancia.cjs');
const { instalarCierreSeguro } = require('./cierre-seguro.cjs');
const { solicitarTextoConTiempo } = require('./http-seguro.cjs');
const carpetaAplicacion = path.resolve(__dirname, '..');
const REPOSITORIO_GITHUB = { owner: 'DammerungEthan', repo: 'study_on' };
const RUTA_RESPALDO_GITHUB = 'study-on-data/respaldo.json';
const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;
const ARCHIVO_TOKEN_GITHUB = () => path.join(app.getPath('userData'), 'github-token.enc');
const ARCHIVO_CONFIG_GITHUB = () => path.join(app.getPath('userData'), 'github-sync.json');

async function crearDirectorioPrivadoLinux(ruta) {
  await fs.promises.mkdir(ruta, { recursive: true, mode: 0o700 });
  if (process.platform === 'linux') await fs.promises.chmod(ruta, 0o700);
}

async function guardarArchivoPrivado(ruta, contenido, opciones = {}) {
  const opcionesNormalizadas = typeof opciones === 'string' ? { encoding: opciones } : opciones;
  await fs.promises.writeFile(ruta, contenido, { ...opcionesNormalizadas, mode: 0o600 });
  if (process.platform === 'linux') await fs.promises.chmod(ruta, 0o600);
}

async function asegurarAlmacenamientoPrivadoLinux() {
  if (process.platform !== 'linux') return;
  const carpetaUsuario = app.getPath('userData');
  await crearDirectorioPrivadoLinux(carpetaUsuario);
  for (const archivo of [ARCHIVO_TOKEN_GITHUB(), ARCHIVO_CONFIG_GITHUB()]) {
    try {
      const informacion = await fs.promises.lstat(archivo);
      if (!informacion.isFile()) throw new Error(`El archivo de configuración ${path.basename(archivo)} no es un archivo regular.`);
      await fs.promises.chmod(archivo, 0o600);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
}

const POLITICA_CSP = [
  "default-src 'self' study-on:",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join('; ');

function comprobarEmisorApp(evento) {
  if (!evento.senderFrame || !evento.sender.mainFrame || evento.senderFrame !== evento.sender.mainFrame) {
    throw new Error('La solicitud IPC debe originarse en el documento principal de Study On.');
  }
  if (!esOrigenApp(evento.senderFrame.url)) {
    throw new Error('Origen no autorizado para esta operación.');
  }
}

function configurarPermisosSesion() {
  session.defaultSession.setPermissionRequestHandler((webContents, permiso, responder, detalles = {}) => {
    const urlSolicitante = detalles.requestingUrl || webContents?.getURL?.();
    const urlPrincipal = webContents?.mainFrame?.url || webContents?.getURL?.();
    const esNotificacionApp = permiso === 'notifications'
      && detalles.isMainFrame !== false
      && esOrigenApp(urlSolicitante)
      && esOrigenApp(urlPrincipal);
    responder(esNotificacionApp);
  });
  session.defaultSession.setPermissionCheckHandler((webContents, permiso, origen) => {
    const urlPrincipal = webContents?.mainFrame?.url || webContents?.getURL?.();
    return permiso === 'notifications' && esOrigenApp(origen) && esOrigenApp(urlPrincipal);
  });
}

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
    if (solicitud.method !== 'GET') {
      return new Response('Método no permitido', { status: 405, headers: { Allow: 'GET' } });
    }
    let rutaSolicitada;
    try {
      const url = new URL(solicitud.url);
      if (!esOrigenApp(url.href)) return new Response('Origen no autorizado', { status: 403 });
      rutaSolicitada = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Solicitud inválida', { status: 400 });
    }

    const archivo = resolverRutaProtocolo(carpetaWeb, rutaSolicitada);
    if (!archivo) {
      return new Response('Acceso denegado', { status: 403 });
    }

    try {
      const contenido = await fs.promises.readFile(archivo);
      return new Response(contenido, { status: 200, headers: {
        'Content-Type': tiposMime[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'DENY',
        'Content-Security-Policy': POLITICA_CSP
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
  await crearDirectorioPrivadoLinux(app.getPath('userData'));
  await guardarArchivoPrivado(ARCHIVO_CONFIG_GITHUB(), JSON.stringify(config, null, 2), 'utf8');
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
  const { respuesta, texto } = await solicitarTextoConTiempo(fetch, `https://api.github.com${ruta}`, {
    ...opciones,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'Study-On-Desktop',
      ...(opciones.headers || {})
    }
  });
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

ipcMain.handle('github:status', async evento => {
  comprobarEmisorApp(evento);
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

ipcMain.handle('github:conectar', async (evento, tokenEntrada) => {
  comprobarEmisorApp(evento);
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
  await crearDirectorioPrivadoLinux(app.getPath('userData'));
  await guardarArchivoPrivado(ARCHIVO_TOKEN_GITHUB(), cifrado);
  const config = await leerConfigGithub();
  await guardarConfigGithub({ ...config, branch });
  return { conectado: true, branch, ruta: RUTA_RESPALDO_GITHUB };
});

ipcMain.handle('github:desconectar', async evento => {
  comprobarEmisorApp(evento);
  await Promise.all([
    fs.promises.unlink(ARCHIVO_TOKEN_GITHUB()).catch(() => {}),
    fs.promises.unlink(ARCHIVO_CONFIG_GITHUB()).catch(() => {})
  ]);
  return { conectado: false };
});

ipcMain.handle('github:sincronizar', async (evento, { contenido, forzar = false } = {}) => {
  comprobarEmisorApp(evento);
  const token = await leerTokenGithub();
  if (!token) throw new Error('Conecta primero tu cuenta/token de GitHub.');
  if (typeof contenido !== 'string' || !contenido) throw new Error('No hay datos de Study On para sincronizar.');
  if (Buffer.byteLength(contenido, 'utf8') > MAX_BYTES_RESPALDO) throw new Error('El respaldo supera el máximo de 50 MB para esta sincronización. Reduce o exporta aparte las imágenes grandes.');
  let paquete;
  try { paquete = JSON.parse(contenido); } catch { throw new Error('El respaldo de Study On no es un JSON válido.'); }
  if (paquete?.formato !== 'study-on-respaldo' || paquete.version !== 1
    || !paquete.datos || typeof paquete.datos !== 'object' || Array.isArray(paquete.datos)) {
    throw new Error('El contenido no tiene el formato de respaldo de Study On.');
  }

  const config = await leerConfigGithub();
  return sincronizarRespaldo({
    contenido, forzar, config, repo: REPOSITORIO_GITHUB, ruta: RUTA_RESPALDO_GITHUB,
    obtenerArchivo: branch => obtenerArchivoGithub(token, branch),
    solicitar: (url, opciones) => solicitudGithub(url, token, opciones),
    guardarConfig: guardarConfigGithub
  });
});

ipcMain.handle('github:descargar', async evento => {
  comprobarEmisorApp(evento);
  const token = await leerTokenGithub();
  if (!token) throw new Error('Conecta primero tu cuenta/token de GitHub.');
  const config = await leerConfigGithub();
  const branch = config.branch || 'main';
  const archivo = await obtenerArchivoGithub(token, branch);
  if (!archivo) throw new Error('Todavía no hay un respaldo de Study On en GitHub.');
  if (Number(archivo.size) > MAX_BYTES_RESPALDO) throw new Error('El respaldo de GitHub supera el límite de 50 MB.');
  let contenido;
  if (archivo.content && archivo.encoding === 'base64') {
    const codificado = archivo.content.replace(/\s/g, '');
    if (codificado.length > Math.ceil(MAX_BYTES_RESPALDO / 3) * 4 + 4096) {
      throw new Error('El respaldo codificado de GitHub supera el límite de 50 MB.');
    }
    contenido = Buffer.from(codificado, 'base64').toString('utf8');
  } else {
    const urlRaw = `https://api.github.com/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}/contents/${RUTA_RESPALDO_GITHUB}?ref=${encodeURIComponent(branch)}`;
    const { respuesta, texto } = await solicitarTextoConTiempo(fetch, urlRaw, { headers: { Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Study-On-Desktop' } });
    if (!respuesta.ok) throw new Error(`No se pudo descargar el respaldo (HTTP ${respuesta.status}).`);
    contenido = texto;
  }
  if (Buffer.byteLength(contenido, 'utf8') > MAX_BYTES_RESPALDO) throw new Error('El respaldo de GitHub supera el límite de 50 MB.');
  const hashContenido = crypto.createHash('sha256').update(contenido).digest('hex');
  await guardarConfigGithub({ ...config, branch, lastSha: archivo.sha, lastPayloadHash: hashContenido, lastSyncedAt: new Date().toISOString() });
  return { contenido };
});

async function abrirVentana() {
  const modoSmoke = process.env.STUDY_ON_SMOKE === '1';
  let errorEnRenderer = false;
  const ventana = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 760,
    minHeight: 560,
    title: 'Study On',
    show: !modoSmoke,
    backgroundColor: '#0B1020',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false
    }
  });

  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-attach-webview', evento => evento.preventDefault());
  ventana.webContents.on('will-navigate', (evento, url) => {
    if (!esOrigenApp(url)) evento.preventDefault();
  });
  ventana.webContents.on('will-redirect', (evento, url) => {
    if (!esOrigenApp(url)) evento.preventDefault();
  });
  ventana.webContents.on('did-fail-load', (_evento, codigo, descripcion, url) => {
    console.error(`No se pudo cargar ${url} (${codigo}): ${descripcion}`);
  });
  ventana.webContents.on('console-message', (_evento, nivel, mensaje, linea, origen) => {
    if (nivel >= 2) {
      errorEnRenderer = true;
      console.error(`[renderer] ${origen}:${linea} ${mensaje}`);
    }
  });
  ventana.webContents.on('render-process-gone', (_evento, detalles) => {
    console.error(`El proceso visual de Study On terminó (${detalles.reason}, código ${detalles.exitCode}).`);
    if (modoSmoke) { process.exitCode = 1; app.quit(); }
  });
  ventana.webContents.on('preload-error', (_evento, ruta, error) => {
    console.error(`No se pudo cargar preload (${ruta}):`, error);
    if (modoSmoke) { process.exitCode = 1; app.quit(); }
  });
  if (!modoSmoke) instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor: comprobarEmisorApp });
  await ventana.loadURL('study-on://app/');

  if (modoSmoke) {
    let textoVisible = '';
    for (let intento = 0; intento < 30 && textoVisible.length < 10; intento++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      textoVisible = await ventana.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
    }
    if (textoVisible.trim().length < 10 || textoVisible.includes('No se pudo mostrar Study On') || errorEnRenderer) {
      console.error('Smoke test: Study On cargó la ventana, pero no presentó contenido visible.');
      process.exitCode = 1;
    } else {
        const ipcDisponible = await ventana.webContents.executeJavaScript(
          'typeof window.electronAPI?.katexCss === "function" ? window.electronAPI.katexCss().then(css => typeof css === "string" ? "ok" : "respuesta inválida") : "preload no disponible"'
        ).catch(error => `IPC falló: ${error.message || error}`);
        if (ipcDisponible !== 'ok') {
          console.error(`Smoke test: ${ipcDisponible}.`);
          process.exitCode = 1;
        }
      for (const pagina of ['Calendario', 'Universidad', 'Proyectos', 'Inicio']) {
          if (process.exitCode === 1) break;
        const estado = await ventana.webContents.executeJavaScript(`(() => { const b = [...document.querySelectorAll('[role="button"]')].find(x => x.textContent.trim() === ${JSON.stringify(pagina)}); if (!b) return 'falta botón ${pagina}'; b.click(); return 'ok'; })()`);
        if (estado !== 'ok') { console.error(`Smoke test: ${estado}.`); process.exitCode = 1; break; }
        await new Promise(resolve => setTimeout(resolve, 180));
        const contenido = await ventana.webContents.executeJavaScript('document.body?.innerText || ""');
        if (!contenido.includes(pagina)) { console.error(`Smoke test: no se mostró la pestaña ${pagina}.`); process.exitCode = 1; break; }
      }
      for (const [tecla, pagina] of [['1', 'Inicio'], ['2', 'Calendario'], ['3', 'Universidad'], ['4', 'Proyectos']]) {
        if (process.exitCode === 1) break;
        await ventana.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(tecla)}, ctrlKey: true, bubbles: true }));`);
        await new Promise(resolve => setTimeout(resolve, 180));
        const contenido = await ventana.webContents.executeJavaScript('document.body?.innerText || ""');
        if (!contenido.includes(pagina)) { console.error(`Smoke test: Ctrl+${tecla} no abrió ${pagina}.`); process.exitCode = 1; break; }
      }
      if (process.exitCode !== 1) console.log('Smoke test correcto: Electron renderizó y permitió navegar con botones y atajos por las cuatro pestañas.');
    }
    ventana.close();
    app.quit();
    return;
  }

  if (process.env.STUDY_ON_WATCH === '1') observarCambios({ ventana, carpetaAplicacion, fs, spawn });
}


app.whenReady().then(async () => {
  await asegurarAlmacenamientoPrivadoLinux();
  configurarPermisosSesion();
  registrarProtocoloLocal();
  await abrirVentana();
}).catch(error => {
  console.error('No se pudo iniciar Study On:', error);
  app.quit();
});

app.on('window-all-closed', () => app.quit());

ipcMain.handle('save-file', async (event, { options, content } = {}) => {
  comprobarEmisorApp(event);
  if (typeof content !== 'string') throw new Error('El contenido a guardar no es texto válido.');
  if (Buffer.byteLength(content, 'utf8') > 50 * 1024 * 1024) throw new Error('El archivo supera el límite de 50 MB.');
  const ventana = BrowserWindow.fromWebContents(event.sender);
  const resultado = ventana
    ? await dialog.showSaveDialog(ventana, crearOpcionesDialogoGuardar(options, app.getPath('documents')))
    : await dialog.showSaveDialog(crearOpcionesDialogoGuardar(options, app.getPath('documents')));
  if (resultado.canceled || !resultado.filePath) return { success: false, canceled: true };
  await guardarArchivoPrivado(resultado.filePath, content, 'utf8');
  return { success: true, filePath: resultado.filePath };
});

ipcMain.handle('katex-css', async evento => {
  comprobarEmisorApp(evento);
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

ipcMain.handle('export-pdf', async (event, { html, options } = {}) => {
  comprobarEmisorApp(event);
  if (typeof html !== 'string' || Buffer.byteLength(html, 'utf8') > 50 * 1024 * 1024) {
    throw new Error('El contenido PDF no es válido o supera el límite de 50 MB.');
  }
  const ventanaPadre = BrowserWindow.fromWebContents(event.sender);
  const resultado = ventanaPadre
    ? await dialog.showSaveDialog(ventanaPadre, crearOpcionesDialogoGuardar(options, app.getPath('documents')))
    : await dialog.showSaveDialog(crearOpcionesDialogoGuardar(options, app.getPath('documents')));
  if (resultado.canceled || !resultado.filePath) return { success: false, canceled: true };
  // Se renderiza el HTML de la nota en una ventana oculta y se imprime a PDF,
  // en lugar de imprimir la interfaz completa de la aplicación.
  const carpetaTemporalPrivada = path.join(app.getPath('userData'), 'temp');
  await crearDirectorioPrivadoLinux(carpetaTemporalPrivada);
  const archivoTemporal = path.join(carpetaTemporalPrivada, `study-on-export-${crypto.randomUUID()}.html`);
  return exportarHtmlPdf({
    html, archivoTemporal, archivoDestino: resultado.filePath,
    crearVentana: () => new BrowserWindow({ show: false, backgroundColor: '#ffffff', webPreferences: { javascript: false, sandbox: true } }),
    escribir: guardarArchivoPrivado,
    eliminar: ruta => fs.promises.unlink(ruta)
  });
});
