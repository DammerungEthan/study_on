// Cálculos derivados de los registros de estudio.
import { fechaKey } from './constantes';

export function calcularRacha(registros) {
  const set = new Set(registros.map(r => r.fecha));
  let d = new Date(),
    count = 0;
  if (!set.has(fechaKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(fechaKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
