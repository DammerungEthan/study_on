// Qué estudiar hoy: cruza las evaluaciones próximas con las tarjetas pendientes.
import { idMazoDeTarjeta } from './repasoEstudio';
import { leerMetaDiariaMazo, resumirCuotaNuevasDiaria } from './preferenciasEstudioActivo';

export const DIAS_HORIZONTE_PLAN = 21;
const DIAS_PARA_PRACTICAR_TODO = 3;

const diasEntre = (desde, hasta) => Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86400000);
const plural = (n, singular, varias) => `${n} ${n === 1 ? singular : varias}`;
const cuando = dias => dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`;

export const recomendarEstudio = ({ evaluaciones = [], semestres = [], proyectos = [], mazos = [], preguntas = [], historial = [], hoy, ahora = Date.now(), almacenamiento = null, maximo = 3 }) => {
  const porMazo = new Map();
  preguntas.forEach(tarjeta => {
    if (!tarjeta?.pregunta || !tarjeta.respuesta) return;
    const id = idMazoDeTarjeta(tarjeta);
    const resumen = porMazo.get(id) || { total: 0, pendientes: 0, nuevas: 0 };
    resumen.total += 1;
    if (!(tarjeta.intentos > 0)) resumen.nuevas += 1;
    else if (tarjeta.aprendizajeHasta ? tarjeta.aprendizajeHasta <= ahora : tarjeta.proximaRevision <= hoy) resumen.pendientes += 1;
    porMazo.set(id, resumen);
  });
  const materias = new Map(semestres.flatMap(semestre => semestre.asignaturas || []).map(materia => [materia.id, materia]));
  const materiaDeProyecto = new Map(proyectos.map(proyecto => [proyecto.id, proyecto.asignaturaId]));
  const materiaDeMazo = mazo => mazo.vinculoTipo === 'asignatura' ? mazo.vinculoId : mazo.vinculoTipo === 'proyecto' ? materiaDeProyecto.get(mazo.vinculoId) : null;

  // Las nuevas se reparten entre los días que quedan, sin pasar del límite del mazo.
  const hoyEnMazo = (mazo, dias) => {
    const resumen = porMazo.get(mazo.id) || { total: 0, pendientes: 0, nuevas: 0 };
    const cuota = resumirCuotaNuevasDiaria(historial, mazo.id, hoy, leerMetaDiariaMazo(mazo.id, almacenamiento));
    const repartidas = dias === null ? 0 : Math.max(0, Math.ceil((resumen.nuevas + cuota.realizados) / Math.max(1, dias)) - cuota.realizados);
    const nuevas = Math.min(resumen.nuevas, cuota.restantes, repartidas);
    return { mazo, total: resumen.total, pendientes: resumen.pendientes, nuevas, hoy: resumen.pendientes + nuevas };
  };

  const plan = [];
  const materiasVistas = new Set();
  const proximas = evaluaciones
    .filter(item => !item.hecha && materias.has(item.asignaturaId) && item.fecha >= hoy && diasEntre(hoy, item.fecha) <= DIAS_HORIZONTE_PLAN)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  for (const evaluacion of proximas) {
    if (materiasVistas.has(evaluacion.asignaturaId)) continue;
    materiasVistas.add(evaluacion.asignaturaId);
    const materia = materias.get(evaluacion.asignaturaId);
    const dias = diasEntre(hoy, evaluacion.fecha);
    const motivo = `${evaluacion.titulo} ${cuando(dias)}`;
    const propios = mazos.filter(mazo => materiaDeMazo(mazo) === materia.id).map(mazo => hoyEnMazo(mazo, dias)).sort((a, b) => b.hoy - a.hoy || b.total - a.total);
    const total = propios.reduce((suma, item) => suma + item.total, 0);
    const paraHoy = propios.reduce((suma, item) => suma + item.hoy, 0);
    const base = { id: evaluacion.id, mazoId: propios[0]?.mazo.id || materia.id };
    if (paraHoy) {
      const partes = [];
      const pendientes = propios.reduce((suma, item) => suma + item.pendientes, 0);
      if (pendientes) partes.push(plural(pendientes, 'repaso', 'repasos'));
      if (paraHoy > pendientes) partes.push(plural(paraHoy - pendientes, 'nueva', 'nuevas'));
      plan.push({ ...base, titulo: `Estudia al menos ${plural(paraHoy, 'tarjeta', 'tarjetas')} de ${materia.nombre}`, detalle: `${motivo} · ${partes.join(' y ')}` });
    } else if (!total) {
      plan.push({ ...base, titulo: `Crea tarjetas de ${materia.nombre}`, detalle: `${motivo} · todavía no tiene ninguna` });
    } else if (dias <= DIAS_PARA_PRACTICAR_TODO) {
      plan.push({ ...base, titulo: `Practica todo el mazo de ${materia.nombre}`, detalle: `${motivo} · ${plural(total, 'tarjeta', 'tarjetas')}` });
    }
  }
  const sinEvaluacion = mazos.filter(mazo => !materiasVistas.has(materiaDeMazo(mazo)))
    .map(mazo => hoyEnMazo(mazo, null)).filter(item => item.pendientes)
    .sort((a, b) => b.pendientes - a.pendientes);
  sinEvaluacion.forEach(({ mazo, pendientes }) => plan.push({ id: mazo.id, mazoId: mazo.id, titulo: `Repasa ${plural(pendientes, 'tarjeta', 'tarjetas')} de ${mazo.nombre}`, detalle: 'Les toca hoy según tu último repaso' }));
  return plan.slice(0, maximo);
};
