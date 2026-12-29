const { contextBridge, ipcRenderer } = require('electron');

// El proceso de escritorio usa el mismo idioma que la interfaz.
try { ipcRenderer.send('idioma:interfaz', window.localStorage.getItem('study-on-idioma')); } catch { /* sin almacenamiento: español */ }

contextBridge.exposeInMainWorld('electronAPI', {
  // La sincronización con GitHub es experimental: solo se muestra si se pide.
  githubSyncVisible: process.env.STUDY_ON_GITHUB_SYNC === '1',
  openExternal: async url => {
    try { return await ipcRenderer.invoke('enlace:externo', url); }
    catch (error) { console.error('No se pudo abrir el enlace externo.', error?.name || 'Error'); return false; }
  },
  controlWindow: accion => ipcRenderer.invoke('ventana:control', accion),
  getWindowState: () => ipcRenderer.invoke('ventana:estado'),
  onWindowStateChanged: callback => {
    const listener = (_evento, estado) => callback(estado);
    ipcRenderer.on('ventana:estado-cambiado', listener);
    return () => ipcRenderer.removeListener('ventana:estado-cambiado', listener);
  },
  onPrepareClose: callback => {
    const listener = () => callback();
    ipcRenderer.on('app:preparar-cierre', listener);
    return () => ipcRenderer.removeListener('app:preparar-cierre', listener);
  },
  onCloseFailed: callback => {
    const listener = () => callback();
    ipcRenderer.on('app:cierre-fallido', listener);
    return () => ipcRenderer.removeListener('app:cierre-fallido', listener);
  },
  confirmClose: saved => ipcRenderer.invoke('app:confirmar-cierre', saved === true),
  saveFile: async (options, content) => {
    try {
      return await ipcRenderer.invoke('save-file', { options, content });
    } catch (error) {
      console.error('Falló la solicitud de exportación desde preload.');
      return { success: false, errorCode: 'escritura' };
    }
  },
  exportPdf: async (html, options) => {
    try {
      return await ipcRenderer.invoke('export-pdf', { html, options });
    } catch (error) {
      console.error('Falló la solicitud de exportación PDF desde preload.');
      return { success: false, errorCode: 'escritura' };
    }
  },
  katexCss: async () => {
    try {
      return await ipcRenderer.invoke('katex-css');
    } catch (error) {
      console.error('Falló la solicitud del estilo de KaTeX.', error?.name || 'Error');
      return '';
    }
  },
  githubStatus: async () => ipcRenderer.invoke('github:status'),
  githubConnect: async token => ipcRenderer.invoke('github:conectar', token),
  githubDisconnect: async () => ipcRenderer.invoke('github:desconectar'),
  githubSync: async (contenido, forzar = false) => ipcRenderer.invoke('github:sincronizar', { contenido, forzar }),
  githubDownload: async () => ipcRenderer.invoke('github:descargar'),
  openStudyWindow: contexto => ipcRenderer.invoke('estudio:abrir', contexto),
  getStudyContext: () => ipcRenderer.invoke('estudio:contexto'),
  updateStudyContext: contexto => ipcRenderer.invoke('estudio:actualizar', contexto),
  studyAction: accion => ipcRenderer.invoke('estudio:accion', accion),
  importApkg: () => ipcRenderer.invoke('estudio:importar-apkg'),
  replyStudyAction: respuesta => ipcRenderer.invoke('estudio:responder-accion', respuesta),
  updateTimer: timer => ipcRenderer.invoke('temporizador:actualizar', timer),
  listMusic: () => ipcRenderer.invoke('musica:listar'),
  toggleMusicPlaylist: (id, playlist) => ipcRenderer.invoke('musica:playlist', { id, playlist }),
  importMusic: () => ipcRenderer.invoke('musica:importar'),
  importMusicFolder: () => ipcRenderer.invoke('musica:importar-carpeta'),
  removeMusic: id => ipcRenderer.invoke('musica:eliminar', id),
  musicUrl: id => `study-on://media/${encodeURIComponent(String(id || ''))}`,
  onTimerExpired: callback => {
    const listener = (_evento, detalle) => callback(detalle);
    ipcRenderer.on('temporizador:vencido', listener);
    return () => ipcRenderer.removeListener('temporizador:vencido', listener);
  },
  closeStudyWindow: () => ipcRenderer.invoke('estudio:cerrar'),
  returnToMainWindow: () => ipcRenderer.invoke('estudio:volver'),
  onStudyUpdate: callback => {
    const listener = (_evento, contexto) => callback(contexto);
    ipcRenderer.on('estudio:actualizar', listener);
    return () => ipcRenderer.removeListener('estudio:actualizar', listener);
  },
  onStudyAction: callback => {
    const listener = (_evento, accion) => callback(accion);
    ipcRenderer.on('estudio:accion', listener);
    return () => ipcRenderer.removeListener('estudio:accion', listener);
  },
  openProjectNotesWindow: contexto => ipcRenderer.invoke('notas-proyecto:abrir', contexto),
  getProjectNotesContext: () => ipcRenderer.invoke('notas-proyecto:contexto'),
  updateProjectNotesContext: contexto => ipcRenderer.invoke('notas-proyecto:actualizar', contexto),
  closeProjectNotesWindow: () => ipcRenderer.invoke('notas-proyecto:cerrar'),
  returnToMainFromProjectNotes: () => ipcRenderer.invoke('notas-proyecto:volver'),
  confirmProjectNotesClose: respuesta => ipcRenderer.invoke('notas-proyecto:confirmar-cierre', respuesta),
  onPrepareProjectNotesClose: callback => {
    const listener = (_evento, solicitud) => callback(solicitud);
    ipcRenderer.on('notas-proyecto:preparar-cierre', listener);
    return () => ipcRenderer.removeListener('notas-proyecto:preparar-cierre', listener);
  },
  onProjectNotesUpdate: callback => {
    const listener = (_evento, contexto) => callback(contexto);
    ipcRenderer.on('notas-proyecto:actualizar', listener);
    return () => ipcRenderer.removeListener('notas-proyecto:actualizar', listener);
  },
  selectProjectNote: notaId => ipcRenderer.send('notas-proyecto:seleccion', notaId),
  updateProjectNoteColor: (notaId, colorHoja) => ipcRenderer.send('notas-proyecto:color', { notaId, colorHoja }),
  onProjectNoteSelected: callback => {
    const listener = (_evento, seleccion) => callback(seleccion);
    ipcRenderer.on('notas-proyecto:seleccion', listener);
    return () => ipcRenderer.removeListener('notas-proyecto:seleccion', listener);
  },
  onProjectNotesClosed: callback => {
    const listener = () => callback();
    ipcRenderer.on('notas-proyecto:cerrada', listener);
    return () => ipcRenderer.removeListener('notas-proyecto:cerrada', listener);
  },
  openSettingsWindow: contexto => ipcRenderer.invoke('configuracion:abrir', contexto),
  getSettingsContext: () => ipcRenderer.invoke('configuracion:contexto'),
  updateSettingsContext: contexto => ipcRenderer.invoke('configuracion:actualizar', contexto),
  settingsAction: accion => ipcRenderer.invoke('configuracion:accion', accion),
  replySettingsAction: respuesta => ipcRenderer.invoke('configuracion:responder-accion', respuesta),
  closeSettingsWindow: () => ipcRenderer.invoke('configuracion:cerrar'),
  returnToMainFromSettings: () => ipcRenderer.invoke('configuracion:volver'),
  onSettingsUpdate: callback => {
    const listener = (_evento, contexto) => callback(contexto);
    ipcRenderer.on('configuracion:actualizar', listener);
    return () => ipcRenderer.removeListener('configuracion:actualizar', listener);
  },
  onSettingsAction: callback => {
    const listener = (_evento, accion) => callback(accion);
    ipcRenderer.on('configuracion:accion', listener);
    return () => ipcRenderer.removeListener('configuracion:accion', listener);
  }
});
