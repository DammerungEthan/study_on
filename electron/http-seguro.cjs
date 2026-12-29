const { tr } = require('./i18n.cjs');
async function solicitarTextoConTiempo(fetchImpl, url, opciones = {}, timeoutMs = 30000) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);
  try {
    const respuesta = await fetchImpl(url, { ...opciones, signal: controlador.signal });
    const texto = await respuesta.text();
    return { respuesta, texto };
  } catch (error) {
    if (controlador.signal.aborted) {
      const segundos = Math.ceil(timeoutMs / 1000);
      throw new Error(tr('La solicitud a GitHub superó el límite de {0} {1}.', segundos, segundos === 1 ? 'segundo' : 'segundos'));
    }
    throw error;
  } finally {
    clearTimeout(temporizador);
  }
}

module.exports = { solicitarTextoConTiempo };
