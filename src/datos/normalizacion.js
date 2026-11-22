import { fechaKey, pad, id, PALETAS, inicial } from './constantes';
import { acumularSegundosPorFecha } from './estadisticas';

const crearDiasDelAnio = (anio, registros) => {
  const porFecha = acumularSegundosPorFecha(registros);
  const dias = [];
  for (let d = new Date(anio, 0, 1); d <= new Date(anio, 11, 31); d.setDate(d.getDate() + 1)) {
    const key = fechaKey(d);
    dias.push({ key, seconds: porFecha[key] || 0 });
  }
  return dias;
};

const formatearAcumulado = segundos => {
  if (segundos < 60) return `${segundos}s`;
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(segundos % 3600 / 60);
  return horas ? `${horas}h ${pad(minutos)}m` : `${minutos}m`;
};

// Normaliza cualquier estado guardado o importado: completa estructuras,
// repara identificadores y sanea el HTML de las notas antes de mostrarlo.
const normalizarDatos = guardado => {
  const fuente = guardado && typeof guardado === 'object' ? guardado : {};
  const semestres = (Array.isArray(fuente.semestres) ? fuente.semestres : []).map(semestre => ({
    ...semestre,
    id: semestre.id || id(),
    nombre: typeof semestre.nombre === 'string' && semestre.nombre ? semestre.nombre : 'Semestre',
    asignaturas: (Array.isArray(semestre.asignaturas) ? semestre.asignaturas : []).map(asignatura => typeof asignatura === 'string' ? {
      id: id(),
      nombre: asignatura
    } : {
      ...asignatura,
      id: asignatura.id || id(),
      nombre: typeof asignatura.nombre === 'string' && asignatura.nombre ? asignatura.nombre : 'Asignatura',
      notas: Array.isArray(asignatura.notas) ? asignatura.notas.map(nota => ({
        ...nota,
        id: nota.id || id(),
        titulo: typeof nota.titulo === 'string' ? nota.titulo : 'Nota',
        carpetaId: typeof nota.carpetaId === 'string' ? nota.carpetaId : null
      })) : typeof asignatura.apuntes === 'string' ? [{ id: `nota-anterior-${asignatura.id || 'sin-id'}`, titulo: 'Apuntes', carpetaId: null }] : undefined,
      apuntes: undefined,
      carpetas: Array.isArray(asignatura.carpetas) ? asignatura.carpetas.map(carpeta => ({
        ...carpeta,
        id: carpeta.id || id(),
        nombre: typeof carpeta.nombre === 'string' ? carpeta.nombre : 'Carpeta'
      })) : []
    })
  }));
  const semestreActivoId = semestres.some(semestre => semestre.id === fuente.semestreActivoId)
    ? fuente.semestreActivoId
    : (semestres[0]?.id || null);

  return {
    ...inicial,
    ...fuente,
    tema: PALETAS[fuente.tema] ? fuente.tema : inicial.tema,
    distribucion: ['clasica', 'agenda', 'enfoque'].includes(fuente.distribucion) ? fuente.distribucion : inicial.distribucion,
    proyectos: (Array.isArray(fuente.proyectos) ? fuente.proyectos : []).map(proyecto => ({
      ...proyecto,
      bloques: (Array.isArray(proyecto.bloques) ? proyecto.bloques : []).map(bloque => ({
        ...bloque,
        dias: bloque.dias || 1,
        subtareas: Array.isArray(bloque.subtareas) ? bloque.subtareas : []
      }))
    })),
    tareas: Array.isArray(fuente.tareas) ? fuente.tareas : [],
    registros: Array.isArray(fuente.registros) ? fuente.registros : [],
    eventosSemana: Array.isArray(fuente.eventosSemana) ? fuente.eventosSemana : [],
    semestres,
    semestreActivoId
  };
};

export { crearDiasDelAnio, formatearAcumulado, normalizarDatos };
