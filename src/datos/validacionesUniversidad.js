import { fechaValida } from './constantes';

const normalizarTextoComparacion = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');

export const TIPOS_EVALUACION = ['Parcial', 'Quiz', 'Entrega', 'Exposición', 'Otro'];

export const validarEvaluacion = ({ evaluacion, asignaturas = [], evaluaciones = [], hoy, idEditando = null }) => {
  const titulo = String(evaluacion?.titulo || '').trim();
  const estudiar = String(evaluacion?.estudiar || '').trim();
  const fecha = String(evaluacion?.fecha || '').trim();
  const asignaturaId = evaluacion?.asignaturaId;
  const edicionExistente = Boolean(idEditando && evaluaciones.some(actual => actual.id === idEditando));

  if (!titulo) return 'Escribe qué se evaluará.';
  if (titulo.length > 120) return 'El nombre no puede superar 120 caracteres.';
  if (!fechaValida(fecha)) return 'Selecciona una fecha válida.';
  if (hoy && !edicionExistente && fecha < hoy) return 'La fecha debe ser hoy o posterior.';
  if (asignaturaId && !asignaturas.some(asignatura => asignatura.id === asignaturaId)) return 'La asignatura ya no pertenece al semestre activo. Selecciónala de nuevo o deja la evaluación como general.';
  if (!estudiar) return 'Describe qué debes estudiar o preparar.';
  if (estudiar.length > 2000) return 'La descripción no puede superar 2000 caracteres.';
  if (!TIPOS_EVALUACION.includes(evaluacion?.tipo)) return 'Selecciona un tipo de evaluación válido.';

  const tituloNormalizado = normalizarTextoComparacion(titulo);
  const duplicada = evaluaciones.some(actual => actual.id !== idEditando
    && actual.fecha === fecha
    && actual.asignaturaId === asignaturaId
    && normalizarTextoComparacion(actual.titulo) === tituloNormalizado);
  if (duplicada) return 'Ya existe una evaluación con ese nombre, asignatura y fecha.';
  return '';
};
