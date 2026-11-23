const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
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
      console.error('Error en saveFile:', error);
      return { success: false, error: error.message };
    }
  },
  exportPdf: async (html, options) => {
    try {
      return await ipcRenderer.invoke('export-pdf', { html, options });
    } catch (error) {
      console.error('Error en exportPdf:', error);
      return { success: false, error: error.message };
    }
  },
  katexCss: async () => {
    try {
      return await ipcRenderer.invoke('katex-css');
    } catch (error) {
      console.error('Error en katexCss:', error);
      return '';
    }
  },
  githubStatus: async () => ipcRenderer.invoke('github:status'),
  githubConnect: async token => ipcRenderer.invoke('github:conectar', token),
  githubDisconnect: async () => ipcRenderer.invoke('github:desconectar'),
  githubSync: async (contenido, forzar = false) => ipcRenderer.invoke('github:sincronizar', { contenido, forzar }),
  githubDownload: async () => ipcRenderer.invoke('github:descargar')
});
