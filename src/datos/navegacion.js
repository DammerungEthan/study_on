import { diaDelAnio, diasEnAnio } from './constantes';

export const calcularDesplazamientoTimeline = (fecha, anio, anchoContenido, anchoVisible, anchoColumna = 24, anchoEtiqueta = 44) => {
  const totalDias = diasEnAnio(anio);
  const indice = Math.max(0, Math.min(totalDias - 1, diaDelAnio(fecha, anio)));
  const centroDia = anchoEtiqueta + indice * anchoColumna + anchoColumna / 2;
  const viewport = Math.max(0, Number(anchoVisible) || 0);
  const maximo = Math.max(0, (Number(anchoContenido) || 0) - viewport);
  return Math.max(0, Math.min(maximo, centroDia - viewport / 2));
};
