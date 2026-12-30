import { diaDelAnio, diasEnAnio } from './constantes';

// En el orden del menú lateral: lo siguen Ctrl+1–6 y Ctrl+Tab.
export const PAGINAS = ['inicio', 'calendario', 'apuntes', 'mazos', 'universidad', 'proyectos'];

export const paginaTrasAtajo = (actual, { key, code, shiftKey }) => {
  if (key === 'Tab') {
    const indice = Math.max(0, PAGINAS.indexOf(actual));
    return PAGINAS[(indice + (shiftKey ? -1 : 1) + PAGINAS.length) % PAGINAS.length];
  }
  // Por código físico: en teclados AZERTY la fila de números escribe otros signos.
  const numero = !shiftKey && /^(?:Digit|Numpad)([1-9])$/.exec(code || '');
  return numero ? PAGINAS[Number(numero[1]) - 1] || null : null;
};

export const calcularDesplazamientoTimeline = (fecha, anio, anchoContenido, anchoVisible, anchoColumna = 24, anchoEtiqueta = 44) => {
  const totalDias = diasEnAnio(anio);
  const indice = Math.max(0, Math.min(totalDias - 1, diaDelAnio(fecha, anio)));
  const centroDia = anchoEtiqueta + indice * anchoColumna + anchoColumna / 2;
  const viewport = Math.max(0, Number(anchoVisible) || 0);
  const maximo = Math.max(0, (Number(anchoContenido) || 0) - viewport);
  return Math.max(0, Math.min(maximo, centroDia - viewport / 2));
};
