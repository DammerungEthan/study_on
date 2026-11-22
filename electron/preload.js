const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  showSaveDialog: async (options) => {
    try {
      const result = await ipcRenderer.invoke('show-save-dialog', options);
      return result;
    } catch (error) {
      console.error('Error en showSaveDialog:', error);
      return { canceled: true, filePath: null };
    }
  },
  saveFile: async (filePath, content) => {
    try {
      await ipcRenderer.invoke('save-file', { filePath, content });
      return { success: true };
    } catch (error) {
      console.error('Error en saveFile:', error);
      return { success: false, error: error.message };
    }
  },
  exportPdf: async (html, filePath) => {
    try {
      const result = await ipcRenderer.invoke('export-pdf', { html, filePath });
      return result;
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
