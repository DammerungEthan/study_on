import { tr } from '../i18n';
import { useCallback } from 'react';
import { validarCalificacion } from '../datos/calificaciones';

export function useCalificaciones({ setDatos, mostrarAviso, pedirConfirmacion }) {
  const agregarCalificacion = useCallback((semestreId, asignaturaId, evaluacion) => setDatos(prev => {
    let error = '';
    const semestres = (prev.semestres || []).map(semestre => semestre.id !== semestreId ? semestre : {
      ...semestre,
      asignaturas: (semestre.asignaturas || []).map(asignatura => {
        if (asignatura.id !== asignaturaId) return asignatura;
        const evaluaciones = asignatura.evaluaciones || [];
        error = validarCalificacion({ evaluacion, evaluaciones });
        return error ? asignatura : { ...asignatura, evaluaciones: [...evaluaciones, evaluacion] };
      })
    });
    if (error) mostrarAviso(error);
    return { ...prev, semestres };
  }), [setDatos, mostrarAviso]);

  const editarCalificacion = useCallback((semestreId, asignaturaId, evaluacionActualizada) => setDatos(prev => {
    let error = '';
    const semestres = (prev.semestres || []).map(semestre => semestre.id !== semestreId ? semestre : {
      ...semestre,
      asignaturas: (semestre.asignaturas || []).map(asignatura => {
        if (asignatura.id !== asignaturaId) return asignatura;
        const evaluaciones = asignatura.evaluaciones || [];
        error = validarCalificacion({ evaluacion: evaluacionActualizada, evaluaciones, idEditando: evaluacionActualizada.id });
        return error ? asignatura : {
          ...asignatura,
          evaluaciones: evaluaciones.map(item => item.id === evaluacionActualizada.id ? evaluacionActualizada : item)
        };
      })
    });
    if (error) mostrarAviso(error);
    return { ...prev, semestres };
  }), [setDatos, mostrarAviso]);

  const eliminarCalificacion = useCallback((semestreId, asignaturaId, evaluacionId) => pedirConfirmacion(
    tr('Eliminar nota'),
    tr('Se borrará esta calificación y se recalcularán los promedios de la materia y del semestre.'),
    () => setDatos(prev => ({
      ...prev,
      semestres: (prev.semestres || []).map(semestre => semestre.id !== semestreId ? semestre : {
        ...semestre,
        asignaturas: (semestre.asignaturas || []).map(asignatura => asignatura.id !== asignaturaId ? asignatura : {
          ...asignatura,
          evaluaciones: (asignatura.evaluaciones || []).filter(item => item.id !== evaluacionId)
        })
      })
    }))
  ), [pedirConfirmacion, setDatos]);

  return { agregarCalificacion, editarCalificacion, eliminarCalificacion };
}
