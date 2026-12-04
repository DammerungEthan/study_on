// Aísla la validación del temporizador para que un valor corrupto no invalide
// la carga del resto de los datos locales.
export const normalizarTemporizadorPersistido = bruto => {
  let valor;
  try {
    valor = typeof bruto === 'string' ? JSON.parse(bruto) : bruto;
  } catch {
    return null;
  }

  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
  if (typeof valor.running !== 'boolean' || !['stopwatch', 'countdown'].includes(valor.mode)) return null;
  if (!Number.isFinite(valor.tiempoAcumuladoMs) || valor.tiempoAcumuladoMs < 0) return null;
  if (valor.running && (!Number.isFinite(valor.inicioTramo) || valor.inicioTramo <= 0)) return null;
  if (!valor.running && valor.inicioTramo !== null && valor.inicioTramo !== undefined
    && (!Number.isFinite(valor.inicioTramo) || valor.inicioTramo <= 0)) return null;
  if (valor.mode === 'countdown' && (!Number.isFinite(valor.durationSec) || valor.durationSec < 60 || valor.durationSec > 86400)) return null;
  if (valor.target !== null && valor.target !== undefined
    && (typeof valor.target !== 'object' || Array.isArray(valor.target))) return null;

  return {
    ...valor,
    sessionId: typeof valor.sessionId === 'string' && valor.sessionId.length <= 100 ? valor.sessionId : `restaurado-${Date.now()}`,
    elapsedSec: Number.isFinite(valor.elapsedSec) && valor.elapsedSec >= 0
      ? valor.elapsedSec
      : Math.floor(valor.tiempoAcumuladoMs / 1000),
    inicioTramo: valor.running ? valor.inicioTramo : valor.inicioTramo || null,
    dueAt: valor.mode === 'countdown' && valor.running
      ? (Number.isFinite(valor.dueAt) ? valor.dueAt : valor.inicioTramo + Math.max(0, valor.durationSec * 1000 - valor.tiempoAcumuladoMs))
      : null,
    target: valor.target || {}
  };
};
