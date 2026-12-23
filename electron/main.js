const { app, BrowserWindow, protocol, ipcMain, dialog, safeStorage, session, Notification, shell } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const { crearOpcionesDialogoGuardar, resolverRutaProtocolo, esOrigenApp, clasificarErrorEscritura, mostrarVentanaPantallaCompleta } = require('./utilidades.cjs');
const { sincronizarRespaldo } = require('./sincronizar-respaldo.cjs');
const { exportarHtmlPdf } = require('./exportar-pdf.cjs');
const { importarApkg, MAX_BYTES_APKG } = require('./importar-apkg.cjs');
const { observarCambios } = require('./vigilancia.cjs');
const { instalarCierreSeguro } = require('./cierre-seguro.cjs');
const { solicitarTextoConTiempo } = require('./http-seguro.cjs');
const { normalizarAccionEstudio, combinarContextoEstudio } = require('./estudio-activo.cjs');
const { normalizarAccionConfiguracion, normalizarContextoConfiguracion } = require('./configuracion.cjs');
const { normalizarContextoNotasProyecto } = require('./notas-proyecto.cjs');
const { crearRegistroSolicitudes } = require('./solicitudes-pendientes.cjs');
const { normalizarBibliotecaMusica, alternarPistaEnPlaylist } = require('./biblioteca-musica.cjs');
const { listarArchivosAudio } = require('./recorrer-musica.cjs');
const carpetaAplicacion = path.resolve(__dirname, '..');
const carpetaSmoke = process.env.STUDY_ON_SMOKE === '1'
  ? path.join(os.tmpdir(), `study-on-smoke-${process.pid}`)
  : null;
if (carpetaSmoke) app.setPath('userData', path.join(carpetaSmoke, 'profile'));
const REPOSITORIO_GITHUB = { owner: 'DammerungEthan', repo: 'study_on' };
const RUTA_RESPALDO_GITHUB = 'study-on-data/respaldo.json';
const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;
let ventanaPrincipal = null;
let ventanaEstudioActivo = null;
let ventanaConfiguracion = null;
let ventanaNotasProyecto = null;
let cierreNotasProyectoSolicitado = false;
let retornarDesdeNotasProyecto = false;
let solicitudCierreNotasProyectoPendiente = false;
const solicitudesEstudioPendientes = crearRegistroSolicitudes();
const solicitudesConfiguracionPendientes = crearRegistroSolicitudes();
const solicitudesNotasProyectoPendientes = crearRegistroSolicitudes();
let contextoEstudioActivo = { asignaturas: [], preguntas: [], asignaturaId: null };
let contextoConfiguracion = { datos: {}, github: {} };
let contextoNotasProyecto = { proyecto: null, notaId: null, tema: 'Violeta nocturno', estiloControles: 'clasico', tipografia: 'lato', escalaTexto: 100, reducirMovimiento: false };
let escalaInterfaz = 1;
let temporizadorSistema = null;
let temporizadorSistemaId = null;
const temporizadoresNotificados = new Set();
function emitirEstadoMarco(ventana) {
  if (!ventana || ventana.isDestroyed()) return;
  ventana.webContents.send('ventana:estado-cambiado', { maximizada: ventana.isMaximized() });
}
function instalarEventosMarco(ventana) {
  ventana.on('maximize', () => emitirEstadoMarco(ventana));
  ventana.on('unmaximize', () => emitirEstadoMarco(ventana));
}
function obtenerVentanaControlada(evento) {
  comprobarEmisorApp(evento);
  const ventana = BrowserWindow.fromWebContents(evento.sender);
  if (!ventana || ![ventanaPrincipal, ventanaEstudioActivo, ventanaConfiguracion, ventanaNotasProyecto].includes(ventana)) throw new Error('Ventana no autorizada para controlar su marco.');
  return ventana;
}
const ARCHIVO_TOKEN_GITHUB = () => path.join(app.getPath('userData'), 'github-token.enc');
const ARCHIVO_CONFIG_GITHUB = () => path.join(app.getPath('userData'), 'github-sync.json');
const CARPETA_MUSICA_LOCAL = () => path.join(app.getPath('userData'), 'music');
const ARCHIVO_BIBLIOTECA_MUSICA = () => path.join(app.getPath('userData'), 'music-library.json');
const MAX_BYTES_PISTA_MUSICA = 100 * 1024 * 1024;
const EXTENSIONES_AUDIO = new Set(['.mp3', '.wav', '.ogg']);
let bibliotecaMusica = null;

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
  "media-src 'self' study-on:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'"
].join('; ');

ipcMain.handle('enlace:externo', async (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (ventanaPrincipal && evento.sender !== ventanaPrincipal.webContents && evento.sender !== ventanaEstudioActivo?.webContents && evento.sender !== ventanaConfiguracion?.webContents && evento.sender !== ventanaNotasProyecto?.webContents) {
    throw new Error('Ventana no autorizada para abrir enlaces.');
  }
  if (typeof entrada !== 'string' || entrada.length > 2048) throw new Error('Enlace no válido.');
  let destino;
  try { destino = new URL(entrada); } catch { throw new Error('Enlace no válido.'); }
  if (!['http:', 'https:', 'mailto:'].includes(destino.protocol) || (destino.protocol !== 'mailto:' && !destino.hostname)) throw new Error('Tipo de enlace no permitido.');
  await shell.openExternal(destino.href);
  return true;
});

ipcMain.handle('ventana:control', (evento, accion) => {
  const ventana = obtenerVentanaControlada(evento);
  if (accion === 'minimizar') ventana.minimize();
  else if (accion === 'maximizar') ventana.isMaximized() ? ventana.unmaximize() : ventana.maximize();
  else if (accion === 'cerrar') ventana.close();
  else throw new Error('Control de ventana no válido.');
  return { maximizada: ventana.isMaximized() };
});
ipcMain.handle('ventana:estado', evento => {
  return { maximizada: obtenerVentanaControlada(evento).isMaximized() };
});

function comprobarEmisorApp(evento) {
  if (!evento.senderFrame || !evento.sender.mainFrame || evento.senderFrame !== evento.sender.mainFrame) {
    throw new Error('La solicitud IPC debe originarse en el documento principal de Study On.');
  }
  if (!esOrigenApp(evento.senderFrame.url)) {
    throw new Error('Origen no autorizado para esta operación.');
  }
}

function comprobarEmisorVentanaEstudio(evento) {
  comprobarEmisorApp(evento);
  if (!ventanaEstudioActivo || evento.sender !== ventanaEstudioActivo.webContents) {
    throw new Error('Esta operación solo está disponible desde la ventana de Estudio activo.');
  }
}

function comprobarEmisorVentanaConfiguracion(evento) {
  comprobarEmisorApp(evento);
  if (!ventanaConfiguracion || evento.sender !== ventanaConfiguracion.webContents) {
    throw new Error('Esta operación solo está disponible desde Configuración.');
  }
}

function comprobarEmisorVentanaNotasProyecto(evento) {
  comprobarEmisorApp(evento);
  if (!ventanaNotasProyecto || evento.sender !== ventanaNotasProyecto.webContents) throw new Error('Esta operación solo está disponible desde la ventana de apuntes del proyecto.');
}

function aplicarEscalaInterfaz() {
  for (const ventana of [ventanaPrincipal, ventanaEstudioActivo, ventanaConfiguracion, ventanaNotasProyecto]) {
    if (ventana && !ventana.isDestroyed()) ventana.webContents.setZoomFactor(escalaInterfaz);
  }
}

function actualizarContextoConfiguracion(entrada) {
  contextoConfiguracion = normalizarContextoConfiguracion(entrada);
  escalaInterfaz = contextoConfiguracion.datos.escalaTexto / 100;
  aplicarEscalaInterfaz();
  if (ventanaConfiguracion && !ventanaConfiguracion.isDestroyed() && !ventanaConfiguracion.webContents.isLoading()) {
    ventanaConfiguracion.webContents.send('configuracion:actualizar', contextoConfiguracion);
  }
  return contextoConfiguracion;
}

function abrirVentanaConfiguracion(entrada) {
  contextoConfiguracion = normalizarContextoConfiguracion(entrada);
  escalaInterfaz = contextoConfiguracion.datos.escalaTexto / 100;
  aplicarEscalaInterfaz();
  if (ventanaConfiguracion && !ventanaConfiguracion.isDestroyed()) {
    ventanaConfiguracion.webContents.send('configuracion:actualizar', contextoConfiguracion);
    if (ventanaConfiguracion.isMinimized()) ventanaConfiguracion.restore();
    ventanaConfiguracion.show();
    ventanaConfiguracion.focus();
    return ventanaConfiguracion;
  }
  const ventana = new BrowserWindow({
    width: 1080,
    height: 840,
    minWidth: 760,
    minHeight: 620,
    title: 'Configuración · Study On',
    frame: false,
    center: true,
    parent: ventanaPrincipal && !ventanaPrincipal.isDestroyed() ? ventanaPrincipal : undefined,
    show: false,
    backgroundColor: '#10121B',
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
  ventanaConfiguracion = ventana;
  instalarEventosMarco(ventana);
  ventana.webContents.setZoomFactor(escalaInterfaz);
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-attach-webview', evento => evento.preventDefault());
  ventana.webContents.on('will-navigate', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('will-redirect', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('did-finish-load', () => ventana.webContents.send('configuracion:actualizar', contextoConfiguracion));
  ventana.once('ready-to-show', () => { if (!ventana.isDestroyed()) ventana.show(); });
  ventana.once('closed', () => {
    solicitudesConfiguracionPendientes.rechazarTodas('Configuración se cerró antes de confirmar la acción.');
    if (ventanaConfiguracion === ventana) ventanaConfiguracion = null;
  });
  ventana.loadURL('study-on://app/?vista=configuracion').catch(error => {
    console.error('No se pudo abrir Configuración.', error?.name || 'Error');
    if (!ventana.isDestroyed()) ventana.close();
  });
  return ventana;
}

ipcMain.handle('configuracion:abrir', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede abrir Configuración.');
  return Boolean(abrirVentanaConfiguracion(entrada));
});

ipcMain.handle('configuracion:contexto', evento => {
  comprobarEmisorVentanaConfiguracion(evento);
  return contextoConfiguracion;
});

ipcMain.handle('configuracion:actualizar', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede actualizar Configuración.');
  return actualizarContextoConfiguracion(entrada);
});

ipcMain.handle('configuracion:accion', async (evento, entrada) => {
  comprobarEmisorVentanaConfiguracion(evento);
  if (!ventanaPrincipal || ventanaPrincipal.isDestroyed()) throw new Error('La ventana principal ya no está disponible.');
  const accion = normalizarAccionConfiguracion(entrada);
  const confirmaciones = {
    desconectar: { message: '¿Desconectar GitHub?', detail: 'Se eliminará el token guardado de forma segura. La copia remota permanece en el repositorio.' },
    restaurar: { message: '¿Restaurar desde GitHub?', detail: 'Los datos locales actuales serán reemplazados por la copia del repositorio privado.' },
    reemplazar: { message: '¿Reemplazar el respaldo remoto?', detail: 'La copia actual de este equipo reemplazará la versión remota. GitHub conservará las versiones previas en el historial.' },
    importar: { message: '¿Importar este respaldo?', detail: 'Los datos locales actuales se reemplazarán por el contenido del archivo seleccionado.' },
    restablecer: { message: '¿Restaurar las preferencias predeterminadas?', detail: 'Se restablecerán apariencia, pestaña inicial, temporizador, música, accesibilidad, métricas y sincronización. Los datos académicos y archivos musicales no se modificarán.' }
  };
  if (confirmaciones[accion.tipo]) {
    const resultado = await dialog.showMessageBox(ventanaConfiguracion, {
      type: 'warning', title: 'Confirmar acción', ...confirmaciones[accion.tipo],
      buttons: ['Cancelar', 'Continuar'], defaultId: 0, cancelId: 0, noLink: true
    });
    if (resultado.response !== 1) return { enviada: false, cancelada: true };
    accion.tipo = `${accion.tipo}Confirmado`;
  }
  const solicitudId = crypto.randomUUID();
  return solicitudesConfiguracionPendientes.crear(solicitudId, 30000, () => {
    ventanaPrincipal.webContents.send('configuracion:accion', { ...accion, solicitudId });
  }, 'Study On no confirmó la acción de Configuración. Comprueba el estado antes de volver a intentarlo.');
});

ipcMain.handle('configuracion:responder-accion', (evento, respuesta) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede confirmar una acción de Configuración.');
  if (!respuesta || typeof respuesta.solicitudId !== 'string' || respuesta.solicitudId.length > 80) throw new Error('La confirmación de Configuración no es válida.');
  return { recibida: solicitudesConfiguracionPendientes.resolver(respuesta.solicitudId, respuesta) };
});


ipcMain.handle('configuracion:cerrar', evento => {
  comprobarEmisorVentanaConfiguracion(evento);
  solicitudesConfiguracionPendientes.rechazarTodas('Configuración se cerró antes de confirmar la acción.');
  ventanaConfiguracion.close();
  return true;
});

ipcMain.handle('configuracion:volver', evento => {
  comprobarEmisorVentanaConfiguracion(evento);
  ventanaConfiguracion.close();
  if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) {
    if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore();
    ventanaPrincipal.show();
    ventanaPrincipal.focus();
  }
  return true;
});

function actualizarContextoEstudioActivo(entrada) {
  contextoEstudioActivo = combinarContextoEstudio(entrada, contextoEstudioActivo);
  if (ventanaEstudioActivo && !ventanaEstudioActivo.isDestroyed() && ventanaEstudioActivo.webContents.isLoading() === false) {
    ventanaEstudioActivo.webContents.send('estudio:actualizar', contextoEstudioActivo);
  }
  return contextoEstudioActivo;
}

function abrirVentanaEstudioActivo(entrada) {
  contextoEstudioActivo = combinarContextoEstudio(entrada, contextoEstudioActivo);
  if (ventanaEstudioActivo && !ventanaEstudioActivo.isDestroyed()) {
    ventanaEstudioActivo.webContents.send('estudio:actualizar', contextoEstudioActivo);
    if (ventanaEstudioActivo.isMinimized()) ventanaEstudioActivo.restore();
    ventanaEstudioActivo.show();
    ventanaEstudioActivo.focus();
    return ventanaEstudioActivo;
  }

  const ventana = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    title: 'Estudio activo · Study On',
    frame: false,
    parent: ventanaPrincipal && !ventanaPrincipal.isDestroyed() ? ventanaPrincipal : undefined,
    show: false,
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
  ventanaEstudioActivo = ventana;
  instalarEventosMarco(ventana);
  ventana.webContents.setZoomFactor(escalaInterfaz);
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-attach-webview', evento => evento.preventDefault());
  ventana.webContents.on('will-navigate', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('will-redirect', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('console-message', evento => {
    if (evento.level === 'error') console.error(`[Estudio activo] ${evento.sourceId}:${evento.lineNumber} ${evento.message}`);
  });
  ventana.webContents.on('did-finish-load', () => ventana.webContents.send('estudio:actualizar', contextoEstudioActivo));
  ventana.once('ready-to-show', () => { if (!ventana.isDestroyed()) ventana.show(); });
  ventana.once('closed', () => { if (ventanaEstudioActivo === ventana) ventanaEstudioActivo = null; });
  ventana.loadURL('study-on://app/?vista=estudio-activo').catch(error => {
    console.error('No se pudo abrir Estudio activo.', error?.name || 'Error');
    if (!ventana.isDestroyed()) ventana.close();
  });
  return ventana;
}

function abrirVentanaNotasProyecto(entrada) {
  contextoNotasProyecto = normalizarContextoNotasProyecto(entrada);
  if (ventanaNotasProyecto && !ventanaNotasProyecto.isDestroyed()) {
    ventanaNotasProyecto.webContents.send('notas-proyecto:actualizar', contextoNotasProyecto);
    ventanaNotasProyecto.setTitle(`Apuntes · ${contextoNotasProyecto.proyecto.nombre} · Study On`);
    if (ventanaNotasProyecto.isMinimized()) ventanaNotasProyecto.restore();
    ventanaNotasProyecto.show();
    ventanaNotasProyecto.focus();
    return ventanaNotasProyecto;
  }
  const ventana = new BrowserWindow({
    width: 1120, height: 820, minWidth: 700, minHeight: 520,
    title: `Apuntes · ${contextoNotasProyecto.proyecto?.nombre || 'Proyecto'} · Study On`,
    frame: false,
    parent: ventanaPrincipal && !ventanaPrincipal.isDestroyed() ? ventanaPrincipal : undefined,
    show: false, backgroundColor: '#10121B', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, allowRunningInsecureContent: false, webviewTag: false }
  });
  ventanaNotasProyecto = ventana;
  instalarEventosMarco(ventana);
  ventana.webContents.setZoomFactor(escalaInterfaz);
  ventana.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ventana.webContents.on('will-attach-webview', evento => evento.preventDefault());
  ventana.webContents.on('will-navigate', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('will-redirect', (evento, url) => { if (!esOrigenApp(url)) evento.preventDefault(); });
  ventana.webContents.on('did-finish-load', () => ventana.webContents.send('notas-proyecto:actualizar', contextoNotasProyecto));
  ventana.once('ready-to-show', () => { if (!ventana.isDestroyed()) ventana.show(); });
  ventana.once('closed', () => {
    if (ventanaNotasProyecto === ventana) ventanaNotasProyecto = null;
    if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) ventanaPrincipal.webContents.send('notas-proyecto:cerrada');
  });
  ventana.on('close', evento => {
    if (cierreNotasProyectoSolicitado) { cierreNotasProyectoSolicitado = false; return; }
    evento.preventDefault();
    solicitarGuardadoYCierreNotasProyecto(false).catch(error => console.warn('El apunte no confirmó el cierre; la ventana se mantiene abierta.', error?.name || 'Error'));
  });
  ventana.loadURL('study-on://app/?vista=notas-proyecto').catch(error => {
    console.error('No se pudo abrir la ventana de apuntes del proyecto.', error?.name || 'Error');
    if (!ventana.isDestroyed()) ventana.close();
  });
  return ventana;
}

ipcMain.handle('notas-proyecto:abrir', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo Study On puede abrir los apuntes del proyecto.');
  return Boolean(abrirVentanaNotasProyecto(entrada));
});
ipcMain.handle('notas-proyecto:actualizar', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo Study On puede actualizar el contexto de apuntes.');
  contextoNotasProyecto = normalizarContextoNotasProyecto(entrada);
  if (ventanaNotasProyecto && !ventanaNotasProyecto.isDestroyed()) ventanaNotasProyecto.setTitle(`Apuntes · ${contextoNotasProyecto.proyecto.nombre} · Study On`);
  if (ventanaNotasProyecto && !ventanaNotasProyecto.isDestroyed() && !ventanaNotasProyecto.webContents.isLoading()) ventanaNotasProyecto.webContents.send('notas-proyecto:actualizar', contextoNotasProyecto);
  return contextoNotasProyecto;
});
ipcMain.handle('notas-proyecto:contexto', evento => { comprobarEmisorVentanaNotasProyecto(evento); return contextoNotasProyecto; });
function solicitarGuardadoYCierreNotasProyecto(volver) {
  if (!ventanaNotasProyecto || ventanaNotasProyecto.isDestroyed()) return Promise.resolve({ enviada: false });
  retornarDesdeNotasProyecto = volver === true;
  const solicitudId = crypto.randomUUID();
  solicitudCierreNotasProyectoPendiente = solicitudId;
  return solicitudesNotasProyectoPendientes.crear(solicitudId, 15000, () => {
    if (ventanaNotasProyecto && !ventanaNotasProyecto.isDestroyed() && !ventanaNotasProyecto.webContents.isLoading()) {
      ventanaNotasProyecto.webContents.send('notas-proyecto:preparar-cierre', { solicitudId });
    }
  }, 'La ventana de apuntes no confirmó el guardado. Se conserva abierta para evitar perder cambios.');
}
ipcMain.handle('notas-proyecto:cerrar', evento => {
  comprobarEmisorApp(evento);
  if (!ventanaNotasProyecto || evento.sender !== ventanaNotasProyecto.webContents && evento.sender !== ventanaPrincipal?.webContents) throw new Error('Ventana no autorizada para cerrar el apunte.');
  return solicitarGuardadoYCierreNotasProyecto(false);
});
ipcMain.handle('notas-proyecto:volver', evento => {
  comprobarEmisorVentanaNotasProyecto(evento);
  return solicitarGuardadoYCierreNotasProyecto(true);
});
ipcMain.handle('notas-proyecto:confirmar-cierre', (evento, respuesta) => {
  comprobarEmisorVentanaNotasProyecto(evento);
  if (!respuesta || typeof respuesta.solicitudId !== 'string' || respuesta.solicitudId !== solicitudCierreNotasProyectoPendiente) return false;
  const solicitudId = solicitudCierreNotasProyectoPendiente;
  solicitudCierreNotasProyectoPendiente = false;
  const recibida = solicitudesNotasProyectoPendientes.resolver(solicitudId, {
    ok: respuesta.ok === true,
    error: typeof respuesta.error === 'string' ? respuesta.error.slice(0, 300) : 'No se pudo guardar el apunte.'
  });
  if (!recibida || respuesta.ok !== true || !ventanaNotasProyecto || ventanaNotasProyecto.isDestroyed()) return false;
  cierreNotasProyectoSolicitado = true;
  const volver = retornarDesdeNotasProyecto;
  retornarDesdeNotasProyecto = false;
  ventanaNotasProyecto.close();
  if (volver && ventanaPrincipal && !ventanaPrincipal.isDestroyed()) { if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore(); ventanaPrincipal.show(); ventanaPrincipal.focus(); }
  return true;
});
ipcMain.on('notas-proyecto:seleccion', (evento, notaId) => {
  try {
    comprobarEmisorVentanaNotasProyecto(evento);
    if (!contextoNotasProyecto.proyecto.notas.some(nota => nota.id === notaId)) return;
    contextoNotasProyecto = { ...contextoNotasProyecto, notaId };
    if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) ventanaPrincipal.webContents.send('notas-proyecto:seleccion', { proyectoId: contextoNotasProyecto.proyecto.id, notaId });
  } catch (error) { console.warn('Se descartó una selección de nota no autorizada.', error?.name || 'Error'); }
});
ipcMain.on('notas-proyecto:color', (evento, entrada) => {
  try {
    comprobarEmisorVentanaNotasProyecto(evento);
    const colores = new Set(['blanco', 'marfil', 'gris', 'azul', 'arena', 'salvia', 'noche', 'azulNoche', 'bosque']);
    const nota = contextoNotasProyecto.proyecto.notas.find(item => item.id === entrada?.notaId);
    if (!nota || !colores.has(entrada.colorHoja)) throw new Error('El color del apunte no es válido.');
    if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) ventanaPrincipal.webContents.send('notas-proyecto:color', { proyectoId: contextoNotasProyecto.proyecto.id, notaId: nota.id, colorHoja: entrada.colorHoja });
  } catch (error) { console.warn('Se descartó un cambio de color no válido para el apunte.', error?.name || 'Error'); }
});

ipcMain.handle('estudio:abrir', (evento, contexto) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede abrir un mazo.');
  return Boolean(abrirVentanaEstudioActivo(contexto));
});

ipcMain.handle('estudio:contexto', evento => {
  comprobarEmisorVentanaEstudio(evento);
  return contextoEstudioActivo;
});

ipcMain.handle('estudio:importar-apkg', async evento => {
  comprobarEmisorVentanaEstudio(evento);
  const resultado = await dialog.showOpenDialog(ventanaEstudioActivo, {
    title: 'Importar mazo Anki',
    properties: ['openFile'],
    filters: [{ name: 'Mazos Anki', extensions: ['apkg'] }]
  });
  if (resultado.canceled || !resultado.filePaths?.[0]) return { cancelado: true };
  const archivo = resultado.filePaths[0];
  const metadata = await fs.promises.stat(archivo);
  if (!metadata.isFile() || metadata.size > MAX_BYTES_APKG) throw new Error('El archivo .apkg supera el límite de 75 MB.');
  const contenido = await fs.promises.readFile(archivo);
  return importarApkg(contenido);
});

ipcMain.handle('estudio:actualizar', (evento, contexto) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede actualizar los mazos.');
  return actualizarContextoEstudioActivo(contexto);
});

ipcMain.handle('estudio:accion', (evento, entrada) => {
  comprobarEmisorVentanaEstudio(evento);
  if (!ventanaPrincipal || ventanaPrincipal.isDestroyed()) throw new Error('La ventana principal ya no está disponible.');
  const accion = normalizarAccionEstudio(entrada);
  const preguntaActual = contextoEstudioActivo.preguntas.find(item => item.id === accion.preguntaId);
  if (accion.tipo === 'crear-mazo') {
    if (contextoEstudioActivo.asignaturas.some(item => item.id === accion.mazo.id)) throw new Error('Ya existe un mazo con este identificador.');
    if (accion.mazo.vinculoTipo === 'asignatura' && !contextoEstudioActivo.materias.some(item => item.id === accion.mazo.vinculoId)) throw new Error('La materia seleccionada ya no está disponible.');
    if (accion.mazo.vinculoTipo === 'proyecto' && !contextoEstudioActivo.proyectos.some(item => item.id === accion.mazo.vinculoId)) throw new Error('El proyecto seleccionado ya no está disponible.');
  } else if (accion.tipo === 'importar') {
    const asignatura = contextoEstudioActivo.asignaturas.find(item => item.id === accion.asignaturaId);
    if (!asignatura) throw new Error('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.');
    if (accion.operaciones.some(item => item.notaId && !asignatura.notas.some(nota => nota.id === item.notaId))) throw new Error('Una nota importada no pertenece a esta asignatura.');
    if (accion.operaciones.filter(item => item.tipo === 'crear').length + contextoEstudioActivo.preguntas.length > 5000) throw new Error('El lote supera el límite de 5.000 tarjetas.');
    for (const item of accion.operaciones.filter(item => item.tipo === 'actualizar')) {
      const existente = contextoEstudioActivo.preguntas.find(pregunta => pregunta.id === item.preguntaId);
      if (!existente || existente.asignaturaId !== accion.asignaturaId) throw new Error('Una tarjeta duplicada cambió antes de importar. Actualiza la vista previa.');
    }
  } else if (accion.tipo === 'crear' || accion.tipo === 'editar') {
    if (!contextoEstudioActivo.asignaturas.some(item => item.id === accion.asignaturaId)) throw new Error('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.');
    const asignatura = contextoEstudioActivo.asignaturas.find(item => item.id === accion.asignaturaId);
    if (accion.notaId && !asignatura.notas.some(nota => nota.id === accion.notaId)) throw new Error('La nota no pertenece a esta asignatura.');
    if (accion.tipo === 'crear' && contextoEstudioActivo.preguntas.length >= 5000) throw new Error('Has alcanzado el límite de 5000 tarjetas.');
    if (accion.tipo === 'editar' && !preguntaActual) throw new Error('La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.');
  } else if (!preguntaActual) throw new Error('La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.');
  const solicitudId = crypto.randomUUID();
  return solicitudesEstudioPendientes.crear(solicitudId, 15000, () => {
    ventanaPrincipal.webContents.send('estudio:accion', { ...accion, solicitudId });
  });
});

ipcMain.handle('estudio:responder-accion', (evento, respuesta) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede confirmar un cambio de tarjetas.');
  if (!respuesta || typeof respuesta.solicitudId !== 'string' || respuesta.solicitudId.length > 80) throw new Error('La confirmación del cambio no es válida.');
  return { recibida: solicitudesEstudioPendientes.resolver(respuesta.solicitudId, respuesta) };
});

ipcMain.handle('temporizador:actualizar', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede actualizar el temporizador.');
  if (entrada && entrada.mode === 'countdown' && entrada.running === true && (typeof entrada.sessionId !== 'string' || !entrada.sessionId || entrada.sessionId.length > 100
    || !Number.isInteger(entrada.durationSec) || entrada.durationSec < 60 || entrada.durationSec > 86400
    || !Number.isFinite(entrada.inicioTramo) || entrada.inicioTramo <= 0
    || !Number.isFinite(entrada.tiempoAcumuladoMs) || entrada.tiempoAcumuladoMs < 0)) {
    throw new Error('El estado del temporizador no es válido.');
  }
  if (temporizadorSistema) clearTimeout(temporizadorSistema);
  temporizadorSistema = null;
  temporizadorSistemaId = null;
  if (!entrada || entrada.mode !== 'countdown' || entrada.running !== true) return { programado: false };
  const sesionId = entrada.sessionId;
  if (temporizadoresNotificados.has(sesionId)) return { programado: false, yaNotificado: true };
  const transcurrido = Math.min(entrada.durationSec * 1000, entrada.tiempoAcumuladoMs + Math.max(0, Date.now() - entrada.inicioTramo));
  const demora = Math.max(0, entrada.durationSec * 1000 - transcurrido);
  temporizadorSistemaId = sesionId;
  temporizadorSistema = setTimeout(() => {
    if (temporizadorSistemaId !== sesionId || temporizadoresNotificados.has(sesionId)) return;
    temporizadorSistema = null;
    temporizadorSistemaId = null;
    temporizadoresNotificados.add(sesionId);
    let notificacionNativa = false;
    try {
      if (Notification.isSupported()) {
        new Notification({ title: 'Study On', body: 'Terminó el temporizador. Vuelve a la app para revisar tu sesión.', silent: true }).show();
        notificacionNativa = true;
      }
    } catch (error) { console.warn('No se pudo mostrar la notificación del temporizador.', error?.name || 'Error'); }
    if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) {
      if (contextoConfiguracion.datos.mostrarAppAlVencerTemporizador) {
        try { mostrarVentanaPantallaCompleta(ventanaPrincipal); }
        catch (error) { console.warn('El escritorio no permitió mostrar Study On a pantalla completa.', error?.name || 'Error'); }
      }
      ventanaPrincipal.webContents.send('temporizador:vencido', { sessionId: sesionId, notificacionNativa, recuperado: demora === 0 });
    }
  }, demora);
  return { programado: true, demora };
});

ipcMain.handle('musica:listar', async evento => {
  comprobarEmisorApp(evento);
  return leerBibliotecaMusica();
});

ipcMain.handle('musica:playlist', async (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede organizar la biblioteca musical.');
  if (!entrada || typeof entrada.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(entrada.id)) throw new Error('La playlist solicitada no es válida.');
  const biblioteca = await leerBibliotecaMusica();
  if (!biblioteca.pistas.some(pista => pista.id === entrada.id)) throw new Error('La pista ya no está en la biblioteca.');
  const actualizada = { ...biblioteca, playlists: alternarPistaEnPlaylist(biblioteca.playlists, entrada.id, entrada.playlist) };
  await guardarBibliotecaMusica(actualizada);
  return actualizada;
});

ipcMain.handle('musica:importar', async evento => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede importar música.');
  const seleccion = await dialog.showOpenDialog(ventanaPrincipal, {
    title: 'Importar música local', properties: ['openFile'],
    filters: [{ name: 'Audio compatible', extensions: ['mp3', 'wav', 'ogg'] }]
  });
  if (seleccion.canceled || !seleccion.filePaths?.[0]) return { cancelada: true };
  const origen = seleccion.filePaths[0];
  const extension = path.extname(origen).toLowerCase();
  if (!EXTENSIONES_AUDIO.has(extension)) throw new Error('Formato no compatible. Selecciona MP3, WAV u OGG.');
  const informacion = await fs.promises.stat(origen);
  if (!informacion.isFile() || informacion.size < 16) throw new Error('El archivo no parece ser una pista de audio válida.');
  if (informacion.size > MAX_BYTES_PISTA_MUSICA) throw new Error('La pista supera el límite de 100 MB.');
  const archivo = await fs.promises.open(origen, 'r');
  const cabecera = Buffer.alloc(16);
  try { await archivo.read(cabecera, 0, cabecera.length, 0); }
  finally { await archivo.close(); }
  if (!detectarTipoAudio(extension, cabecera)) throw new Error('La extensión no coincide con el contenido de audio admitido.');
  const idPista = crypto.randomUUID();
  const destino = path.join(CARPETA_MUSICA_LOCAL(), `${idPista}${extension}`);
  await crearDirectorioPrivadoLinux(CARPETA_MUSICA_LOCAL());
  await fs.promises.copyFile(origen, destino, fs.constants.COPYFILE_EXCL);
  if (process.platform === 'linux') await fs.promises.chmod(destino, 0o600);
  const pista = { id: idPista, nombre: path.basename(origen, extension).replace(/[\u0000-\u001f]/g, '').slice(0, 180) || 'Pista local', extension, bytes: informacion.size };
  const biblioteca = await leerBibliotecaMusica();
  try { await guardarBibliotecaMusica({ ...biblioteca, pistas: [...biblioteca.pistas, pista], playlists: { ...biblioteca.playlists, general: [...biblioteca.playlists.general, pista.id] } }); }
  catch (error) { await fs.promises.unlink(destino).catch(() => {}); throw error; }
  return pista;
});

ipcMain.handle('musica:importar-carpeta', async evento => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede importar música.');
  const seleccion = await dialog.showOpenDialog(ventanaPrincipal, {
    title: 'Importar carpeta de música', properties: ['openDirectory']
  });
  if (seleccion.canceled || !seleccion.filePaths?.[0]) return { cancelada: true };
  const exploracion = await listarArchivosAudio(seleccion.filePaths[0], EXTENSIONES_AUDIO, { maxEntradas: 5000, maxPistas: 100 });
  if (!exploracion.rutas.length) return { pistas: [], omitidas: 0, limiteAlcanzado: exploracion.limiteAlcanzado };

  const biblioteca = await leerBibliotecaMusica();
  const nuevas = [];
  const archivosCopiados = [];
  const razones = {};
  let bytesImportados = 0;
  const omitir = razon => { razones[razon] = (razones[razon] || 0) + 1; };
  await crearDirectorioPrivadoLinux(CARPETA_MUSICA_LOCAL());
  try {
    for (const origen of exploracion.rutas) {
      const extension = path.extname(origen).toLowerCase();
      let destinoCopiado = null;
      try {
        const informacion = await fs.promises.stat(origen);
        if (!informacion.isFile() || informacion.size < 16) { omitir('invalida'); continue; }
        if (informacion.size > MAX_BYTES_PISTA_MUSICA) { omitir('grande'); continue; }
        if (bytesImportados + informacion.size > 500 * 1024 * 1024) { omitir('lote'); continue; }
        const archivo = await fs.promises.open(origen, 'r');
        const cabecera = Buffer.alloc(16);
        try { await archivo.read(cabecera, 0, cabecera.length, 0); }
        finally { await archivo.close(); }
        if (!detectarTipoAudio(extension, cabecera)) { omitir('formato'); continue; }
        const idPista = crypto.randomUUID();
        const destino = path.join(CARPETA_MUSICA_LOCAL(), `${idPista}${extension}`);
        await fs.promises.copyFile(origen, destino, fs.constants.COPYFILE_EXCL);
        destinoCopiado = destino;
        if (process.platform === 'linux') await fs.promises.chmod(destino, 0o600);
        archivosCopiados.push(destino);
        bytesImportados += informacion.size;
        nuevas.push({ id: idPista, nombre: path.basename(origen, extension).replace(/[\u0000-\u001f]/g, '').slice(0, 180) || 'Pista local', extension, bytes: informacion.size });
      } catch { if (destinoCopiado) await fs.promises.unlink(destinoCopiado).catch(() => {}); omitir('lectura'); }
    }
    if (nuevas.length) {
      await guardarBibliotecaMusica({
        ...biblioteca,
        pistas: [...biblioteca.pistas, ...nuevas],
        playlists: { ...biblioteca.playlists, general: [...biblioteca.playlists.general, ...nuevas.map(pista => pista.id)] }
      });
    }
  } catch {
    await Promise.all(archivosCopiados.map(archivo => fs.promises.unlink(archivo).catch(() => {})));
    throw new Error('No se pudo guardar la biblioteca musical. Revisa el espacio disponible y los permisos.');
  }
  return { pistas: nuevas, omitidas: Object.values(razones).reduce((total, cantidad) => total + cantidad, 0), razones, limiteAlcanzado: exploracion.limiteAlcanzado };
});

ipcMain.handle('musica:eliminar', async (evento, idPista) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error('Solo la ventana principal puede administrar la biblioteca musical.');
  const biblioteca = await leerBibliotecaMusica();
  const entrada = biblioteca.pistas.find(item => item.id === idPista);
  if (!entrada) throw new Error('La pista ya no está en la biblioteca.');
  await fs.promises.unlink(path.join(CARPETA_MUSICA_LOCAL(), `${entrada.id}${entrada.extension}`)).catch(error => { if (error.code !== 'ENOENT') throw error; });
  await guardarBibliotecaMusica({
    pistas: biblioteca.pistas.filter(item => item.id !== entrada.id),
    playlists: Object.fromEntries(Object.entries(biblioteca.playlists).map(([clave, ids]) => [clave, ids.filter(id => id !== entrada.id)]))
  });
  return { eliminada: true };
});

ipcMain.handle('estudio:cerrar', evento => {
  comprobarEmisorVentanaEstudio(evento);
  ventanaEstudioActivo.close();
  return true;
});

ipcMain.handle('estudio:volver', evento => {
  comprobarEmisorVentanaEstudio(evento);
  ventanaEstudioActivo.close();
  if (ventanaPrincipal && !ventanaPrincipal.isDestroyed()) {
    if (ventanaPrincipal.isMinimized()) ventanaPrincipal.restore();
    ventanaPrincipal.show();
    ventanaPrincipal.focus();
  }
  return true;
});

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
  '.map': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg'
};

async function leerBibliotecaMusica() {
  if (bibliotecaMusica) return bibliotecaMusica;
  try {
    const contenido = JSON.parse(await fs.promises.readFile(ARCHIVO_BIBLIOTECA_MUSICA(), 'utf8'));
    bibliotecaMusica = normalizarBibliotecaMusica(contenido, EXTENSIONES_AUDIO, MAX_BYTES_PISTA_MUSICA);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('No se pudo leer la biblioteca de música local.', error?.name || 'Error');
    bibliotecaMusica = { pistas: [], playlists: { general: [], concentracion: [] } };
  }
  return bibliotecaMusica;
}

async function guardarBibliotecaMusica(siguiente) {
  await guardarArchivoPrivado(ARCHIVO_BIBLIOTECA_MUSICA(), JSON.stringify(siguiente), 'utf8');
  bibliotecaMusica = siguiente;
}

function detectarTipoAudio(extension, cabecera) {
  if (extension === '.mp3' && ((cabecera.subarray(0, 3).toString('ascii') === 'ID3') || (cabecera[0] === 0xff && (cabecera[1] & 0xe0) === 0xe0))) return 'audio/mpeg';
  if (extension === '.wav' && cabecera.subarray(0, 4).toString('ascii') === 'RIFF' && cabecera.subarray(8, 12).toString('ascii') === 'WAVE') return 'audio/wav';
  if (extension === '.ogg' && cabecera.subarray(0, 4).toString('ascii') === 'OggS') return 'audio/ogg';
  return null;
}

function buscarPistaMusica(idPista) {
  if (typeof idPista !== 'string' || !/^[a-f0-9-]{36}$/i.test(idPista)) return null;
  const pista = bibliotecaMusica?.pistas?.find(item => item.id === idPista);
  return pista ? { pista, ruta: path.join(CARPETA_MUSICA_LOCAL(), `${pista.id}${pista.extension}`) } : null;
}

function registrarProtocoloLocal() {
  const carpetaWeb = path.join(carpetaAplicacion, 'dist');
  protocol.handle('study-on', async solicitud => {
    if (solicitud.method !== 'GET') {
      return new Response('Método no permitido', { status: 405, headers: { Allow: 'GET' } });
    }
    let rutaSolicitada;
    let url;
    try {
      url = new URL(solicitud.url);
      if (url.protocol === 'study-on:' && url.hostname === 'media') {
        await leerBibliotecaMusica();
        const autorizado = buscarPistaMusica(decodeURIComponent(url.pathname.replace(/^\//, '')));
        if (!autorizado) return new Response('Audio no autorizado', { status: 404 });
        const informacion = await fs.promises.stat(autorizado.ruta);
        if (!informacion.isFile() || informacion.size !== autorizado.pista.bytes) return new Response('Audio no disponible', { status: 404 });
        let inicio = 0;
        let fin = informacion.size - 1;
        let estado = 200;
        const rango = solicitud.headers.get('range');
        if (rango) {
          const coincidencia = rango.match(/^bytes=(\d*)-(\d*)$/);
          if (!coincidencia) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${informacion.size}` } });
          if (coincidencia[1]) inicio = Number(coincidencia[1]);
          if (coincidencia[2]) fin = Math.min(fin, Number(coincidencia[2]));
          if (!coincidencia[1] && coincidencia[2]) inicio = Math.max(0, informacion.size - Number(coincidencia[2]));
          if (inicio > fin || inicio >= informacion.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${informacion.size}` } });
          estado = 206;
        }
        const encabezados = {
          'Accept-Ranges': 'bytes', 'Content-Type': tiposMime[autorizado.pista.extension],
          'Content-Length': String(fin - inicio + 1), 'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'
        };
        if (estado === 206) encabezados['Content-Range'] = `bytes ${inicio}-${fin}/${informacion.size}`;
        const flujo = fs.createReadStream(autorizado.ruta, { start: inicio, end: fin });
        return new Response(Readable.toWeb(flujo), { status: estado, headers: encabezados });
      }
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
          : `GitHub respondió HTTP ${respuesta.status}. Vuelve a intentarlo y revisa la conexión y los permisos.`;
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
    width: modoSmoke ? 1366 : 1440,
    height: modoSmoke ? 768 : 960,
    minWidth: 760,
    minHeight: 560,
    title: 'Study On',
    frame: false,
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
  ventanaPrincipal = ventana;
  instalarEventosMarco(ventana);
  ventana.webContents.setZoomFactor(escalaInterfaz);
  ventana.once('closed', () => {
    if (ventanaPrincipal === ventana) ventanaPrincipal = null;
    if (ventanaEstudioActivo && !ventanaEstudioActivo.isDestroyed()) ventanaEstudioActivo.close();
    if (ventanaNotasProyecto && !ventanaNotasProyecto.isDestroyed()) ventanaNotasProyecto.close();
    solicitudesEstudioPendientes.rechazarTodas('Study On se cerró antes de guardar el cambio.');
    solicitudesConfiguracionPendientes.rechazarTodas('Study On se cerró antes de confirmar la acción de Configuración.');
    if (ventanaConfiguracion && !ventanaConfiguracion.isDestroyed()) ventanaConfiguracion.close();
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
  ventana.webContents.on('console-message', evento => {
    if (evento.level === 'error') {
      errorEnRenderer = true;
      console.error(`[renderer] ${evento.sourceId}:${evento.lineNumber} ${evento.message}`);
    }
  });
  ventana.webContents.on('render-process-gone', (_evento, detalles) => {
    console.error(`El proceso visual de Study On terminó (${detalles.reason}, código ${detalles.exitCode}).`);
    if (modoSmoke) { process.exitCode = 1; app.quit(); }
  });
  ventana.webContents.on('preload-error', (_evento, _ruta, error) => {
    console.error('No se pudo cargar preload.', error?.name || 'Error');
    if (modoSmoke) { process.exitCode = 1; app.quit(); }
  });
  if (!modoSmoke) instalarCierreSeguro({ ventana, ipcMain, comprobarEmisor: comprobarEmisorApp });
  await ventana.loadURL('study-on://app/');

  if (modoSmoke) {
    const carpetaCapturas = path.join(carpetaSmoke, 'capturas');
    await fs.promises.mkdir(carpetaCapturas, { recursive: true, mode: 0o700 });
    if (process.platform === 'linux') await fs.promises.chmod(carpetaCapturas, 0o700);
    const guardarCaptura = async (nombre, ventanaCapturada = ventana) => {
      const imagen = await ventanaCapturada.webContents.capturePage();
      await fs.promises.writeFile(path.join(carpetaCapturas, `${nombre}.png`), imagen.toPNG(), { mode: 0o600 });
    };
    let textoVisible = '';
    let navegacionLista = false;
    for (let intento = 0; intento < 60 && !navegacionLista; intento++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const estadoVista = await ventana.webContents.executeJavaScript(`(() => ({ texto: document.body?.innerText || '', navegacion: ['Inicio', 'Calendario', 'Universidad', 'Proyectos'].every(nombre => [...document.querySelectorAll('[data-study-list-row][role="button"]')].some(fila => fila.textContent.trim() === nombre)) }))()`).catch(() => ({ texto: '', navegacion: false }));
      textoVisible = estadoVista.texto;
      navegacionLista = estadoVista.navegacion;
    }
    if (!navegacionLista || textoVisible.includes('No se pudo mostrar Study On') || errorEnRenderer) {
      console.error('Smoke test: Study On cargó la ventana, pero no presentó contenido visible.');
      process.exitCode = 1;
    } else {
        ventana.showInactive();
        await new Promise(resolve => setTimeout(resolve, 300));
        await ventana.webContents.executeJavaScript(`[...document.querySelectorAll('[data-study-list-row][role="button"]')].find(x => x.textContent.trim() === 'Inicio')?.click()`);
        await new Promise(resolve => setTimeout(resolve, 500));
        await guardarCaptura('inicio');
        const ipcDisponible = await ventana.webContents.executeJavaScript(
          'typeof window.electronAPI?.katexCss === "function" ? window.electronAPI.katexCss().then(css => typeof css === "string" ? "ok" : "respuesta inválida") : "preload no disponible"'
        ).catch(() => 'IPC falló.');
        if (ipcDisponible !== 'ok') {
          console.error(`Smoke test: ${ipcDisponible}.`);
          process.exitCode = 1;
        }
      for (const pagina of ['Calendario', 'Universidad', 'Proyectos', 'Inicio']) {
          if (process.exitCode === 1) break;
        const estado = await ventana.webContents.executeJavaScript(`(() => { const b = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(x => x.textContent.trim() === ${JSON.stringify(pagina)}); if (!b) return 'falta botón ${pagina}'; b.click(); return 'ok'; })()`);
        if (estado !== 'ok') { console.error(`Smoke test: ${estado}.`); process.exitCode = 1; break; }
        await new Promise(resolve => setTimeout(resolve, 500));
        const seleccionada = await ventana.webContents.executeJavaScript(`document.querySelector('[data-study-active-page="${pagina.toLowerCase()}"]') !== null`);
        if (!seleccionada) { console.error(`Smoke test: no se seleccionó la pestaña ${pagina}.`); process.exitCode = 1; break; }
        await guardarCaptura(pagina.toLowerCase());
      }
      for (const [tecla, pagina] of [['1', 'Inicio'], ['2', 'Calendario'], ['3', 'Universidad'], ['4', 'Proyectos']]) {
        if (process.exitCode === 1) break;
        await ventana.webContents.executeJavaScript(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(tecla)}, ctrlKey: true, bubbles: true }));`);
        await new Promise(resolve => setTimeout(resolve, 180));
        const contenido = await ventana.webContents.executeJavaScript('document.body?.innerText || ""');
        if (!contenido.includes(pagina)) { console.error(`Smoke test: Ctrl+${tecla} no abrió ${pagina}.`); process.exitCode = 1; break; }
      }
      if (process.exitCode !== 1) {
        ventana.setSize(800, 600);
        await new Promise(resolve => setTimeout(resolve, 500));
        for (const pagina of ['Inicio', 'Calendario', 'Universidad', 'Proyectos']) {
          const seleccionada = await ventana.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[data-study-list-row][role="button"]')].find(fila => fila.textContent.trim() === ${JSON.stringify(pagina)}); boton?.click(); return Boolean(boton); })()`);
          await new Promise(resolve => setTimeout(resolve, 500));
          const vistaActiva = await ventana.webContents.executeJavaScript(`document.querySelector('[data-study-active-page="${pagina.toLowerCase()}"]') !== null`);
          if (!seleccionada || !vistaActiva) {
            console.error(`Smoke test: no se pudo capturar ${pagina} en ventana compacta.`);
            process.exitCode = 1;
            break;
          }
          await guardarCaptura(`compacto-${pagina.toLowerCase()}`);
        }
        ventana.setSize(1366, 768);
      }
      if (process.exitCode !== 1) {
        const resultadoAbrir = await ventana.webContents.executeJavaScript(`window.electronAPI.openStudyWindow({
          asignaturaId: 'smoke-mate',
          asignaturas: [{ id: 'smoke-mate', nombre: 'Mazo de prueba', notas: [] }, { id: 'smoke-historia', nombre: 'Historia de prueba', notas: [] }],
          preguntas: [{ id: 'smoke-q', asignaturaId: 'smoke-mate', asignaturaNombre: 'Mazo de prueba', pregunta: 'Pregunta de prueba', respuesta: 'Respuesta de prueba', proximaRevision: '2000-01-01' }]
        })`);
        if (resultadoAbrir !== true) {
          console.error('Smoke test: IPC no abrió la ventana de Estudio activo.');
          process.exitCode = 1;
        } else {
          const primeraVentanaEstudio = ventanaEstudioActivo;
          let contenidoEstudio = '';
          for (let intento = 0; intento < 30 && !contenidoEstudio.includes('Mazo de prueba'); intento++) {
            await new Promise(resolve => setTimeout(resolve, 250));
            contenidoEstudio = await primeraVentanaEstudio?.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '') || '';
          }
          const contextoRecibido = primeraVentanaEstudio && !primeraVentanaEstudio.isDestroyed()
            ? await primeraVentanaEstudio.webContents.executeJavaScript('window.electronAPI.getStudyContext()').catch(() => null)
            : null;
          const tarjetaRecibida = contextoRecibido?.preguntas?.some(item => item.id === 'smoke-q' && item.pregunta === 'Pregunta de prueba');
          if (!primeraVentanaEstudio || primeraVentanaEstudio.isDestroyed() || !contenidoEstudio.includes('Mazo de prueba') || !tarjetaRecibida) {
            const diagnostico = primeraVentanaEstudio && !primeraVentanaEstudio.isDestroyed()
              ? await primeraVentanaEstudio.webContents.executeJavaScript('({ url: location.href, estado: document.readyState, longitud: document.body?.innerText?.length || 0, electronAPI: typeof window.electronAPI?.getStudyContext })').catch(() => null)
              : null;
            console.error('Smoke test: la ventana independiente no mostró el mazo recibido.', JSON.stringify({ longitud: contenidoEstudio.length, diagnostico }));
            process.exitCode = 1;
          } else {
            await guardarCaptura('mazo', primeraVentanaEstudio);
            await primeraVentanaEstudio.webContents.executeJavaScript(`(() => { const boton = [...document.querySelectorAll('[role="button"]')].find(item => item.textContent.includes('Practicar todo el mazo')); boton?.click(); return Boolean(boton); })()`);
            await new Promise(resolve => setTimeout(resolve, 700));
            const contenidoTarjeta = await primeraVentanaEstudio.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            if (!contenidoTarjeta.includes('Pregunta de prueba')) {
              console.error('Smoke test: no se pudo iniciar el repaso del mazo independiente.');
              process.exitCode = 1;
            } else await guardarCaptura('repaso', primeraVentanaEstudio);
            await ventana.webContents.executeJavaScript(`window.electronAPI.openStudyWindow({
              asignaturaId: 'smoke-historia',
              asignaturas: [{ id: 'smoke-mate', nombre: 'Mazo de prueba', notas: [] }, { id: 'smoke-historia', nombre: 'Historia de prueba', notas: [] }],
              preguntas: []
            })`);
            await new Promise(resolve => setTimeout(resolve, 250));
            const contenidoReabierta = await primeraVentanaEstudio.webContents.executeJavaScript('document.body?.innerText || ""').catch(() => '');
            if (ventanaEstudioActivo !== primeraVentanaEstudio || !contenidoReabierta.includes('Historia de prueba')) {
              console.error('Smoke test: la ventana no se reutilizó al cambiar de mazo.');
              process.exitCode = 1;
            }
          }
        }
      }
      if (process.exitCode !== 1) {
        const servidorHttp = require('node:http').createServer();
        let solicitudesImagen = 0;
        servidorHttp.on('request', (_solicitud, respuesta) => {
          solicitudesImagen += 1;
          respuesta.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
          respuesta.end(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/t9sAAAAASUVORK5CYII=', 'base64'));
        });
        let navegadorPrueba;
        try {
          await new Promise((resolve, reject) => {
            servidorHttp.once('error', reject);
            servidorHttp.listen(0, '127.0.0.1', resolve);
          });
          const direccionImagen = `http://127.0.0.1:${servidorHttp.address().port}/nota-remota.png`;
          const codigoSanitizador = (await fs.promises.readFile(path.join(carpetaAplicacion, 'src', 'datos', 'seguridad.js'), 'utf8'))
            .replace(/^import \{ decodificarMapaMental \} from ['"].*?['"];\s*/m, 'const decodificarMapaMental = () => null;\n')
            .replace(/\bexport const /g, 'const ');
          navegadorPrueba = new BrowserWindow({
            show: false,
            webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
          });
          await navegadorPrueba.loadURL('data:text/html;charset=utf-8,<body></body>');
          const resultadoSanitizado = await navegadorPrueba.webContents.executeJavaScript(`${codigoSanitizador}
            ;(() => {
              const html = sanitizarHtmlNotas(${JSON.stringify(`<p>Nota restaurada</p><img src="${direccionImagen}" alt="Abrir recurso externo" onerror="alert(1)">`)});
              document.body.innerHTML = html;
              return { html: document.body.innerHTML, texto: document.body.innerText, imagenes: document.images.length };
            })()`);
          await new Promise(resolve => setTimeout(resolve, 350));
          if (solicitudesImagen !== 0 || resultadoSanitizado.imagenes !== 0
            || !resultadoSanitizado.html.includes('<a href=')
            || !resultadoSanitizado.texto.includes('Nota restaurada')) {
            console.error('Smoke test: una imagen remota de nota no quedó bloqueada.', JSON.stringify({ solicitudes: solicitudesImagen, imagenes: resultadoSanitizado.imagenes }));
            process.exitCode = 1;
          }
        } catch (error) {
          console.error('Smoke test: no se pudo verificar el bloqueo de imágenes remotas.', error?.name || 'Error');
          process.exitCode = 1;
        } finally {
          if (navegadorPrueba && !navegadorPrueba.isDestroyed()) navegadorPrueba.destroy();
          await new Promise(resolve => servidorHttp.close(resolve));
        }
      }
      if (process.exitCode !== 1) console.log('Smoke test correcto: render, navegación principal, apertura del mazo y reutilización de la ventana independiente.');
      console.log(`Capturas de Electron (1366×768, compacto, mazo y repaso): ${carpetaCapturas}`);
    }
    if (!ventana.isDestroyed()) await new Promise(resolve => { ventana.once('closed', resolve); ventana.close(); });
    await fs.promises.rm(path.join(carpetaSmoke, 'profile'), { recursive: true, force: true });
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
  console.error('No se pudo iniciar Study On.', error?.name || 'Error');
  app.quit();
});

app.on('window-all-closed', () => app.quit());

ipcMain.handle('save-file', async (event, { options, content } = {}) => {
  comprobarEmisorApp(event);
  if (typeof content !== 'string') return { success: false, errorCode: 'escritura' };
  if (Buffer.byteLength(content, 'utf8') > MAX_BYTES_RESPALDO) return { success: false, errorCode: 'limite' };
  try {
    const ventana = BrowserWindow.fromWebContents(event.sender);
    const resultado = ventana
      ? await dialog.showSaveDialog(ventana, crearOpcionesDialogoGuardar(options, app.getPath('documents')))
      : await dialog.showSaveDialog(crearOpcionesDialogoGuardar(options, app.getPath('documents')));
    if (resultado.canceled || !resultado.filePath) return { success: false, canceled: true };
    await guardarArchivoPrivado(resultado.filePath, content, 'utf8');
    return { success: true, filePath: resultado.filePath };
  } catch (error) {
    console.error('No se pudo completar el diálogo o escritura de exportación. Código:', typeof error?.code === 'string' ? error.code : 'desconocido');
    return { success: false, errorCode: clasificarErrorEscritura(error) };
  }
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
