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

// Si la app se cerró a mitad de una exportación, el HTML con el apunte quedó en
// disco: se borra en el siguiente arranque. Solo toca los archivos que creó la app.
async function limpiarTemporalesPdf(carpeta, fs = require('node:fs').promises) {
  const nombres = await fs.readdir(carpeta).catch(() => []);
  await Promise.all(nombres.filter(nombre => /^study-on-export-[0-9a-f-]{36}\.html$/.test(nombre))
    .map(nombre => fs.unlink(require('node:path').join(carpeta, nombre)).catch(() => {})));
}

module.exports = { exportarHtmlPdf, limpiarTemporalesPdf };
