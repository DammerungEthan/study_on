import { tr } from '../i18n';
const MAX_NOTAS = 500;

export const leerNumero = valor => {
  const texto = String(valor ?? '').trim().replace(',', '.');
  return texto ? Number(texto) : NaN;
};

export const validarCalificacion = ({ evaluacion, evaluaciones = [], idEditando = null }) => {
  const nombre = String(evaluacion?.nombre || '').trim();
  const nota = leerNumero(evaluacion?.nota);
  const porcentaje = leerNumero(evaluacion?.porcentaje);
  if (!nombre) return tr('Escribe el nombre de la evaluación.');
  if (nombre.length > 100) return tr('El nombre no puede superar 100 caracteres.');
  if (!Number.isFinite(nota) || nota < 0 || nota > 5) return tr('La nota debe estar entre 0 y 5.');
  if (!Number.isFinite(porcentaje) || porcentaje <= 0 || porcentaje > 100) return tr('El porcentaje debe ser mayor que 0 y máximo 100.');
  if (evaluaciones.length >= MAX_NOTAS && !idEditando) return tr('No puedes agregar más de {0} evaluaciones.', MAX_NOTAS);
  const otro = evaluaciones.filter(item => item.id !== idEditando);
  if (otro.some(item => String(item.nombre || '').trim().toLocaleLowerCase('es') === nombre.toLocaleLowerCase('es'))) return tr('Ya existe una evaluación con ese nombre.');
  const total = otro.reduce((suma, item) => suma + Number(item.porcentaje || 0), 0) + porcentaje;
  if (total > 100.000001) return tr('Los porcentajes suman {0}%; el máximo es 100%.', Number(total.toFixed(2)));
  return '';
};

export const calcularPromedioMateria = evaluaciones => {
  const lista = Array.isArray(evaluaciones) ? evaluaciones : [];
  const porcentajeEvaluado = lista.reduce((suma, item) => suma + Number(item.porcentaje || 0), 0);
  const puntos = lista.reduce((suma, item) => suma + Number(item.nota || 0) * Number(item.porcentaje || 0) / 100, 0);
  return { promedio: Number(puntos.toFixed(3)), porcentajeEvaluado: Number(porcentajeEvaluado.toFixed(2)) };
};

export const calcularPromedioSemestre = asignaturas => {
  const promedios = (asignaturas || []).map(asignatura => calcularPromedioMateria(asignatura.evaluaciones));
  if (!promedios.length) return 0;
  return Number((promedios.reduce((suma, item) => suma + item.promedio, 0) / promedios.length).toFixed(3));
};
