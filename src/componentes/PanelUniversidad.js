import { tr, INICIALES_DIAS, locale } from '../i18n';
// Panel académico: semestres, avance, apuntes, evaluaciones y proyectos.
import { nombreDePais, useFestivos } from '../datos/festivos';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BotonDialogo, PieDialogo } from './Dialogo';
import { Archive, ArchiveRestore, BookOpen, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, ExternalLink, GraduationCap, Layers3, Link2, MoreHorizontal, Pencil, Plus, Timer, Trash2, X } from 'lucide-react-native';
import { fechaCorta, fechaKey, parseFecha, tituloMes } from '../datos/constantes';
import { calcularPromedioMateria } from '../datos/calificaciones';
import { DialogoCalificaciones } from './Semestres';
import { idMazoDeTarjeta, obtenerPreguntasAprenderDisponibles, obtenerPreguntasVencidas } from '../datos/repasoEstudio';
import { CuadriculaCalendario } from './Calendario';
import { BotonAccion, estiloPestana } from './ElementosBase';
import { CampoFecha } from './CampoFecha';
import { TIPOS_EVALUACION, validarEvaluacion } from '../datos/validacionesUniversidad';
import { validarEnlaceProyecto } from '../datos/validacionesProyectos';
import { curva } from '../datos/curva';

const TAREAS_POR_TANDA = 5;
const diasHasta = (fecha, hoy) => Math.round((parseFecha(fecha) - parseFecha(hoy)) / 86400000);
const actividadProyecto = proyecto => (proyecto.bloques || []).reduce((maximo, bloque) => Math.max(maximo, Date.parse(`${bloque.fecha}T00:00:00`) || 0), Math.max(Number(proyecto.actualizadoEn) || 0, Number(proyecto.creadoEn) || 0));
const fondoPlano = { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, boxShadow: 'none', elevation: 0 };

// En escritorio los enlaces se abren en el navegador: la ventana de la app no abre ventanas nuevas.
const abrirEnlace = async (url, alFallar) => {
  try {
    if (window.electronAPI?.openExternal) { if (!await window.electronAPI.openExternal(url)) alFallar(); }
    else await Linking.openURL(url);
  } catch { alFallar(); }
};

export function PanelUniversidad({
  T, C, compacto, semestres, materiasTotal, materiasCompletadas, cantidadNotas,
  tareas, eventos, evaluaciones, proyectos, asignaturas,
  colorProyecto, onCambiarMetaMaterias,
  onNuevaTarea, onNuevoProyecto, onAlternarTarea, onIniciarTarea,
  onEditarTarea, onEliminarTarea, onEditarEvento, onGuardarEvaluacion,
  onCambiarEstadoEvaluacion, onEliminarEvaluacion, onEditarProyecto, onAbrirProyecto, onAgregarBloque, onArchivarProyecto, onCompletarProyecto,
  onEliminarProyecto, onAgregarEnlace, onEliminarEnlace,
  seleccionada, selectorMaterias, mazosEstudio = [], preguntas = [], onRenombrarAsignatura, onEliminarAsignatura, onAlternarAsignatura, onAbrirApuntes, onAbrirMazos,
  onAgregarCalificacion, onEditarCalificacion, onEliminarCalificacion, preferenciasFestivos = {}
}) {
  const [limiteTareas, setLimiteTareas] = useState(TAREAS_POR_TANDA);
  const [editarMeta, setEditarMeta] = useState(false);
  const [borradorMeta, setBorradorMeta] = useState(String(materiasTotal || ''));
  const [mostrarEvaluacion, setMostrarEvaluacion] = useState(false);
  const [guardandoEvaluacion, setGuardandoEvaluacion] = useState(false);
  const guardandoEvaluacionRef = useRef(false);
  const [evaluacion, setEvaluacion] = useState({ titulo: '', fecha: fechaKey(new Date()), asignaturaId: '', estudiar: '', tipo: 'Parcial' });
  const [errorEvaluacion, setErrorEvaluacion] = useState('');
  const [avisoEstadoEvaluacion, setAvisoEstadoEvaluacion] = useState('');
  const [idsEvaluacionActualizando, setIdsEvaluacionActualizando] = useState([]);
  const idsEvaluacionActualizandoRef = useRef(new Set());
  const [idEvaluacionEditando, setIdEvaluacionEditando] = useState(null);
  const [mostrarHistorialEvaluaciones, setMostrarHistorialEvaluaciones] = useState(false);
  const [estadoListaProyectos, setEstadoListaProyectos] = useState('curso');
  const [proyectoRevisar, setProyectoRevisar] = useState(null);
  const [enlacesAbiertos, setEnlacesAbiertos] = useState({});
  const [nuevoEnlace, setNuevoEnlace] = useState({});
  const [errorEnlace, setErrorEnlace] = useState({});
  const [busquedaProyectos, setBusquedaProyectos] = useState('');
  const [ordenProyectos, setOrdenProyectos] = useState('recientes');
  const [gruposAbiertos, setGruposAbiertos] = useState({});
  const [verCompletadas, setVerCompletadas] = useState(false);
  const [menuMateria, setMenuMateria] = useState(false);
  const [nombreEditado, setNombreEditado] = useState(null);
  const [errorNombre, setErrorNombre] = useState('');
  const [verNotas, setVerNotas] = useState(false);
  const [mesCalendarioEvaluaciones, setMesCalendarioEvaluaciones] = useState(() => new Date());
  const { pais: paisFestivos, festivos } = useFestivos(preferenciasFestivos.pais, preferenciasFestivos.region, [mesCalendarioEvaluaciones.getFullYear()]);
  const [fechaEvaluacionSeleccionada, setFechaEvaluacionSeleccionada] = useState('');
  const semestreActual = semestres[semestres.length - 1] || null;
  const semestreMateria = semestres.find(semestre => (semestre.asignaturas || []).some(item => item.id === seleccionada)) || null;
  const materia = semestreMateria?.asignaturas.find(item => item.id === seleccionada) || null;
  useEffect(() => { setMenuMateria(false); setNombreEditado(null); setErrorNombre(''); setVerNotas(false); setGruposAbiertos({}); setVerCompletadas(false); setFechaEvaluacionSeleccionada(''); setMostrarEvaluacion(false); setIdEvaluacionEditando(null); }, [seleccionada]);
  const asignaturasActivas = semestreActual?.asignaturas || [];
  const asignaturasEnTodosLosSemestres = semestres.flatMap(semestre => semestre.asignaturas || []);
  const evaluacionEnEdicion = evaluaciones.find(item => item.id === idEvaluacionEditando) || null;
  const asignaturaAnterior = evaluacionEnEdicion?.asignaturaId && !asignaturasActivas.some(item => item.id === evaluacionEnEdicion.asignaturaId)
    ? { ...(asignaturasEnTodosLosSemestres.find(item => item.id === evaluacionEnEdicion.asignaturaId) || { id: evaluacionEnEdicion.asignaturaId, nombre: tr('Asignatura anterior') }), archivada: true }
    : null;
  const materiaFueraDelActivo = materia && !asignaturasActivas.some(item => item.id === materia.id) && asignaturaAnterior?.id !== materia.id ? materia : null;
  const asignaturasDisponiblesFormulario = [...asignaturasActivas, ...(asignaturaAnterior ? [asignaturaAnterior] : []), ...(materiaFueraDelActivo ? [materiaFueraDelActivo] : [])];
  const materiaPorDefecto = materia?.id || asignaturasActivas[0]?.id || '';
  const materiasPendientes = materiasTotal ? Math.max(0, materiasTotal - materiasCompletadas) : null;
  const proyectosVisibles = useMemo(() => proyectos
    .filter(proyecto => !materia || proyecto.asignaturaId === materia.id)
    .filter(proyecto => estadoListaProyectos === 'archivados' ? Boolean(proyecto.archivado) : estadoListaProyectos === 'completados' ? proyecto.completado === true && !proyecto.archivado : !proyecto.completado && !proyecto.archivado)
    .filter(proyecto => `${proyecto.nombre || ''} ${asignaturas.find(asignatura => asignatura.id === proyecto.asignaturaId)?.nombre || ''}`.toLocaleLowerCase('es').includes(busquedaProyectos.trim().toLocaleLowerCase('es')))
    .sort((a, b) => ordenProyectos === 'nombre'
      ? String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es')
      : actividadProyecto(b) - actividadProyecto(a)),
  [proyectos, estadoListaProyectos, busquedaProyectos, ordenProyectos, asignaturas, materia?.id]);
  const hoy = fechaKey(new Date());
  const evaluacionesOrdenadas = useMemo(() => evaluaciones.filter(item => !materia || item.asignaturaId === materia.id).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.titulo).localeCompare(String(b.titulo))), [evaluaciones, materia?.id]);
  const evaluacionesProximas = useMemo(() => evaluacionesOrdenadas.filter(item => !item.hecha && item.fecha >= hoy), [evaluacionesOrdenadas, hoy]);
  const evaluacionesDelDia = fechaEvaluacionSeleccionada
    ? evaluacionesOrdenadas.filter(item => item.fecha === fechaEvaluacionSeleccionada)
    : mostrarHistorialEvaluaciones
      ? evaluacionesOrdenadas.filter(item => item.hecha || item.fecha < hoy).reverse()
      : evaluacionesProximas;
  const desplazarMesEvaluaciones = cantidad => {
    setMesCalendarioEvaluaciones(actual => new Date(actual.getFullYear(), actual.getMonth() + cantidad, 1));
    setFechaEvaluacionSeleccionada('');
  };
  const guardarMeta = () => {
    const total = Math.max(materiasCompletadas, Math.min(500, Math.round(Number(borradorMeta) || 0)));
    onCambiarMetaMaterias(total);
    setBorradorMeta(String(total));
    setEditarMeta(false);
  };
  const guardarEvaluacion = async () => {
    if (guardandoEvaluacionRef.current) return;
    const error = validarEvaluacion({
      evaluacion,
      asignaturas: asignaturasDisponiblesFormulario,
      evaluaciones,
      hoy,
      idEditando: idEvaluacionEditando
    });
    if (error) return setErrorEvaluacion(error);
    const actual = evaluacionEnEdicion;
    guardandoEvaluacionRef.current = true;
    setGuardandoEvaluacion(true);
    try {
      if (typeof onGuardarEvaluacion !== 'function') throw new Error(tr('La acción de guardar no está disponible.'));
      await onGuardarEvaluacion({
        ...actual,
        ...evaluacion,
        titulo: evaluacion.titulo.trim(),
        estudiar: evaluacion.estudiar.trim(),
        id: idEvaluacionEditando || `eval-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        hecha: Boolean(actual?.hecha)
      });
      setEvaluacion({ titulo: '', fecha: fechaEvaluacionSeleccionada || hoy, asignaturaId: materiaPorDefecto, estudiar: '', tipo: 'Parcial' });
      setIdEvaluacionEditando(null);
      setErrorEvaluacion('');
      setMostrarEvaluacion(false);
    } catch {
      setErrorEvaluacion(tr('No se pudo guardar la evaluación. Conservamos lo que escribiste; vuelve a intentarlo.'));
    } finally {
      guardandoEvaluacionRef.current = false;
      setGuardandoEvaluacion(false);
    }
  };
  const cambiarEstadoEvaluacion = async item => {
    if (idsEvaluacionActualizandoRef.current.has(item.id)) return;
    idsEvaluacionActualizandoRef.current.add(item.id);
    setIdsEvaluacionActualizando([...idsEvaluacionActualizandoRef.current]);
    setAvisoEstadoEvaluacion('');
    try {
      if (typeof onCambiarEstadoEvaluacion !== 'function') throw new Error(tr('La acción de guardar no está disponible.'));
      await onCambiarEstadoEvaluacion({ ...item, hecha: !item.hecha });
    } catch {
      setAvisoEstadoEvaluacion(tr('No se guardó el cambio de «{0}». La evaluación conserva su estado anterior; vuelve a intentarlo.', item.titulo));
    } finally {
      idsEvaluacionActualizandoRef.current.delete(item.id);
      setIdsEvaluacionActualizando([...idsEvaluacionActualizandoRef.current]);
    }
  };
  const cambiarBorradorEvaluacion = actualizar => {
    setEvaluacion(actual => actualizar(actual));
    setErrorEvaluacion('');
  };
  const abrirFormularioEvaluacion = (fecha = fechaEvaluacionSeleccionada || hoy) => {
    setIdEvaluacionEditando(null);
    setEvaluacion({ titulo: '', fecha, asignaturaId: materiaPorDefecto, estudiar: '', tipo: 'Parcial' });
    setErrorEvaluacion('');
    setMostrarHistorialEvaluaciones(false);
    setMostrarEvaluacion(true);
    const fechaFormulario = parseFecha(fecha);
    if (fechaFormulario) setMesCalendarioEvaluaciones(new Date(fechaFormulario.getFullYear(), fechaFormulario.getMonth(), 1));
  };
  const editarEvaluacion = item => {
    setIdEvaluacionEditando(item.id);
    setEvaluacion({ titulo: item.titulo || '', fecha: item.fecha || hoy, asignaturaId: item.asignaturaId || '', estudiar: item.estudiar || '', tipo: item.tipo || 'Otro' });
    setErrorEvaluacion('');
    setMostrarEvaluacion(true);
    setFechaEvaluacionSeleccionada(item.fecha || '');
    const fecha = parseFecha(item.fecha);
    if (fecha) setMesCalendarioEvaluaciones(new Date(fecha.getFullYear(), fecha.getMonth(), 1));
  };
  const irAFechaHoyEvaluaciones = () => {
    const fechaHoy = fechaKey(new Date());
    const hoyCalendario = new Date();
    setMesCalendarioEvaluaciones(new Date(hoyCalendario.getFullYear(), hoyCalendario.getMonth(), 1));
    setFechaEvaluacionSeleccionada(fechaHoy);
    if (mostrarEvaluacion && !idEvaluacionEditando) cambiarBorradorEvaluacion(actual => ({ ...actual, fecha: fechaHoy }));
  };
  const guardarEnlace = proyecto => {
    const enlace = nuevoEnlace[proyecto.id] || {};
    const resultado = validarEnlaceProyecto({ enlace, enlaces: proyecto.enlaces || [] });
    if (resultado.error) return setErrorEnlace(actual => ({ ...actual, [proyecto.id]: resultado.error }));
    onAgregarEnlace(proyecto.id, { ...resultado.enlace, id: `link-${Date.now()}` });
    setNuevoEnlace(actual => ({ ...actual, [proyecto.id]: { titulo: '', url: '' } }));
    setErrorEnlace(actual => ({ ...actual, [proyecto.id]: '' }));
  };

  const nombreMateria = idMateria => asignaturas.find(asignatura => asignatura.id === idMateria)?.nombre || tr('Materia');
  const cuandoEs = fecha => {
    const dias = diasHasta(fecha, hoy);
    if (dias === 0) return tr('Hoy');
    if (dias === 1) return tr('Mañana');
    if (dias > 1) return tr('En {0} días', dias);
    return fechaCorta(fecha);
  };
  const tareasVisibles = materia ? tareas.filter(tarea => tarea.asignaturaId === materia.id) : tareas;
  const abiertas = tareasVisibles.filter(tarea => !tarea.hecha);
  const completadas = tareasVisibles.filter(tarea => tarea.hecha);
  const grupos = [
    ['atrasadas', tr('Atrasadas'), abiertas.filter(tarea => tarea.fecha && tarea.fecha < hoy)],
    ['hoy', tr('Hoy'), abiertas.filter(tarea => tarea.fecha === hoy)],
    ['proximas', tr('Próximas'), abiertas.filter(tarea => !tarea.fecha || tarea.fecha > hoy)]
  ].filter(([, , lista]) => lista.length);
  const filaTarea = tarea => <View key={tarea.id} dataSet={{ studyZona: true, studyListRow: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 7, borderRadius: curva(8) }}><Pressable accessibilityRole="checkbox" accessibilityLabel={tarea.texto} aria-checked={Boolean(tarea.hecha)} dataSet={{ studyPlainButton: true }} onPress={() => onAlternarTarea(tarea)} style={{ width: 16, height: 16, borderRadius: curva(5), borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha && <Check size={11} color={T.onAccent} />}</Pressable><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{[materia ? '' : nombreMateria(tarea.asignaturaId), tarea.fecha ? fechaCorta(tarea.fecha) : ''].filter(Boolean).join(' · ')}</Text></View><View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Iniciar temporizador: {0}', tarea.texto)} Icono={Timer} onPress={() => onIniciarTarea(tarea)} /><BotonAccion T={T} etiqueta={tr('Editar tarea {0}', tarea.texto)} Icono={Pencil} onPress={() => onEditarTarea(tarea)} /><BotonAccion T={T} etiqueta={tr('Eliminar tarea {0}', tarea.texto)} Icono={Trash2} onPress={() => onEliminarTarea(tarea)} peligro /></View></View>;
  const listaTareas = (clave, lista) => <>
    {lista.slice(0, gruposAbiertos[clave] || TAREAS_POR_TANDA).map(filaTarea)}
    {lista.length > (gruposAbiertos[clave] || TAREAS_POR_TANDA) && <Pressable onPress={() => setGruposAbiertos(actual => ({ ...actual, [clave]: (actual[clave] || TAREAS_POR_TANDA) + 30 }))} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 5 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Ver más')} ({lista.length - (gruposAbiertos[clave] || TAREAS_POR_TANDA)})</Text></Pressable>}
  </>;
  const guardarNombre = () => {
    const nombre = String(nombreEditado || '').trim();
    if (!nombre || nombre === materia.nombre) { setNombreEditado(null); setErrorNombre(''); return; }
    const clave = nombre.toLocaleLowerCase('es');
    if ((semestreMateria.asignaturas || []).some(item => item.id !== materia.id && String(item.nombre || '').trim().toLocaleLowerCase('es') === clave)) {
      setErrorNombre(tr('Ya hay una materia con ese nombre en este semestre.'));
      setNombreEditado(null);
      return;
    }
    onRenombrarAsignatura(semestreMateria.id, materia.id, nombre);
    setNombreEditado(null);
    setErrorNombre('');
  };
  const titulo = { color: T.text, fontSize: 13, fontWeight: '800' };
  const seccion = [C.panel, fondoPlano, { borderRadius: 0, paddingVertical: 13, paddingHorizontal: 0, borderTopWidth: 1, borderColor: T.line }];
  const accion = (texto, Icono, alPulsar, color, etiqueta) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} dataSet={{ studyPlainButton: true }} onPress={alPulsar} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 8, borderRadius: curva(8), backgroundColor: T.panel2 }}><Icono size={14} color={color || T.accent} />{texto ? <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text> : null}</Pressable>;

  const cabeceraResumen = <View style={{ gap: 4 }}>
    <Text accessibilityRole="header" style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{tr('Universidad')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 4 }}>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Materias completadas')}: <Text style={{ color: T.text, fontWeight: '800' }}>{materiasCompletadas}/{materiasTotal || '—'}</Text></Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Pendientes')}: <Text style={{ color: T.text, fontWeight: '800' }}>{tareas.filter(tarea => !tarea.hecha).length}</Text></Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Evaluaciones próximas')}: <Text style={{ color: T.text, fontWeight: '800' }}>{evaluacionesProximas.length}</Text></Text>
      {editarMeta ? <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><TextInput autoFocus value={borradorMeta} onChangeText={setBorradorMeta} accessibilityLabel={tr('Total de materias')} onSubmitEditing={guardarMeta} keyboardType="number-pad" placeholder={tr('Total de materias')} placeholderTextColor={T.muted} style={{ width: 80, color: T.text, fontSize: 12, borderWidth: 1, borderColor: T.line, borderRadius: curva(6), paddingHorizontal: 6, paddingVertical: 3 }} />{accion('', Check, guardarMeta, T.accent, tr('Guardar total de materias'))}</View>
        : <Pressable accessibilityRole="button" dataSet={{ studyDegreeGoalLink: true }} onPress={() => { setBorradorMeta(String(materiasTotal || '')); setEditarMeta(true); }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Definir total de la carrera')}</Text></Pressable>}
    </View>
  </View>;

  const cabeceraMateria = materia && <View style={{ gap: 9 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 }}>
        {nombreEditado !== null ? <TextInput autoFocus value={nombreEditado} onChangeText={setNombreEditado} onBlur={guardarNombre} onSubmitEditing={guardarNombre} maxLength={120} accessibilityLabel={tr('Editar nombre de {0}', materia.nombre)} style={{ color: T.text, fontSize: 18, fontWeight: '800', padding: 6 }} />
          : <Text accessibilityRole="header" numberOfLines={2} style={{ color: T.text, fontSize: 20, fontWeight: '800', textDecorationLine: materia.completada ? 'line-through' : 'none' }}>{materia.nombre}</Text>}
        <Text style={{ color: T.muted, fontSize: 12 }}>{semestreMateria.nombre}{materia.completada ? ` · ${tr('Completada')}` : ''}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Más acciones')} aria-expanded={menuMateria} dataSet={{ studyPlainButton: true }} onPress={() => setMenuMateria(actual => !actual)} style={{ paddingHorizontal: 9, paddingVertical: 8, borderRadius: curva(8), backgroundColor: menuMateria ? T.accent + '25' : T.panel2 }}><MoreHorizontal size={15} color={T.text} /></Pressable>
    </View>
    {menuMateria && <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
      {accion(tr('Cambiar nombre'), Pencil, () => { setMenuMateria(false); setErrorNombre(''); setNombreEditado(materia.nombre); })}
      {accion(materia.completada ? tr('Marcar pendiente') : tr('Marcar completada'), CheckCircle2, () => { setMenuMateria(false); onAlternarAsignatura(semestreMateria.id, materia.id); }, T.accent2)}
      {accion(tr('Eliminar materia'), Trash2, () => { setMenuMateria(false); onEliminarAsignatura(semestreMateria.id, materia.id); }, T.danger)}
    </View>}
    {(() => {
      const resumen = calcularPromedioMateria(materia.evaluaciones);
      const conNotas = Boolean(materia.evaluaciones?.length);
      const mazos = mazosEstudio.filter(mazo => mazo.id === materia.id || (mazo.vinculoTipo === 'asignatura' && mazo.vinculoId === materia.id));
      const idsMazos = new Set([materia.id, ...mazos.map(mazo => mazo.id)]);
      const tarjetas = preguntas.filter(pregunta => idsMazos.has(idMazoDeTarjeta(pregunta)));
      const porRepasar = obtenerPreguntasVencidas(tarjetas, hoy).length + obtenerPreguntasAprenderDisponibles(tarjetas).length;
      const notas = (materia.notas || []).length;
      const accesos = [
        { nombre: tr('Apuntes'), Icono: BookOpen, valor: notas === 1 ? tr('1 nota') : tr('{0} notas', notas), detalle: tr('Abrir apuntes'), alPulsar: () => onAbrirApuntes(materia.id) },
        { nombre: tr('Mazos'), Icono: Layers3, valor: porRepasar ? tr('{0} por repasar', porRepasar) : mazos.length || tarjetas.length ? tr('Sin repasos pendientes') : tr('Sin mazo'), detalle: mazos.length || tarjetas.length ? tr('Abrir mazo') : tr('Crear mazo'), alPulsar: () => onAbrirMazos(materia.id) },
        { nombre: tr('Calificación'), Icono: GraduationCap, valor: conNotas ? `${resumen.promedio.toFixed(2)}/5` : '—/5', detalle: conNotas ? tr('{0}% evaluado', resumen.porcentajeEvaluado) : tr('Sin calificaciones'), alPulsar: () => setVerNotas(true) }
      ];
      return <View style={{ flexDirection: compacto ? 'column' : 'row', borderTopWidth: 1, borderColor: T.line }}>
        {accesos.map(({ nombre, Icono, valor, detalle, alPulsar }, indice) => <Pressable key={nombre} accessibilityRole="button" accessibilityLabel={`${nombre}: ${valor}. ${detalle}`} dataSet={{ studyPlainButton: true }} onPress={alPulsar} style={{ flex: compacto ? undefined : 1, minWidth: 0, paddingVertical: 11, paddingHorizontal: 13, gap: 3, borderLeftWidth: !compacto && indice ? 1 : 0, borderTopWidth: compacto && indice ? 1 : 0, borderColor: T.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icono size={13} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{nombre}</Text></View>
          <Text numberOfLines={1} style={{ color: T.text, fontSize: 16, fontWeight: '800' }}>{valor}</Text>
          <Text numberOfLines={1} style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{detalle}</Text>
        </Pressable>)}
      </View>;
    })()}
    {errorNombre ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorNombre}</Text> : null}
    {verNotas && <DialogoCalificaciones T={T} C={C} semestre={semestreMateria} asignaturaId={materia.id} onCerrar={() => setVerNotas(false)} onAgregarCalificacion={onAgregarCalificacion} onEditarCalificacion={onEditarCalificacion} onEliminarCalificacion={onEliminarCalificacion} />}
  </View>;

  const panelTareas = <View dataSet={{ studySeccion: true }} style={seccion}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}><Text style={titulo}>{tr('Tareas académicas')}</Text><View dataSet={{ studyMas: true, studyVacio: !grupos.length ? 'true' : undefined }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Crear tarea universitaria')} Icono={Plus} onPress={() => onNuevaTarea(materia?.id)} /></View></View>
    {grupos.map(([clave, nombre, lista]) => <View key={clave} style={{ gap: 3, marginBottom: 6 }}>
      <Text style={{ color: clave === 'atrasadas' ? T.dangerText : T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: 7 }}>{nombre} · {lista.length}</Text>
      {listaTareas(clave, lista)}
    </View>)}
    {!abiertas.length && <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 6 }}>{tr('No hay tareas pendientes.')}</Text>}
    {completadas.length > 0 && <Pressable accessibilityRole="button" aria-expanded={verCompletadas} dataSet={{ studyPlainButton: true }} onPress={() => setVerCompletadas(actual => !actual)} style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 5 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Completadas')} · {completadas.length}</Text></Pressable>}
    {verCompletadas && listaTareas('completadas', completadas)}
  </View>;

  const panelProyectosUniversitarios = (
      <View dataSet={{ studySeccion: true }} style={seccion}>
        <View style={{ flexDirection: compacto ? 'column' : 'row', justifyContent: 'space-between', alignItems: compacto ? 'stretch' : 'center', gap: 7, marginBottom: 7 }}><View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Proyectos universitarios')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{proyectosVisibles.length} · {estadoListaProyectos === 'curso' ? tr('En curso') : estadoListaProyectos === 'completados' ? tr('Completados') : tr('Archivados')}</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>{[['curso', tr('En curso')], ['completados', tr('Completados')], ['archivados', tr('Archivados')]].map(([estado, titulo]) => <Pressable key={estado} onPress={() => setEstadoListaProyectos(estado)} accessibilityRole="tab" accessibilityState={{ selected: estadoListaProyectos === estado }} aria-selected={estadoListaProyectos === estado} style={estiloPestana(T, estadoListaProyectos === estado)}><Text style={{ color: estadoListaProyectos === estado ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}<View dataSet={{ studyMas: true, studyVacio: !proyectosVisibles.length ? 'true' : undefined }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Crear proyecto universitario')} Icono={Plus} onPress={onNuevoProyecto} /></View></View></View>
        <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 6, marginBottom: 7 }}><TextInput dataSet={{ studySearchInput: true }} value={busquedaProyectos} onChangeText={setBusquedaProyectos} accessibilityLabel={tr('Buscar proyecto o asignatura')} placeholder={tr('Buscar proyecto o asignatura')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 100, color: T.text, fontSize: 12, padding: 7, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), backgroundColor: T.input }} /><View style={{ flexDirection: 'row', gap: 4 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setOrdenProyectos('recientes')} style={{ paddingHorizontal: 8, justifyContent: 'center', borderRadius: curva(7), backgroundColor: ordenProyectos === 'recientes' ? T.accent + '25' : T.panel2 }}><Text style={{ color: ordenProyectos === 'recientes' ? T.accentText : T.muted, fontSize: 12 }}>{tr('Recientes')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setOrdenProyectos('nombre')} style={{ paddingHorizontal: 8, justifyContent: 'center', borderRadius: curva(7), backgroundColor: ordenProyectos === 'nombre' ? T.accent + '25' : T.panel2 }}><Text style={{ color: ordenProyectos === 'nombre' ? T.accentText : T.muted, fontSize: 12 }}>A–Z</Text></Pressable></View></View>
        <View style={{ gap: 7 }}>{proyectosVisibles.map(proyecto => <View key={proyecto.id} dataSet={{ studyZona: true, studyProjectCard: true }} style={{ padding: 9, borderRadius: curva(9), backgroundColor: T.panel2 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 5, height: 26, borderRadius: curva(3), backgroundColor: colorProyecto(proyecto.color, T) }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onAbrirProyecto?.(proyecto)} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{asignaturas.find(asignatura => asignatura.id === proyecto.asignaturaId)?.nombre || tr('Sin materia')} · {((proyecto.bloques || []).length) === 1 ? tr('1 bloque') : tr('{0} bloques', (proyecto.bloques || []).length)}{' · '}{((proyecto.notas || []).length) === 1 ? tr('1 nota') : tr('{0} notas', (proyecto.notas || []).length)}{' · '}{((proyecto.enlaces || []).length) === 1 ? tr('1 enlace') : tr('{0} enlaces', (proyecto.enlaces || []).length)}</Text></Pressable><View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Editar {0}', proyecto.nombre)} Icono={Pencil} onPress={() => onEditarProyecto(proyecto)} />{estadoListaProyectos === 'curso' && <BotonAccion T={T} etiqueta={tr('Agregar bloque a {0}', proyecto.nombre)} Icono={Plus} onPress={() => onAgregarBloque(proyecto)} />}<BotonAccion T={T} etiqueta={tr('Mostrar enlaces del proyecto')} Icono={Link2} onPress={() => setEnlacesAbiertos(actual => ({ ...actual, [proyecto.id]: !actual[proyecto.id] }))} /><BotonAccion T={T} etiqueta={proyecto.completado ? tr('Reabrir {0}', proyecto.nombre) : tr('Revisar finalización de {0}', proyecto.nombre)} Icono={proyecto.completado ? CheckCircle2 : Check} onPress={() => proyecto.completado ? onCompletarProyecto?.(proyecto, false, false) : setProyectoRevisar(proyecto)} /><BotonAccion T={T} etiqueta={proyecto.archivado ? tr('Restaurar {0}', proyecto.nombre) : tr('Archivar {0}', proyecto.nombre)} Icono={proyecto.archivado ? ArchiveRestore : Archive} onPress={() => onArchivarProyecto(proyecto, !proyecto.archivado)} /><BotonAccion T={T} etiqueta={tr('Eliminar {0}', proyecto.nombre)} Icono={Trash2} onPress={() => onEliminarProyecto?.(proyecto)} peligro /></View></View>
          {enlacesAbiertos[proyecto.id] && <View style={{ marginTop: 8, gap: 6 }}>{(proyecto.enlaces || []).map(enlace => <View dataSet={{ studyZona: true }} key={enlace.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => /^https?:\/\//i.test(enlace.url || '') && abrirEnlace(enlace.url, () => setErrorEnlace(actual => ({ ...actual, [proyecto.id]: tr('No se pudo abrir el enlace.') })))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}><ExternalLink size={11} color={T.accent} /><Text numberOfLines={1} style={{ color: T.accentText, fontSize: 12, textDecorationLine: 'underline' }}>{enlace.titulo}: {enlace.url}</Text></Pressable><View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Eliminar {0}', enlace.titulo)} Icono={X} onPress={() => onEliminarEnlace(proyecto, enlace)} peligro /></View></View>)}<View style={{ flexDirection: 'row', gap: 5 }}><TextInput accessibilityLabel={tr('Título')} value={nuevoEnlace[proyecto.id]?.titulo || ''} onChangeText={titulo => { setNuevoEnlace(actual => ({ ...actual, [proyecto.id]: { ...actual[proyecto.id], titulo } })); setErrorEnlace(actual => ({ ...actual, [proyecto.id]: '' })); }} placeholder={tr('GitHub, Wokwi…')} placeholderTextColor={T.muted} style={{ width: 95, color: T.text, fontSize: 12, padding: 6, borderWidth: 1, borderColor: T.line, borderRadius: curva(6) }} /><TextInput accessibilityLabel={tr('Dirección del enlace')} value={nuevoEnlace[proyecto.id]?.url || ''} onChangeText={url => { setNuevoEnlace(actual => ({ ...actual, [proyecto.id]: { ...actual[proyecto.id], url } })); setErrorEnlace(actual => ({ ...actual, [proyecto.id]: '' })); }} placeholder="https://…" placeholderTextColor={T.muted} autoCapitalize="none" keyboardType="url" style={{ flex: 1, minWidth: 80, color: T.text, fontSize: 12, padding: 6, borderWidth: 1, borderColor: T.line, borderRadius: curva(6) }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => guardarEnlace(proyecto)} accessibilityLabel={tr('Guardar enlace del proyecto')}><Plus size={15} color={T.accent} /></Pressable></View>{errorEnlace[proyecto.id] ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorEnlace[proyecto.id]}</Text> : null}</View>}
        </View>)}{!proyectosVisibles.length && <Text style={{ color: T.muted, fontSize: 12 }}>{busquedaProyectos ? tr('No hay proyectos que coincidan con la búsqueda.') : estadoListaProyectos === 'archivados' ? tr('No hay proyectos archivados.') : estadoListaProyectos === 'completados' ? tr('Aún no hay proyectos completados.') : tr('Vincula un proyecto a una materia para verlo aquí.')}</Text>}</View>
      </View>
  );

  const panelEvaluaciones = (
        <View dataSet={{ studySeccion: true }} style={seccion}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
            <View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Evaluaciones')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{evaluacionesProximas.length === 1 ? tr('1 pendiente') : tr('{0} pendientes', evaluacionesProximas.length)}{materia ? '' : ' · ' + tr('próximas en todos los semestres')}</Text></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={() => { setMostrarHistorialEvaluaciones(actual => !actual); setFechaEvaluacionSeleccionada(''); }} accessibilityRole="button" accessibilityLabel={mostrarHistorialEvaluaciones ? tr('Ver evaluaciones próximas') : tr('Ver historial de evaluaciones')} style={{ paddingHorizontal: 4, paddingVertical: 5 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{mostrarHistorialEvaluaciones ? tr('Próximas') : tr('Historial')}</Text></Pressable>
              <View dataSet={{ studyMas: true, studyVacio: !evaluacionesProximas.length ? 'true' : undefined }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={mostrarEvaluacion ? tr('Cerrar formulario de evaluación') : tr('Agregar evaluación')} Icono={Plus} onPress={() => mostrarEvaluacion ? setMostrarEvaluacion(false) : abrirFormularioEvaluacion()} /></View>
            </View>
          </View>
          {avisoEstadoEvaluacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginBottom: 6 }}>{avisoEstadoEvaluacion}</Text> : null}
          <View style={{ flexDirection: compacto ? 'column' : 'row', flexWrap: compacto ? 'nowrap' : 'wrap', gap: 12, alignItems: 'stretch' }}>
            <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: compacto ? 'auto' : 280, minWidth: 0, gap: 5 }}>
              {mostrarEvaluacion && <View style={{ gap: 7, padding: 9, marginBottom: 6, borderRadius: curva(9), backgroundColor: T.panel2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{idEvaluacionEditando ? tr('Editar evaluación') : tr('Nueva evaluación')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setMostrarEvaluacion(false); setIdEvaluacionEditando(null); setErrorEvaluacion(''); }} accessibilityLabel={tr('Cancelar edición de evaluación')}><X size={13} color={T.muted} /></Pressable></View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                  {TIPOS_EVALUACION.map(tipo => <Pressable key={tipo} onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, tipo }))} accessibilityRole="button" accessibilityState={{ selected: evaluacion.tipo === tipo }} aria-pressed={evaluacion.tipo === tipo} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: curva(6), backgroundColor: evaluacion.tipo === tipo ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: evaluacion.tipo === tipo ? T.accent : T.line }}><Text style={{ color: evaluacion.tipo === tipo ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{tr(tipo)}</Text></Pressable>)}
                </View>
                <TextInput value={evaluacion.titulo} onChangeText={titulo => cambiarBorradorEvaluacion(actual => ({ ...actual, titulo }))} maxLength={120} accessibilityLabel={tr('Qué se evaluará')} placeholder={tr('Qué se evaluará (ej. Parcial 2)')} placeholderTextColor={T.muted} style={{ color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), padding: 8, fontSize: 12 }} />
                <CampoFecha value={evaluacion.fecha} onChange={fecha => cambiarBorradorEvaluacion(actual => ({ ...actual, fecha }))} T={T} compact style={{ color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), padding: 8, fontSize: 12 }} />
                <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Asignatura opcional ·') + ' '}{semestreActual?.nombre || tr('semestre activo')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                  <Pressable onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, asignaturaId: null }))} accessibilityRole="button" accessibilityState={{ selected: !evaluacion.asignaturaId }} aria-pressed={!evaluacion.asignaturaId} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: curva(6), backgroundColor: !evaluacion.asignaturaId ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: !evaluacion.asignaturaId ? T.accent : T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('General')}</Text></Pressable>
                  {asignaturasDisponiblesFormulario.map(asignatura => <Pressable key={asignatura.id} onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, asignaturaId: asignatura.id }))} accessibilityRole="button" accessibilityState={{ selected: evaluacion.asignaturaId === asignatura.id }} aria-pressed={evaluacion.asignaturaId === asignatura.id} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: curva(6), backgroundColor: evaluacion.asignaturaId === asignatura.id ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: evaluacion.asignaturaId === asignatura.id ? T.accent : T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{asignatura.nombre}{asignatura.archivada ? tr(' · anterior') : ''}</Text></Pressable>)}
                </View>
                <TextInput value={evaluacion.estudiar} onChangeText={estudiar => cambiarBorradorEvaluacion(actual => ({ ...actual, estudiar }))} maxLength={2000} accessibilityLabel={tr('Qué debes estudiar o preparar')} placeholder={tr('Qué debes estudiar o preparar')} placeholderTextColor={T.muted} multiline style={{ minHeight: 55, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), padding: 8, fontSize: 12, textAlignVertical: 'top' }} />
                <Text style={{ color: T.muted, fontSize: 12, textAlign: 'right' }}>{evaluacion.estudiar.length}/2000</Text>
                {!asignaturasActivas.length && !asignaturaAnterior && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Puedes guardar esta evaluación como general o crear una asignatura para vincularla.')}</Text>}
                {errorEvaluacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorEvaluacion}</Text> : null}
                <PieDialogo><BotonDialogo T={T} texto={tr('Cancelar')} onPress={() => setMostrarEvaluacion(false)} /><BotonDialogo T={T} principal desactivado={guardandoEvaluacion} texto={guardandoEvaluacion ? tr('Guardando…') : idEvaluacionEditando ? tr('Guardar cambios') : tr('Guardar evaluación')} onPress={guardarEvaluacion} /></PieDialogo>
              </View>}
              {fechaEvaluacionSeleccionada && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 7, paddingVertical: 5, borderRadius: curva(6), backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Día:') + ' '}{parseFecha(fechaEvaluacionSeleccionada)?.toLocaleDateString(locale)}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setFechaEvaluacionSeleccionada('')} accessibilityLabel={tr('Quitar filtro de fecha')}><Text style={{ color: T.accentText, fontSize: 12 }}>{tr('Limpiar')}</Text></Pressable></View>}
              {evaluacionesDelDia.slice(0, gruposAbiertos.evaluaciones || TAREAS_POR_TANDA).map(item => {
                const asignatura = asignaturasEnTodosLosSemestres.find(actual => actual.id === item.asignaturaId);
                const fechaBonita = parseFecha(item.fecha)?.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) || item.fecha;
                return <View key={item.id} dataSet={{ studyZona: true, studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 7, padding: 8, borderRadius: curva(8), backgroundColor: T.panel2, opacity: item.hecha ? 0.72 : 1 }}>
                  <Text style={{ width: 82, color: item.hecha ? T.muted : diasHasta(item.fecha, hoy) <= 3 ? T.orangeText : T.text, fontSize: 12, fontWeight: '800' }}>{item.hecha ? tr('Completada') : cuandoEs(item.fecha)}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{item.titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{[item.tipo && item.tipo !== 'Otro' ? tr(item.tipo) : '', materia ? '' : asignatura?.nombre || (item.asignaturaId ? tr('Asignatura anterior') : tr('General')), fechaBonita].filter(Boolean).join(' · ')}</Text><Text numberOfLines={2} style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{item.estudiar || tr('Sin temas de estudio definidos')}</Text></View>
                  <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => cambiarEstadoEvaluacion(item)} disabled={idsEvaluacionActualizando.includes(item.id)} accessibilityState={{ disabled: idsEvaluacionActualizando.includes(item.id) }} aria-disabled={idsEvaluacionActualizando.includes(item.id)} accessibilityLabel={item.hecha ? tr('Marcar evaluación pendiente') : tr('Marcar evaluación completada')}>{item.hecha ? <CheckCircle2 size={13} color={T.accent2} /> : <Circle size={13} color={T.muted} />}</Pressable>
                  <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Editar {0}', item.titulo)} Icono={Pencil} onPress={() => editarEvaluacion(item)} />
                  <BotonAccion T={T} etiqueta={tr('Eliminar {0}', item.titulo)} Icono={X} onPress={() => onEliminarEvaluacion(item)} peligro /></View>
                </View>;
              })}
              {evaluacionesDelDia.length > (gruposAbiertos.evaluaciones || TAREAS_POR_TANDA) && <Pressable onPress={() => setGruposAbiertos(actual => ({ ...actual, evaluaciones: (actual.evaluaciones || TAREAS_POR_TANDA) + 30 }))} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 5 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Ver más')} ({evaluacionesDelDia.length - (gruposAbiertos.evaluaciones || TAREAS_POR_TANDA)})</Text></Pressable>}
              {!evaluacionesDelDia.length && <View style={{ alignItems: 'flex-start', gap: 6, paddingVertical: 7 }}><Text style={{ color: T.muted, fontSize: 12 }}>{fechaEvaluacionSeleccionada ? tr('No hay evaluación este día.') : mostrarHistorialEvaluaciones ? tr('Todavía no hay evaluaciones en el historial.') : tr('No hay evaluaciones próximas.')}</Text>{fechaEvaluacionSeleccionada && fechaEvaluacionSeleccionada >= hoy && !mostrarHistorialEvaluaciones && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => abrirFormularioEvaluacion(fechaEvaluacionSeleccionada)} style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: curva(6), backgroundColor: T.accent + '20' }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Programar para este día')}</Text></Pressable>}</View>}
            </View>
            <View style={{ width: compacto ? '100%' : 232, paddingLeft: compacto ? 0 : 12, borderLeftWidth: compacto ? 0 : 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => desplazarMesEvaluaciones(-1)} accessibilityLabel={tr('Mes anterior')}><ChevronLeft size={15} color={T.muted} /></Pressable><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tituloMes(mesCalendarioEvaluaciones)}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => desplazarMesEvaluaciones(1)} accessibilityLabel={tr('Mes siguiente')}><ChevronRight size={15} color={T.muted} /></Pressable></View>
              <View style={{ flexDirection: 'row', marginBottom: 2 }}>{INICIALES_DIAS.map((dia, indice) => <Text key={`${dia}-${indice}`} style={{ width: '14.285%', textAlign: 'center', color: T.muted, fontSize: 12 }}>{dia}</Text>)}</View>
              <CuadriculaCalendario dia={mesCalendarioEvaluaciones} selectedDate={fechaEvaluacionSeleccionada ? parseFecha(fechaEvaluacionSeleccionada) : null} T={T} datos={{ proyectos: [] }} festivos={festivos} evaluaciones={evaluacionesOrdenadas} compacto onSelect={dia => { if (!dia) return; const seleccion = fechaKey(dia); setFechaEvaluacionSeleccionada(seleccion); if (mostrarEvaluacion && !idEvaluacionEditando) cambiarBorradorEvaluacion(actual => ({ ...actual, fecha: seleccion })); }} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 5, marginTop: 4 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Text accessibilityLabel={tr('Indicador de fechas con evaluaciones')} style={{ color: T.orangeText, fontSize: 12 }}>{tr('● Evaluación')}</Text>{paisFestivos ? <Text style={{ color: T.dangerText, fontSize: 12 }}>● {tr('Festivos: {0}', nombreDePais(paisFestivos))}</Text> : null}</View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={irAFechaHoyEvaluaciones} accessibilityLabel={tr('Ir al día de hoy')}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Hoy')}</Text></Pressable></View>
            </View>
          </View>
        </View>
  );

  return <View style={{ gap: 12 }}>
    {selectorMaterias}
    {materia ? cabeceraMateria : cabeceraResumen}
    {panelEvaluaciones}
    {panelTareas}
    {panelProyectosUniversitarios}
    <Modal transparent animationType="fade" visible={Boolean(proyectoRevisar)} onRequestClose={() => setProyectoRevisar(null)}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}><View dataSet={{ studyDialog: true }} style={{ width: '100%', maxWidth: 440, padding: 18, borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, gap: 10 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>{tr('Revisar finalización')}</Text><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{proyectoRevisar?.nombre}</Text>{(() => { const subtareas = (proyectoRevisar?.bloques || []).flatMap(bloque => bloque.subtareas || []); const pendientes = subtareas.filter(item => !item.hecha).length; return <Text style={{ color: pendientes ? T.orangeText : T.muted, fontSize: 12, lineHeight: 16 }}>{subtareas.length ? tr('{0} de {1} subtareas completas; {2} pendientes.', subtareas.length - pendientes, subtareas.length, pendientes) : tr('Este proyecto no tiene subtareas para comprobar.')}{pendientes ? tr(' Puedes completarlo de todos modos si el trabajo está terminado.') : ''}</Text>; })()}<View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 7 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setProyectoRevisar(null)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Seguir en curso')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { onCompletarProyecto?.(proyectoRevisar, true, false); setProyectoRevisar(null); }} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: curva(8), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Completar, mantener visible')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { onCompletarProyecto?.(proyectoRevisar, true, true); setProyectoRevisar(null); }} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: curva(8), backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Completar y archivar')}</Text></Pressable></View></View></View></Modal>
  </View>;
}
