import { tr } from '../i18n';
import { fechaValida } from './constantes';

const textoComparable = valor => String(valor || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('es');

export const validarProyecto = ({ proyecto, proyectos = [], asignaturas = null, idEditando = null }) => {
  const nombre = String(proyecto?.nombre || '').trim();
  const descripcion = String(proyecto?.descripcion || '').trim();
  if (!nombre) return tr('Escribe un nombre para el proyecto.');
  if (nombre.length > 80) return tr('El nombre del proyecto no puede superar 80 caracteres.');
  if (descripcion.length > 2000) return tr('La descripción no puede superar 2000 caracteres.');
  if (proyecto?.requiereAsignatura && !proyecto?.asignaturaId) return tr('Selecciona la asignatura a la que pertenece este proyecto universitario.');
  if (proyecto?.asignaturaId && asignaturas && !asignaturas.some(asignatura => asignatura.id === proyecto.asignaturaId)) return tr('La asignatura seleccionada ya no existe. Selecciónala de nuevo.');
  const repetido = proyectos.some(actual => actual.id !== idEditando
    && actual.asignaturaId === (proyecto.asignaturaId || null)
    && textoComparable(actual.nombre) === textoComparable(nombre));
  if (repetido) return tr('Ya existe un proyecto con ese nombre para esta asignatura.');
  return '';
};

export const validarBloqueProyecto = ({ bloque, proyectos = [] }) => {
  if (!proyectos.some(proyecto => proyecto.id === bloque?.proyectoId)) return tr('Selecciona un proyecto válido.');
  if (!fechaValida(String(bloque?.fecha || ''))) return tr('Selecciona una fecha válida para el bloque.');
  const dias = Number(bloque?.dias);
  if (!Number.isInteger(dias) || dias < 1 || dias > 365) return tr('La duración debe ser un número entero entre 1 y 365 días.');
  if (String(bloque?.titulo || '').trim().length > 120) return tr('El título del bloque no puede superar 120 caracteres.');
  const horaInicio = String(bloque?.horaInicio || '').trim();
  const horaFin = String(bloque?.horaFin || '').trim();
  const horaValida = hora => !hora || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora);
  if (!horaValida(horaInicio) || !horaValida(horaFin)) return tr('Usa la hora en formato 24 horas, por ejemplo 09:30.');
  if (horaInicio && horaFin && horaFin <= horaInicio) return tr('La hora de fin debe ser posterior a la hora de inicio.');
  return '';
};

export const validarEnlaceProyecto = ({ enlace, enlaces = [] }) => {
  const titulo = String(enlace?.titulo || '').trim();
  let url = String(enlace?.url || '').trim();
  if (!url) return { error: tr('Escribe la dirección del enlace.') };
  if (url.length > 2048) return { error: tr('El enlace supera el máximo de 2048 caracteres.') };
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) throw new Error('invalid');
  } catch {
    return { error: tr('Escribe una dirección web válida, por ejemplo https://github.com/usuario/proyecto.') };
  }
  if (enlaces.some(actual => String(actual.url || '').replace(/\/$/, '').toLocaleLowerCase() === url.replace(/\/$/, '').toLocaleLowerCase())) {
    return { error: tr('Ese enlace ya está agregado al proyecto.') };
  }
  if (enlaces.length >= 30) return { error: tr('Un proyecto puede tener hasta 30 enlaces.') };
  return { error: '', enlace: { titulo: titulo.slice(0, 80) || tr('Enlace'), url } };
};

export const validarTituloNotaProyecto = ({ titulo, notas = [], idEditando = null }) => {
  const limpio = String(titulo || '').trim();
  if (!limpio) return tr('Escribe un nombre para la nota.');
  if (limpio.length > 80) return tr('El nombre de la nota no puede superar 80 caracteres.');
  if (notas.some(nota => nota.id !== idEditando && textoComparable(nota.titulo) === textoComparable(limpio))) return tr('Ya existe una nota con ese nombre en este proyecto.');
  return '';
};

export const validarNotaProyecto = ({ nota, proyecto, notas = [], idEditando = null }) => {
  if (!proyecto || !Array.isArray(proyecto.bloques)) return tr('El proyecto ya no está disponible.');
  const bloqueId = typeof nota?.bloqueId === 'string' && nota.bloqueId ? nota.bloqueId : null;
  if (bloqueId && !proyecto.bloques.some(bloque => bloque.id === bloqueId)) return tr('El bloque asociado ya no existe. Mueve la nota a General o elige otro bloque.');
  if (nota?.carpetaId && !proyecto.carpetasNotas?.some(carpeta => carpeta.id === nota.carpetaId && (carpeta.bloqueId || null) === bloqueId)) return tr('La carpeta asociada ya no existe en este bloque.');
  return validarTituloNotaProyecto({ titulo: nota?.titulo, notas: notas.filter(item => (item.bloqueId || null) === bloqueId), idEditando });
};

export const validarNombreCarpetaProyecto = ({ nombre, carpetas = [], idEditando = null }) => {
  const limpio = String(nombre || '').trim();
  if (!limpio) return tr('Escribe un nombre para la carpeta.');
  if (limpio.length > 40) return tr('El nombre de la carpeta no puede superar 40 caracteres.');
  if (carpetas.length >= 100 && !idEditando) return tr('Este proyecto ya tiene el máximo de 100 carpetas.');
  if (carpetas.some(carpeta => carpeta.id !== idEditando && textoComparable(carpeta.nombre) === textoComparable(limpio))) return tr('Ya existe una carpeta con ese nombre.');
  return '';
};
