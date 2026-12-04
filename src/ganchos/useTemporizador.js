import { useCallback, useState } from 'react';
import { fechaKey, id } from '../datos/constantes';
import { milisegundosTranscurridos } from '../datos/estadisticas';
export function useTemporizador() {
  const [temporizador, setTemporizador] = useState(null);
  const iniciarTemporizador = useCallback((objetivo = null, modo = 'stopwatch', minutos = 25, fecha = fechaKey(new Date())) => setTemporizador(actual => actual || ({
      running: true,
      mode: modo,
      sessionId: id(),
      elapsedSec: 0,
      tiempoAcumuladoMs: 0,
      inicioTramo: Date.now(),
      durationSec: modo === 'countdown' ? (Number.isInteger(minutos) && minutos >= 1 && minutos <= 1440 ? minutos : 25) * 60 : 0,
      dueAt: modo === 'countdown' ? Date.now() + (Number.isInteger(minutos) && minutos >= 1 && minutos <= 1440 ? minutos : 25) * 60000 : null,
      target: {
        ...objetivo,
        fecha: objetivo?.fecha || fecha
      }
    })), []);
  const pausarTemporizador = useCallback(() => setTemporizador(actual => actual ? {
    ...actual,
    running: false,
    tiempoAcumuladoMs: milisegundosTranscurridos(actual),
    inicioTramo: null,
    dueAt: null
  } : actual), []);
  const reanudarTemporizador = useCallback(() => setTemporizador(actual => actual ? {
    ...actual,
    running: true,
    inicioTramo: Date.now(),
    dueAt: actual.mode === 'countdown' ? Date.now() + Math.max(0, actual.durationSec * 1000 - milisegundosTranscurridos(actual)) : null
  } : actual), []);
  return {
    temporizador,
    setTemporizador,
    iniciarTemporizador,
    pausarTemporizador,
    reanudarTemporizador
  };
}
