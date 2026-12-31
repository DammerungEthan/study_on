const { tr, fijarIdioma } = require('./i18n.cjs');
const { consultarActualizacion } = require('./actualizaciones.cjs');
const { app, BrowserWindow, protocol, ipcMain, dialog, safeStorage, session, Notification, shell, Menu } = require('electron');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const { crearOpcionesDialogoGuardar, resolverRutaProtocolo, esOrigenApp, clasificarErrorEscritura, mostrarVentanaPantallaCompleta } = require('./utilidades.cjs');
const { destinoRespaldo, sincronizarRespaldo } = require('./sincronizar-respaldo.cjs');
const { exportarHtmlPdf, limpiarTemporalesPdf } = require('./exportar-pdf.cjs');
const { importarApkg, MAX_BYTES_APKG } = require('./importar-apkg.cjs');
const { observarCambios } = require('./vigilancia.cjs');
const { instalarCierreSeguro } = require('./cierre-seguro.cjs');
const { solicitarTextoConTiempo } = require('./http-seguro.cjs');
const { normalizarAccionEstudio, combinarContextoEstudio } = require('./estudio-activo.cjs');
const { normalizarAccionConfiguracion, normalizarContextoConfiguracion } = require('./configuracion.cjs');
const { crearRegistroSolicitudes } = require('./solicitudes-pendientes.cjs');
const { normalizarBibliotecaMusica, alternarPistaEnPlaylist, buscarPistaIgual } = require('./biblioteca-musica.cjs');
const { listarArchivosAudio } = require('./recorrer-musica.cjs');
const { ejecutarPruebaDeHumo } = require('./prueba-humo.cjs');
const carpetaAplicacion = path.resolve(__dirname, '..');
const carpetaSmoke = process.env.STUDY_ON_SMOKE === '1'
  ? path.join(os.tmpdir(), `study-on-smoke-${process.pid}`)
  : null;
if (carpetaSmoke) {
  app.setPath('userData', path.join(carpetaSmoke, 'profile'));
  // Sin GPU (CI bajo Xvfb) capturePage falla con UnknownVizError.
  app.disableHardwareAcceleration();
}
const REPOSITORIO_GITHUB = { owner: 'DammerungEthan', repo: 'study-on-data' };
const RUTA_RESPALDO_GITHUB = 'respaldo.json';
const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;
let ventanaPrincipal = null;
let ventanaConfiguracion = null;
const solicitudesEstudioPendientes = crearRegistroSolicitudes();
const solicitudesConfiguracionPendientes = crearRegistroSolicitudes();
let contextoEstudioActivo = { asignaturas: [], preguntas: [], asignaturaId: null };
let contextoConfiguracion = { datos: {}, github: {} };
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
  if (!ventana || ![ventanaPrincipal, ventanaConfiguracion].includes(ventana)) throw new Error(tr('Ventana no autorizada para controlar su marco.'));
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
      if (!informacion.isFile()) throw new Error(tr('El archivo de configuración {0} no es un archivo regular.', path.basename(archivo)));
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

// Clic derecho en los campos de texto. Donde la interfaz abre su propio menú, este no llega.
function instalarMenuTexto(ventana) {
  ventana.webContents.on('context-menu', (_evento, datos) => {
    if (!datos.isEditable && !datos.selectionText) return;
    const puede = datos.editFlags || {};
    Menu.buildFromTemplate([
      ...(datos.isEditable ? [{ label: tr('Deshacer'), role: 'undo', enabled: puede.canUndo }, { label: tr('Rehacer'), role: 'redo', enabled: puede.canRedo }, { type: 'separator' }, { label: tr('Cortar'), role: 'cut', enabled: puede.canCut }] : []),
      { label: tr('Copiar'), role: 'copy', enabled: puede.canCopy },
      ...(datos.isEditable ? [{ label: tr('Pegar'), role: 'paste', enabled: puede.canPaste }] : []),
      { label: tr('Seleccionar todo'), role: 'selectAll' }
    ]).popup({ window: ventana });
  });
}

ipcMain.on('idioma:interfaz', (_evento, valor) => fijarIdioma(valor));
ipcMain.handle('app:actualizacion', evento => {
  comprobarEmisorApp(evento);
  const { net } = require('electron');
  return consultarActualizacion((url, opciones) => net.fetch(url, opciones), app.getVersion());
});
ipcMain.handle('app:festivos', (evento, entrada = {}) => {
  comprobarEmisorApp(evento);
  const { festivosDe, paisDelSistema } = require('./festivos.cjs');
  const pais = entrada.pais === 'auto' ? paisDelSistema(app.getLocaleCountryCode(), process.env) : String(entrada.pais || '');
  return { pais, festivos: festivosDe({ ...entrada, pais }) };
});
ipcMain.handle('app:regiones', (evento, entrada = {}) => {
  comprobarEmisorApp(evento);
  const { codigosDePais, paisDelSistema, regionesDe } = require('./festivos.cjs');
  const sistema = paisDelSistema(app.getLocaleCountryCode(), process.env);
  return { sistema, paises: codigosDePais(), regiones: regionesDe(entrada.pais === 'auto' ? sistema : entrada.pais, entrada.idioma) };
});
ipcMain.handle('enlace:externo', async (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (ventanaPrincipal && evento.sender !== ventanaPrincipal.webContents && evento.sender !== ventanaConfiguracion?.webContents) {
    throw new Error(tr('Ventana no autorizada para abrir enlaces.'));
  }
  if (typeof entrada !== 'string' || entrada.length > 2048) throw new Error(tr('Enlace no válido.'));
  let destino;
  try { destino = new URL(entrada); } catch { throw new Error(tr('Enlace no válido.')); }
  if (!['http:', 'https:', 'mailto:'].includes(destino.protocol) || (destino.protocol !== 'mailto:' && !destino.hostname)) throw new Error(tr('Tipo de enlace no permitido.'));
  await shell.openExternal(destino.href);
  return true;
});

ipcMain.handle('editor:pegar', evento => {
  comprobarEmisorApp(evento);
  evento.sender.paste();
});

ipcMain.handle('ventana:control', (evento, accion) => {
  const ventana = obtenerVentanaControlada(evento);
  if (accion === 'minimizar') ventana.minimize();
  else if (accion === 'maximizar') ventana.isMaximized() ? ventana.unmaximize() : ventana.maximize();
  else if (accion === 'cerrar') ventana.close();
  else throw new Error(tr('Control de ventana no válido.'));
  return { maximizada: ventana.isMaximized() };
});
ipcMain.handle('ventana:estado', evento => {
  return { maximizada: obtenerVentanaControlada(evento).isMaximized() };
});

function comprobarEmisorApp(evento) {
  if (!evento.senderFrame || !evento.sender.mainFrame || evento.senderFrame !== evento.sender.mainFrame) {
    throw new Error(tr('La solicitud IPC debe originarse en el documento principal de Study On.'));
  }
  if (!esOrigenApp(evento.senderFrame.url)) {
    throw new Error(tr('Origen no autorizado para esta operación.'));
  }
}

function comprobarEmisorPrincipal(evento) {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) {
    throw new Error(tr('Solo la ventana principal puede cambiar los mazos.'));
  }
}

function comprobarEmisorVentanaConfiguracion(evento) {
  comprobarEmisorApp(evento);
  if (!ventanaConfiguracion || evento.sender !== ventanaConfiguracion.webContents) {
    throw new Error(tr('Esta operación solo está disponible desde Configuración.'));
  }
}


function aplicarEscalaInterfaz() {
  for (const ventana of [ventanaPrincipal, ventanaConfiguracion]) {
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
    title: tr('Configuración · Study On'),
    frame: false,
    center: true,
    parent: ventanaPrincipal && !ventanaPrincipal.isDestroyed() ? ventanaPrincipal : undefined,
    show: false,
    backgroundColor: '#12121D',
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
  instalarMenuTexto(ventana);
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
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede abrir Configuración.'));
  return Boolean(abrirVentanaConfiguracion(entrada));
});

ipcMain.handle('configuracion:contexto', evento => {
  comprobarEmisorVentanaConfiguracion(evento);
  return contextoConfiguracion;
});

ipcMain.handle('configuracion:actualizar', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede actualizar Configuración.'));
  return actualizarContextoConfiguracion(entrada);
});

ipcMain.handle('configuracion:accion', async (evento, entrada) => {
  comprobarEmisorVentanaConfiguracion(evento);
  if (!ventanaPrincipal || ventanaPrincipal.isDestroyed()) throw new Error(tr('La ventana principal ya no está disponible.'));
  const accion = normalizarAccionConfiguracion(entrada);
  const confirmaciones = {
    desconectar: { message: tr('¿Desconectar GitHub?'), detail: tr('Se eliminará el token guardado de forma segura. La copia remota permanece en el repositorio.') },
    restaurar: { message: tr('¿Restaurar desde GitHub?'), detail: tr('Los datos locales actuales serán reemplazados por la copia del repositorio privado.') },
    reemplazar: { message: tr('¿Reemplazar el respaldo remoto?'), detail: tr('La copia actual de este equipo reemplazará la versión remota. GitHub conservará las versiones previas en el historial.') },
    importar: { message: tr('¿Importar este respaldo?'), detail: tr('Los datos locales actuales se reemplazarán por el contenido del archivo seleccionado.') },
    restablecer: { message: tr('¿Restaurar las preferencias predeterminadas?'), detail: tr('Se restablecerán apariencia, pestaña inicial, temporizador, música, accesibilidad, métricas y sincronización. Los datos académicos y archivos musicales no se modificarán.') }
  };
  if (confirmaciones[accion.tipo]) {
    const resultado = await dialog.showMessageBox(ventanaConfiguracion, {
      type: 'warning', title: tr('Confirmar acción'), ...confirmaciones[accion.tipo],
      buttons: [tr('Cancelar'), tr('Continuar')], defaultId: 0, cancelId: 0, noLink: true
    });
    if (resultado.response !== 1) return { enviada: false, cancelada: true };
    // Reemplazar los datos de este equipo pide una segunda confirmación con lo que se pierde.
    if (accion.tipo === 'importar' || accion.tipo === 'restaurar') {
      const r = contextoConfiguracion.resumen || {};
      const segunda = await dialog.showMessageBox(ventanaConfiguracion, {
        type: 'warning', title: tr('Confirmar acción'), message: tr('Se perderán los datos actuales de este equipo'),
        detail: [
          `${tr('Materias')}: ${r.materias || 0}`, `${tr('Apuntes')}: ${r.apuntes || 0}`, `${tr('Mazos')}: ${r.mazos || 0}`, `${tr('Tarjetas')}: ${r.tarjetas || 0}`,
          `${tr('Proyectos')}: ${r.proyectos || 0}`, `${tr('Tareas')}: ${r.tareas || 0}`, `${tr('Evaluaciones')}: ${r.evaluaciones || 0}`, `${tr('Sesiones de estudio')}: ${r.sesiones || 0}`,
          '', tr('Solo se recuperan si tienes un respaldo.')
        ].join('\n'),
        buttons: [tr('Cancelar'), tr('Reemplazar todo')], defaultId: 0, cancelId: 0, noLink: true
      });
      if (segunda.response !== 1) return { enviada: false, cancelada: true };
    }
    accion.tipo = `${accion.tipo}Confirmado`;
  }
  const solicitudId = crypto.randomUUID();
  return solicitudesConfiguracionPendientes.crear(solicitudId, 30000, () => {
    ventanaPrincipal.webContents.send('configuracion:accion', { ...accion, solicitudId });
  }, 'Study On no confirmó la acción de Configuración. Comprueba el estado antes de volver a intentarlo.');
});

ipcMain.handle('configuracion:responder-accion', (evento, respuesta) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede confirmar una acción de Configuración.'));
  if (!respuesta || typeof respuesta.solicitudId !== 'string' || respuesta.solicitudId.length > 80) throw new Error(tr('La confirmación de Configuración no es válida.'));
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

ipcMain.handle('estudio:importar-apkg', async evento => {
  comprobarEmisorPrincipal(evento);
  const resultado = await dialog.showOpenDialog(ventanaPrincipal, {
    title: tr('Importar mazo Anki'),
    properties: ['openFile'],
    filters: [{ name: tr('Mazos Anki'), extensions: ['apkg'] }]
  });
  if (resultado.canceled || !resultado.filePaths?.[0]) return { cancelado: true };
  const archivo = resultado.filePaths[0];
  const metadata = await fs.promises.stat(archivo);
  if (!metadata.isFile() || metadata.size > MAX_BYTES_APKG) throw new Error(tr('El archivo .apkg supera el límite de 75 MB.'));
  const contenido = await fs.promises.readFile(archivo);
  return importarApkg(contenido);
});

ipcMain.handle('estudio:actualizar', (evento, contexto) => {
  comprobarEmisorPrincipal(evento);
  contextoEstudioActivo = combinarContextoEstudio(contexto, contextoEstudioActivo);
  return contextoEstudioActivo;
});

ipcMain.handle('estudio:accion', (evento, entrada) => {
  comprobarEmisorPrincipal(evento);
  const accion = normalizarAccionEstudio(entrada);
  const preguntaActual = contextoEstudioActivo.preguntas.find(item => item.id === accion.preguntaId);
  if (accion.tipo === 'crear-mazo') {
    if (contextoEstudioActivo.asignaturas.some(item => item.id === accion.mazo.id)) throw new Error(tr('Ya existe un mazo con este identificador.'));
    if (accion.mazo.vinculoTipo === 'asignatura' && !contextoEstudioActivo.materias.some(item => item.id === accion.mazo.vinculoId)) throw new Error(tr('La materia seleccionada ya no está disponible.'));
    if (accion.mazo.vinculoTipo === 'proyecto' && !contextoEstudioActivo.proyectos.some(item => item.id === accion.mazo.vinculoId)) throw new Error(tr('El proyecto seleccionado ya no está disponible.'));
  } else if (accion.tipo === 'importar') {
    const asignatura = contextoEstudioActivo.asignaturas.find(item => item.id === accion.asignaturaId);
    if (!asignatura) throw new Error(tr('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.'));
    if (accion.operaciones.some(item => item.notaId && !asignatura.notas.some(nota => nota.id === item.notaId))) throw new Error(tr('Una nota importada no pertenece a esta asignatura.'));
    if (accion.operaciones.filter(item => item.tipo === 'crear').length + contextoEstudioActivo.preguntas.length > 5000) throw new Error(tr('El lote supera el límite de 5.000 tarjetas.'));
    for (const item of accion.operaciones.filter(item => item.tipo === 'actualizar')) {
      const existente = contextoEstudioActivo.preguntas.find(pregunta => pregunta.id === item.preguntaId);
      if (!existente || existente.asignaturaId !== accion.asignaturaId) throw new Error(tr('Una tarjeta duplicada cambió antes de importar. Actualiza la vista previa.'));
    }
  } else if (accion.tipo === 'crear' || accion.tipo === 'editar') {
    if (!contextoEstudioActivo.asignaturas.some(item => item.id === accion.asignaturaId)) throw new Error(tr('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.'));
    const asignatura = contextoEstudioActivo.asignaturas.find(item => item.id === accion.asignaturaId);
    if (accion.notaId && !asignatura.notas.some(nota => nota.id === accion.notaId)) throw new Error(tr('La nota no pertenece a esta asignatura.'));
    if (accion.tipo === 'crear' && contextoEstudioActivo.preguntas.length >= 5000) throw new Error(tr('Has alcanzado el límite de 5000 tarjetas.'));
    if (accion.tipo === 'editar' && !preguntaActual) throw new Error(tr('La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.'));
  } else if (!preguntaActual) throw new Error(tr('La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.'));
  const solicitudId = crypto.randomUUID();
  return solicitudesEstudioPendientes.crear(solicitudId, 15000, () => {
    ventanaPrincipal.webContents.send('estudio:accion', { ...accion, solicitudId });
  });
});

ipcMain.handle('estudio:responder-accion', (evento, respuesta) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede confirmar un cambio de tarjetas.'));
  if (!respuesta || typeof respuesta.solicitudId !== 'string' || respuesta.solicitudId.length > 80) throw new Error(tr('La confirmación del cambio no es válida.'));
  return { recibida: solicitudesEstudioPendientes.resolver(respuesta.solicitudId, respuesta) };
});

ipcMain.handle('temporizador:actualizar', (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede actualizar el temporizador.'));
  if (entrada && entrada.mode === 'countdown' && entrada.running === true && (typeof entrada.sessionId !== 'string' || !entrada.sessionId || entrada.sessionId.length > 100
    || !Number.isInteger(entrada.durationSec) || entrada.durationSec < 60 || entrada.durationSec > 86400
    || !Number.isFinite(entrada.inicioTramo) || entrada.inicioTramo <= 0
    || !Number.isFinite(entrada.tiempoAcumuladoMs) || entrada.tiempoAcumuladoMs < 0)) {
    throw new Error(tr('El estado del temporizador no es válido.'));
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
  // Los temporizadores de Node no avanzan con el equipo suspendido: se mira la hora
  // real cada segundo para que el aviso no llegue tarde al despertar.
  const limite = Date.now() + demora;
  const vigilar = () => {
    if (temporizadorSistemaId !== sesionId || temporizadoresNotificados.has(sesionId)) return;
    if (Date.now() < limite) { temporizadorSistema = setTimeout(vigilar, Math.min(1000, limite - Date.now())); return; }
    temporizadorSistema = null;
    temporizadorSistemaId = null;
    temporizadoresNotificados.add(sesionId);
    let notificacionNativa = false;
    try {
      if (Notification.isSupported()) {
        new Notification({ title: 'Study On', body: tr('Terminó el temporizador. Vuelve a la app para revisar tu sesión.'), silent: true }).show();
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
  };
  temporizadorSistema = setTimeout(vigilar, Math.min(1000, demora));
  return { programado: true, demora };
});

ipcMain.handle('musica:listar', async evento => {
  comprobarEmisorApp(evento);
  return leerBibliotecaMusica();
});

ipcMain.handle('musica:playlist', async (evento, entrada) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede organizar la biblioteca musical.'));
  if (!entrada || typeof entrada.id !== 'string' || !/^[a-f0-9-]{36}$/i.test(entrada.id)) throw new Error(tr('La playlist solicitada no es válida.'));
  const biblioteca = await leerBibliotecaMusica();
  if (!biblioteca.pistas.some(pista => pista.id === entrada.id)) throw new Error(tr('La pista ya no está en la biblioteca.'));
  const actualizada = { ...biblioteca, playlists: alternarPistaEnPlaylist(biblioteca.playlists, entrada.id, entrada.playlist) };
  await guardarBibliotecaMusica(actualizada);
  return actualizada;
});

ipcMain.handle('musica:importar', async evento => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede importar música.'));
  const seleccion = await dialog.showOpenDialog(ventanaPrincipal, {
    title: tr('Importar música local'), properties: ['openFile'],
    filters: [{ name: tr('Audio compatible'), extensions: ['mp3', 'wav', 'ogg'] }]
  });
  if (seleccion.canceled || !seleccion.filePaths?.[0]) return { cancelada: true };
  const origen = seleccion.filePaths[0];
  const extension = path.extname(origen).toLowerCase();
  if (!EXTENSIONES_AUDIO.has(extension)) throw new Error(tr('Formato no compatible. Selecciona MP3, WAV u OGG.'));
  const informacion = await fs.promises.stat(origen);
  if (!informacion.isFile() || informacion.size < 16) throw new Error(tr('El archivo no parece ser una pista de audio válida.'));
  if (informacion.size > MAX_BYTES_PISTA_MUSICA) throw new Error(tr('La pista supera el límite de 100 MB.'));
  const archivo = await fs.promises.open(origen, 'r');
  const cabecera = Buffer.alloc(16);
  try { await archivo.read(cabecera, 0, cabecera.length, 0); }
  finally { await archivo.close(); }
  if (!detectarTipoAudio(extension, cabecera)) throw new Error(tr('La extensión no coincide con el contenido de audio admitido.'));
  const rutaDePista = pista => path.join(CARPETA_MUSICA_LOCAL(), `${pista.id}${pista.extension}`);
  const repetida = await buscarPistaIgual((await leerBibliotecaMusica()).pistas, origen, extension, informacion.size, rutaDePista);
  if (repetida) return { repetida: true, nombre: repetida.nombre };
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
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede importar música.'));
  const seleccion = await dialog.showOpenDialog(ventanaPrincipal, {
    title: tr('Importar carpeta de música'), properties: ['openDirectory']
  });
  if (seleccion.canceled || !seleccion.filePaths?.[0]) return { cancelada: true };
  const exploracion = await listarArchivosAudio(seleccion.filePaths[0], EXTENSIONES_AUDIO, { maxEntradas: 5000, maxPistas: 100 });
  if (!exploracion.rutas.length) return { pistas: [], omitidas: 0, limiteAlcanzado: exploracion.limiteAlcanzado };

  const biblioteca = await leerBibliotecaMusica();
  const nuevas = [];
  const archivosCopiados = [];
  const razones = {};
  let repetidas = 0;
  let bytesImportados = 0;
  const rutaDePista = pista => path.join(CARPETA_MUSICA_LOCAL(), `${pista.id}${pista.extension}`);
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
        if (await buscarPistaIgual([...biblioteca.pistas, ...nuevas], origen, extension, informacion.size, rutaDePista)) { repetidas += 1; continue; }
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
    throw new Error(tr('No se pudo guardar la biblioteca musical. Revisa el espacio disponible y los permisos.'));
  }
  return { pistas: nuevas, repetidas, omitidas: Object.values(razones).reduce((total, cantidad) => total + cantidad, 0), razones, limiteAlcanzado: exploracion.limiteAlcanzado };
});

ipcMain.handle('musica:eliminar', async (evento, idPista) => {
  comprobarEmisorApp(evento);
  if (!ventanaPrincipal || evento.sender !== ventanaPrincipal.webContents) throw new Error(tr('Solo la ventana principal puede administrar la biblioteca musical.'));
  const biblioteca = await leerBibliotecaMusica();
  const entrada = biblioteca.pistas.find(item => item.id === idPista);
  if (!entrada) throw new Error(tr('La pista ya no está en la biblioteca.'));
  await fs.promises.unlink(path.join(CARPETA_MUSICA_LOCAL(), `${entrada.id}${entrada.extension}`)).catch(error => { if (error.code !== 'ENOENT') throw error; });
  await guardarBibliotecaMusica({
    pistas: biblioteca.pistas.filter(item => item.id !== entrada.id),
    playlists: Object.fromEntries(Object.entries(biblioteca.playlists).map(([clave, ids]) => [clave, ids.filter(id => id !== entrada.id)]))
  });
  return { eliminada: true };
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

    // La exportación web no copia las fuentes de KaTeX: se sirven desde su paquete.
    const fuenteKatex = rutaSolicitada.match(/^\/_expo\/static\/css\/fonts\/(KaTeX_[\w-]+\.(?:woff2?|ttf))$/);
    const archivo = fuenteKatex ? path.join(carpetaAplicacion, 'node_modules', 'katex', 'dist', 'fonts', fuenteKatex[1])
      : resolverRutaProtocolo(carpetaWeb, rutaSolicitada);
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
  if (token.length < 20) throw new Error(tr('Pega un token personal de acceso de GitHub válido.'));
  if (typeof safeStorage.isAsyncEncryptionAvailable !== 'function' || !await safeStorage.isAsyncEncryptionAvailable()) {
    throw new Error(tr('No hay una bóveda segura del sistema disponible para guardar el token.'));
  }
  if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text') {
    throw new Error(tr('Linux no tiene una bóveda de contraseñas activa. Configura GNOME Keyring, KWallet o Secret Service y vuelve a intentarlo.'));
  }

  const repo = await solicitudGithub(`/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}`, token);
  if (repo.private !== true) throw new Error(tr('El repositorio configurado no es privado; no se guardó el token.'));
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
  if (!token) throw new Error(tr('Conecta primero tu cuenta/token de GitHub.'));
  if (typeof contenido !== 'string' || !contenido) throw new Error(tr('No hay datos de Study On para sincronizar.'));
  if (Buffer.byteLength(contenido, 'utf8') > MAX_BYTES_RESPALDO) throw new Error(tr('El respaldo supera el máximo de 50 MB para esta sincronización. Reduce o exporta aparte las imágenes grandes.'));
  let paquete;
  try { paquete = JSON.parse(contenido); } catch { throw new Error(tr('El respaldo de Study On no es un JSON válido.')); }
  if (paquete?.formato !== 'study-on-respaldo' || paquete.version !== 1
    || !paquete.datos || typeof paquete.datos !== 'object' || Array.isArray(paquete.datos)) {
    throw new Error(tr('El contenido no tiene el formato de respaldo de Study On.'));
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
  if (!token) throw new Error(tr('Conecta primero tu cuenta/token de GitHub.'));
  const config = await leerConfigGithub();
  const branch = config.branch || 'main';
  const archivo = await obtenerArchivoGithub(token, branch);
  if (!archivo) throw new Error(tr('Todavía no hay un respaldo de Study On en GitHub.'));
  if (Number(archivo.size) > MAX_BYTES_RESPALDO) throw new Error(tr('El respaldo de GitHub supera el límite de 50 MB.'));
  let contenido;
  if (archivo.content && archivo.encoding === 'base64') {
    const codificado = archivo.content.replace(/\s/g, '');
    if (codificado.length > Math.ceil(MAX_BYTES_RESPALDO / 3) * 4 + 4096) {
      throw new Error(tr('El respaldo codificado de GitHub supera el límite de 50 MB.'));
    }
    contenido = Buffer.from(codificado, 'base64').toString('utf8');
  } else {
    const urlRaw = `https://api.github.com/repos/${REPOSITORIO_GITHUB.owner}/${REPOSITORIO_GITHUB.repo}/contents/${RUTA_RESPALDO_GITHUB}?ref=${encodeURIComponent(branch)}`;
    const { respuesta, texto } = await solicitarTextoConTiempo(fetch, urlRaw, { headers: { Accept: 'application/vnd.github.raw+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'Study-On-Desktop' } });
    if (!respuesta.ok) throw new Error(tr('No se pudo descargar el respaldo (HTTP {0}).', respuesta.status));
    contenido = texto;
  }
  if (Buffer.byteLength(contenido, 'utf8') > MAX_BYTES_RESPALDO) throw new Error(tr('El respaldo de GitHub supera el límite de 50 MB.'));
  const hashContenido = crypto.createHash('sha256').update(contenido).digest('hex');
  await guardarConfigGithub({ ...config, destino: destinoRespaldo(REPOSITORIO_GITHUB, RUTA_RESPALDO_GITHUB), branch, lastSha: archivo.sha, lastPayloadHash: hashContenido, lastSyncedAt: new Date().toISOString() });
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
    solicitudesEstudioPendientes.rechazarTodas('Study On se cerró antes de guardar el cambio.');
    solicitudesConfiguracionPendientes.rechazarTodas('Study On se cerró antes de confirmar la acción de Configuración.');
    if (ventanaConfiguracion && !ventanaConfiguracion.isDestroyed()) ventanaConfiguracion.close();
  });

  instalarMenuTexto(ventana);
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
    await ejecutarPruebaDeHumo({
      app, BrowserWindow, fs, path, ventana, carpetaSmoke, carpetaAplicacion,
      estado: { contexto: () => contextoEstudioActivo, configuracion: () => ventanaConfiguracion, huboError: () => errorEnRenderer }
    });
    return;
  }

  if (process.env.STUDY_ON_WATCH === '1') observarCambios({ ventana, carpetaAplicacion, fs, spawn });
}


app.whenReady().then(async () => {
  await asegurarAlmacenamientoPrivadoLinux();
  await limpiarTemporalesPdf(path.join(app.getPath('userData'), 'temp'));
  configurarPermisosSesion();
  registrarProtocoloLocal();
  await abrirVentana();
}).catch(error => {
  const modoSmoke = process.env.STUDY_ON_SMOKE === '1';
  // Fuera de la prueba de humo no se registran detalles, que pueden incluir rutas.
  console.error('No se pudo iniciar Study On.', modoSmoke ? error : error?.name || 'Error');
  // app.quit() saldría con 0 y la prueba parecería correcta.
  if (modoSmoke) app.exit(1); else app.quit();
});

app.on('window-all-closed', () => app.quit());

ipcMain.handle('save-file', async (event, { options, content } = {}) => {
  comprobarEmisorApp(event);
  if (typeof content !== 'string') return { success: false, errorCode: 'escritura' };
  // Cifrado y en base64, un respaldo de 50 MB ocupa un tercio más.
  const limite = content.startsWith('{"formato":"study-on-cifrado"') ? Math.ceil(MAX_BYTES_RESPALDO / 3) * 4 + 1024 : MAX_BYTES_RESPALDO;
  if (Buffer.byteLength(content, 'utf8') > limite) return { success: false, errorCode: 'limite' };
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
    throw new Error(tr('El contenido PDF no es válido o supera el límite de 50 MB.'));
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
