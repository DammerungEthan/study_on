const path = require('node:path');

async function listarArchivosAudio(carpeta, extensiones, opciones = {}) {
  const maxEntradas = opciones.maxEntradas || 5000;
  const maxPistas = opciones.maxPistas || 100;
  const fs = opciones.fs || require('node:fs/promises');
  const rutas = [];
  let entradasLeidas = 0;
  let limiteAlcanzado = false;

  async function recorrer(actual, profundidad) {
    if (profundidad > 20 || rutas.length >= maxPistas || limiteAlcanzado) return;
    let entradas;
    try { entradas = await fs.readdir(actual, { withFileTypes: true }); }
    catch { return; }
    for (const entrada of entradas) {
      entradasLeidas += 1;
      if (entradasLeidas > maxEntradas) { limiteAlcanzado = true; return; }
      const ruta = path.join(actual, entrada.name);
      if (entrada.isDirectory()) await recorrer(ruta, profundidad + 1);
      else if (entrada.isFile() && extensiones.has(path.extname(entrada.name).toLowerCase())) {
        rutas.push(ruta);
        if (rutas.length >= maxPistas) { limiteAlcanzado = true; return; }
      }
    }
  }

  await recorrer(carpeta, 0);
  return { rutas, limiteAlcanzado, entradasLeidas: Math.min(entradasLeidas, maxEntradas) };
}

module.exports = { listarArchivosAudio };
