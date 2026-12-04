let contextoAudio = null;

export async function prepararAudioTemporizador() {
  if (typeof window === 'undefined') return false;
  const Constructor = window.AudioContext || window.webkitAudioContext;
  if (!Constructor) return false;
  if (!contextoAudio || contextoAudio.state === 'closed') contextoAudio = new Constructor();
  if (contextoAudio.state === 'suspended') await contextoAudio.resume();
  return true;
}

export async function reproducirTonoTemporizador(tono = 'suave', volumen = 45) {
  if (tono === 'silencio' || Number(volumen) <= 0) return false;
  if (!await prepararAudioTemporizador()) return false;
  const secuencias = {
    suave: [{ hz: 660, inicio: 0, duracion: 0.16 }, { hz: 880, inicio: 0.2, duracion: 0.2 }],
    campana: [{ hz: 784, inicio: 0, duracion: 0.22 }, { hz: 988, inicio: 0.24, duracion: 0.32 }],
    doble: [{ hz: 740, inicio: 0, duracion: 0.13 }, { hz: 740, inicio: 0.2, duracion: 0.13 }, { hz: 880, inicio: 0.42, duracion: 0.2 }]
  };
  const secuencia = secuencias[tono] || secuencias.suave;
  const ahora = contextoAudio.currentTime;
  const ganancia = contextoAudio.createGain();
  ganancia.gain.setValueAtTime(Math.max(0, Math.min(100, Number(volumen) || 0)) / 100 * 0.18, ahora);
  ganancia.connect(contextoAudio.destination);
  for (const nota of secuencia) {
    const oscilador = contextoAudio.createOscillator();
    oscilador.type = 'sine';
    oscilador.frequency.setValueAtTime(nota.hz, ahora + nota.inicio);
    oscilador.connect(ganancia);
    oscilador.start(ahora + nota.inicio);
    oscilador.stop(ahora + nota.inicio + nota.duracion);
  }
  ganancia.gain.setValueAtTime(0, ahora + Math.max(...secuencia.map(nota => nota.inicio + nota.duracion)) + 0.1);
  return true;
}
