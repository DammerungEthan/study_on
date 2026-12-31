// Cálculos derivados de los registros de estudio.
import { fechaKey } from './constantes';

export const milisegundosTranscurridos = (temporizador, ahora = Date.now()) => {
  if (!temporizador) return 0;
  const tramoActivo = temporizador.running && temporizador.inicioTramo
    ? Math.max(0, ahora - temporizador.inicioTramo)
    : 0;
  const total = Math.max(0, (temporizador.tiempoAcumuladoMs || 0) + tramoActivo);
  // Una cuenta atrás no suma más de lo que dura, aunque se cierre tarde.
  return temporizador.mode === 'countdown' && temporizador.durationSec > 0 ? Math.min(total, temporizador.durationSec * 1000) : total;
};

export const lunesDeSemana = fecha => {
  const lunes = new Date(fecha);
  lunes.setHours(0, 0, 0, 0);
  lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7);
  return lunes;
};

export const acumularSegundosPorFecha = registros => registros.reduce((acumulado, registro) => {
  acumulado[registro.fecha] = (acumulado[registro.fecha] || 0) + (registro.segundos ?? (registro.minutos || 0) * 60);
  return acumulado;
}, {});

// Cuenta un día con tiempo registrado o con tarjetas repasadas.
export function calcularRacha(registros, repasos = [], hoy = new Date()) {
  const set = new Set([...registros, ...repasos].map(r => r.fecha));
  let d = new Date(hoy),
    count = 0;
  if (!set.has(fechaKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(fechaKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
