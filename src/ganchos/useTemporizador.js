import { useCallback, useState } from 'react';
import { fechaKey } from '../datos/constantes';
import { milisegundosTranscurridos } from '../datos/estadisticas';
export function useTemporizador() {
  const [temporizador, setTemporizador] = useState(null);
  const iniciarTemporizador = useCallback((objetivo = null, modo = 'stopwatch', minutos = 25, fecha = fechaKey(new Date())) => setTemporizador(actual => actual || ({
      running: true,
      mode: modo,
      elapsedSec: 0,
      tiempoAcumuladoMs: 0,
      inicioTramo: Date.now(),
      durationSec: minutos * 60,
      target: {
        ...objetivo,
        fecha: objetivo?.fecha || fecha
      }
    })), []);
  const pausarTemporizador = useCallback(() => setTemporizador(actual => actual ? {
    ...actual,
    running: false,
    tiempoAcumuladoMs: milisegundosTranscurridos(actual),
    inicioTramo: null
  } : actual), []);
  const reanudarTemporizador = useCallback(() => setTemporizador(actual => actual ? {
    ...actual,
    running: true,
    inicioTramo: Date.now()
  } : actual), []);
  return {
    temporizador,
    setTemporizador,
    iniciarTemporizador,
    pausarTemporizador,
    reanudarTemporizador
  };
}
