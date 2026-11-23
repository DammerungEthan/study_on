async function exportarHtmlPdf({ html, archivoTemporal, archivoDestino, crearVentana, escribir, eliminar, esperar = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  const ventana = crearVentana();
  try {
    await escribir(archivoTemporal, html, 'utf8');
    await ventana.loadFile(archivoTemporal);
    await esperar(900);
    const pdf = await ventana.webContents.printToPDF({ landscape: false, displayHeaderFooter: false, printBackground: true, preferCSSPageSize: true });
    await escribir(archivoDestino, pdf);
    return { success: true, filePath: archivoDestino };
  } finally {
    ventana.destroy();
    await eliminar(archivoTemporal).catch(() => {});
  }
}

module.exports = { exportarHtmlPdf };
