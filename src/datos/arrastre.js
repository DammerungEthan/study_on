import { diasEntre, fechaKey, horaTexto, parseFecha } from './constantes';

export const deltaDiasPorArrastre = (pixeles, anchoDia = 24) => Math.round(pixeles / Math.max(1, anchoDia));

export const moverBloquePorDias = (bloque, delta) => {
  const fecha = parseFecha(bloque.fecha);
  fecha.setDate(fecha.getDate() + delta);
  return { ...bloque, fecha: fechaKey(fecha), fechaOriginalInvalida: undefined };
};

export const alargarBloquePorDias = (bloque, delta) => ({ ...bloque, dias: Math.max(1, (Number(bloque.dias) || 1) + delta) });

export const moverEventoConDesplazamiento = (evento, dx, dy, inicioSemana, anchoDia = 116, pixelesHora = 52) => {
  const lunes = fechaKey(inicioSemana);
  const diaActual = Math.max(0, Math.min(6, diasEntre(lunes, evento.fecha) - 1));
  const diaDestino = Math.max(0, Math.min(6, diaActual + deltaDiasPorArrastre(dx, anchoDia)));
  const fecha = parseFecha(lunes);
  fecha.setDate(fecha.getDate() + diaDestino);
  const [hora, minuto] = String(evento.horaInicio || '09:00').split(':').map(Number);
  const [finHora, finMinuto] = String(evento.horaFin || '10:00').split(':').map(Number);
  const duracion = Math.max(30, finHora * 60 + finMinuto - (hora * 60 + minuto));
  const inicio = Math.max(0, Math.min(1380, Math.round((hora * 60 + minuto + dy / Math.max(1, pixelesHora) * 60) / 30) * 30));
  const fin = Math.min(1440, inicio + duracion);
  return { ...evento, fecha: fechaKey(fecha), horaInicio: horaTexto(inicio), horaFin: fin >= 1440 ? '23:59' : horaTexto(fin), fechaOriginalInvalida: undefined };
};

export const cambiarDuracionEvento = (evento, minutos) => {
  const [hora, minuto] = String(evento.horaInicio || '09:00').split(':').map(Number);
  const fin = Math.min(1440, hora * 60 + minuto + Math.max(30, minutos));
  return { ...evento, horaFin: fin >= 1440 ? '23:59' : horaTexto(fin) };
};
