import { useCallback, useState } from 'react';
import { fechaKey } from '../datos/constantes';
import { milisegundosTranscurridos } from '../datos/estadisticas';
const relojInicial = {
  ahora: Date.now(),
  transcurridoMs: 0,
  remainingSec: 0
};
export function useTemporizador() {
  const [temporizador, setTemporizador] = useState(null);
  const [reloj, setReloj] = useState(relojInicial);
  const actualizarReloj = useCallback(ahora => {
    const transcurridoMs = milisegundosTranscurridos(temporizador, ahora);
    const duracionMs = (temporizador?.durationSec || 0) * 1000;
    const cuentaAtras = temporizador?.mode === 'countdown';
    const tiempo = cuentaAtras ? Math.min(transcurridoMs, duracionMs) : transcurridoMs;
    setReloj({
      ahora,
      transcurridoMs: tiempo,
      remainingSec: cuentaAtras ? Math.max(0, Math.ceil((duracionMs - tiempo) / 1000)) : 0
    });
  }, [temporizador]);
  const tiempoActualMs = milisegundosTranscurridos(temporizador, reloj.ahora);
  const segundosEnCurso = Math.floor(tiempoActualMs / 1000);
  const temporizadorVisible = temporizador ? {
    ...temporizador,
    elapsedSec: temporizador.mode === 'countdown' ? Math.max(0, temporizador.durationSec - reloj.remainingSec) : segundosEnCurso,
    remainingSec: reloj.remainingSec
  } : null;
  const iniciarTemporizador = (objetivo = null, modo = 'stopwatch', minutos = 25, fecha = fechaKey(new Date())) => {
    if (temporizador) return;
    setTemporizador({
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
    });
  };
  const pausarTemporizador = () => setTemporizador(actual => actual ? {
    ...actual,
    running: false,
    tiempoAcumuladoMs: milisegundosTranscurridos(actual),
    inicioTramo: null
  } : actual);
  const reanudarTemporizador = () => setTemporizador(actual => actual ? {
    ...actual,
    running: true,
    inicioTramo: Date.now()
  } : actual);
  return {
    temporizador,
    setTemporizador,
    temporizadorVisible,
    segundosEnCurso,
    actualizarReloj,
    iniciarTemporizador,
    pausarTemporizador,
    reanudarTemporizador
  };
}
