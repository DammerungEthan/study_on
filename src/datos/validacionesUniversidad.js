import { tr } from '../i18n';
import { fechaValida } from './constantes';

const normalizarTextoComparacion = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');

export const TIPOS_EVALUACION = ['Parcial', 'Quiz', 'Entrega', 'Exposición', 'Otro'];

export const validarEvaluacion = ({ evaluacion, asignaturas = [], evaluaciones = [], hoy, idEditando = null }) => {
  const titulo = String(evaluacion?.titulo || '').trim();
  const estudiar = String(evaluacion?.estudiar || '').trim();
  const fecha = String(evaluacion?.fecha || '').trim();
  const asignaturaId = evaluacion?.asignaturaId;
  const edicionExistente = Boolean(idEditando && evaluaciones.some(actual => actual.id === idEditando));

  if (!titulo) return tr('Escribe qué se evaluará.');
  if (titulo.length > 120) return tr('El nombre no puede superar 120 caracteres.');
  if (!fechaValida(fecha)) return tr('Selecciona una fecha válida.');
  if (hoy && !edicionExistente && fecha < hoy) return tr('La fecha debe ser hoy o posterior.');
  if (asignaturaId && !asignaturas.some(asignatura => asignatura.id === asignaturaId)) return tr('La asignatura ya no pertenece al semestre activo. Selecciónala de nuevo o deja la evaluación como general.');
  if (!estudiar) return tr('Describe qué debes estudiar o preparar.');
  if (estudiar.length > 2000) return tr('La descripción no puede superar 2000 caracteres.');
  if (!TIPOS_EVALUACION.includes(evaluacion?.tipo)) return tr('Selecciona un tipo de evaluación válido.');

  const tituloNormalizado = normalizarTextoComparacion(titulo);
  const duplicada = evaluaciones.some(actual => actual.id !== idEditando
    && actual.fecha === fecha
    && actual.asignaturaId === asignaturaId
    && normalizarTextoComparacion(actual.titulo) === tituloNormalizado);
  if (duplicada) return tr('Ya existe una evaluación con ese nombre, asignatura y fecha.');
  return '';
};
