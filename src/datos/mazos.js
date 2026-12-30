// Renombrar y borrar mazos. Nunca modifica los objetos recibidos.
import { tr } from '../i18n';

const delMazo = (item, mazoId) => (item.mazoId || item.asignaturaId) === mazoId;

export const validarNombreMazo = nombre => {
  const limpio = String(nombre || '').trim();
  return !limpio || limpio.length > 200 ? tr('Escribe un nombre de hasta 200 caracteres.') : '';
};

export const renombrarMazo = (datos, mazoId, nombre) => ({
  ...datos,
  mazosEstudio: (datos.mazosEstudio || []).map(mazo => mazo.id === mazoId ? { ...mazo, nombre: nombre.trim() } : mazo)
});

export const resumirBorradoMazo = (datos, mazoId) => ({
  tarjetas: (datos.preguntasEstudio || []).filter(item => delMazo(item, mazoId)).length,
  repasos: (datos.historialRepasosEstudio || []).filter(item => delMazo(item, mazoId)).length
});

// Se van el mazo y sus tarjetas; los repasos hechos siguen contando en el historial.
export const eliminarMazo = (datos, mazoId) => {
  const mazo = (datos.mazosEstudio || []).find(item => item.id === mazoId);
  if (!mazo) return datos;
  const contextoNombre = tr('Mazo eliminado · {0}', mazo.nombre).slice(0, 200);
  return {
    ...datos,
    mazosEstudio: datos.mazosEstudio.filter(item => item.id !== mazoId),
    preguntasEstudio: (datos.preguntasEstudio || []).filter(item => !delMazo(item, mazoId)),
    historialRepasosEstudio: (datos.historialRepasosEstudio || []).map(item => delMazo(item, mazoId)
      ? { ...item, mazoId: null, asignaturaId: null, contextoMazoId: null, contextoNombre: item.contextoNombre || contextoNombre }
      : item)
  };
};
