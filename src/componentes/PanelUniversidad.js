import { tr, INICIALES_DIAS, locale } from '../i18n';
// Panel académico: semestres, avance, apuntes, evaluaciones y proyectos.
import React, { useMemo, useRef, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Archive, ArchiveRestore, BookOpen, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle, ExternalLink, Link2, ListTodo, Pencil, Plus, Timer, Trash2, X, Activity } from 'lucide-react-native';
import { fechaCorta, fechaKey, parseFecha, tituloMes } from '../datos/constantes';
import { calcularAnchoTarjetaUniversidad } from '../datos/presentacion';
import { CuadriculaCalendario } from './Calendario';
import { estiloPestana } from './ElementosBase';
import { CampoFecha } from './CampoFecha';
import { TIPOS_EVALUACION, validarEvaluacion } from '../datos/validacionesUniversidad';
import { validarEnlaceProyecto } from '../datos/validacionesProyectos';
import { obtenerFestivosColombia } from '../datos/festivosColombia';

const TAREAS_POR_TANDA = 30;
const actividadProyecto = proyecto => (proyecto.bloques || []).reduce((maximo, bloque) => Math.max(maximo, Date.parse(`${bloque.fecha}T00:00:00`) || 0), Math.max(Number(proyecto.actualizadoEn) || 0, Number(proyecto.creadoEn) || 0));
const fondoPlano = { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, boxShadow: 'none', elevation: 0 };

function TarjetaResumen({ titulo, valor, detalle, Icono, color, C, T, compacto, anchoTarjeta, children }) {
  return <View style={[C.panel, fondoPlano, { width: anchoTarjeta, minWidth: anchoTarjeta, maxWidth: anchoTarjeta, flexGrow: 0, flexShrink: 0, minHeight: 60, padding: 5, gap: 2 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icono size={13} color={color} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></View>
    <Text style={{ color: T.text, fontSize: 16, fontWeight: '800' }}>{valor}</Text>
    <Text style={{ color: T.muted, fontSize: 12 }}>{detalle}</Text>{children}
  </View>;
}

export function PanelUniversidad({
  T, C, compacto, semestres, materiasTotal, materiasCompletadas, cantidadNotas,
  tareas, eventos, evaluaciones, proyectos, asignaturas, panelSemestres,
  colorProyecto, onCambiarMetaMaterias,
  onNuevaTarea, onNuevoProyecto, onAlternarTarea, onIniciarTarea,
  onEditarTarea, onEliminarTarea, onEditarEvento, onGuardarEvaluacion,
  onCambiarEstadoEvaluacion, onEliminarEvaluacion, onEditarProyecto, onAbrirProyecto, onAgregarBloque, onArchivarProyecto, onCompletarProyecto,
  onEliminarProyecto, onAgregarEnlace, onEliminarEnlace, ancho,
  asignaturaMasAtencion, asignaturaMenosAtencion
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
  const [anchoMetricas, setAnchoMetricas] = useState(ancho || 0);
  const [mesCalendarioEvaluaciones, setMesCalendarioEvaluaciones] = useState(() => new Date());
  const [fechaEvaluacionSeleccionada, setFechaEvaluacionSeleccionada] = useState('');
  const semestreActual = semestres[semestres.length - 1] || null;
  const asignaturasActivas = semestreActual?.asignaturas || [];
  const asignaturasEnTodosLosSemestres = semestres.flatMap(semestre => semestre.asignaturas || []);
  const evaluacionEnEdicion = evaluaciones.find(item => item.id === idEvaluacionEditando) || null;
  const asignaturaAnterior = evaluacionEnEdicion?.asignaturaId && !asignaturasActivas.some(item => item.id === evaluacionEnEdicion.asignaturaId)
    ? { ...(asignaturasEnTodosLosSemestres.find(item => item.id === evaluacionEnEdicion.asignaturaId) || { id: evaluacionEnEdicion.asignaturaId, nombre: tr('Asignatura anterior') }), archivada: true }
    : null;
  const asignaturasDisponiblesFormulario = asignaturaAnterior ? [...asignaturasActivas, asignaturaAnterior] : asignaturasActivas;
  const columnasMetricas = compacto ? ((anchoMetricas || ancho || 1120) >= 520 ? 3 : 2) : (anchoMetricas || ancho || 1120) >= 1150 ? 6 : 3;
  const anchoTarjeta = columnasMetricas === 3
    ? Math.max(130, Math.floor(((anchoMetricas || ancho || 1120) - 14) / 3))
    : calcularAnchoTarjetaUniversidad(anchoMetricas || ancho || 1120, columnasMetricas);
  const materiasPendientes = materiasTotal ? Math.max(0, materiasTotal - materiasCompletadas) : null;
  const proyectosVisibles = useMemo(() => proyectos
    .filter(proyecto => estadoListaProyectos === 'archivados' ? Boolean(proyecto.archivado) : estadoListaProyectos === 'completados' ? proyecto.completado === true && !proyecto.archivado : !proyecto.completado && !proyecto.archivado)
    .filter(proyecto => `${proyecto.nombre || ''} ${asignaturas.find(asignatura => asignatura.id === proyecto.asignaturaId)?.nombre || ''}`.toLocaleLowerCase('es').includes(busquedaProyectos.trim().toLocaleLowerCase('es')))
    .sort((a, b) => ordenProyectos === 'nombre'
      ? String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es')
      : actividadProyecto(b) - actividadProyecto(a)),
  [proyectos, estadoListaProyectos, busquedaProyectos, ordenProyectos, asignaturas]);
  const hoy = fechaKey(new Date());
  const evaluacionesOrdenadas = useMemo(() => [...evaluaciones].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.titulo).localeCompare(String(b.titulo))), [evaluaciones]);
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
      setEvaluacion({ titulo: '', fecha: fechaEvaluacionSeleccionada || hoy, asignaturaId: asignaturasActivas[0]?.id || '', estudiar: '', tipo: 'Parcial' });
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
    setEvaluacion({ titulo: '', fecha, asignaturaId: asignaturasActivas[0]?.id || '', estudiar: '', tipo: 'Parcial' });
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

  const panelProyectosUniversitarios = (
      <View style={[C.panel, fondoPlano, { padding: 13 }]}>
        <View style={{ flexDirection: compacto ? 'column' : 'row', justifyContent: 'space-between', alignItems: compacto ? 'stretch' : 'center', gap: 7, marginBottom: 7 }}><View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Proyectos universitarios')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{proyectosVisibles.length} · {estadoListaProyectos === 'curso' ? tr('En curso') : estadoListaProyectos === 'completados' ? tr('Completados') : tr('Archivados')}</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>{[['curso', tr('En curso')], ['completados', tr('Completados')], ['archivados', tr('Archivados')]].map(([estado, titulo]) => <Pressable key={estado} onPress={() => setEstadoListaProyectos(estado)} accessibilityRole="tab" accessibilityState={{ selected: estadoListaProyectos === estado }} aria-selected={estadoListaProyectos === estado} style={estiloPestana(T, estadoListaProyectos === estado)}><Text style={{ color: estadoListaProyectos === estado ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onNuevoProyecto} accessibilityLabel={tr('Crear proyecto universitario')}><Plus size={16} color={T.accent} /></Pressable></View></View>
        <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 6, marginBottom: 7 }}><TextInput dataSet={{ studySearchInput: true }} value={busquedaProyectos} onChangeText={setBusquedaProyectos} placeholder={tr('Buscar proyecto o asignatura')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 100, color: T.text, fontSize: 12, padding: 7, borderWidth: 1, borderColor: T.line, borderRadius: 7, backgroundColor: T.input }} /><View style={{ flexDirection: 'row', gap: 4 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setOrdenProyectos('recientes')} style={{ paddingHorizontal: 8, justifyContent: 'center', borderRadius: 7, backgroundColor: ordenProyectos === 'recientes' ? T.accent + '25' : T.panel2 }}><Text style={{ color: ordenProyectos === 'recientes' ? T.accentText : T.muted, fontSize: 12 }}>{tr('Recientes')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setOrdenProyectos('nombre')} style={{ paddingHorizontal: 8, justifyContent: 'center', borderRadius: 7, backgroundColor: ordenProyectos === 'nombre' ? T.accent + '25' : T.panel2 }}><Text style={{ color: ordenProyectos === 'nombre' ? T.accentText : T.muted, fontSize: 12 }}>A–Z</Text></Pressable></View></View>
        <View style={{ gap: 7 }}>{proyectosVisibles.map(proyecto => <View key={proyecto.id} dataSet={{ studyProjectCard: true }} style={{ padding: 9, borderRadius: 9, backgroundColor: T.panel2 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 5, height: 26, borderRadius: 3, backgroundColor: colorProyecto(proyecto.color, T) }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onAbrirProyecto?.(proyecto)} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{asignaturas.find(asignatura => asignatura.id === proyecto.asignaturaId)?.nombre || tr('Sin materia')} · {((proyecto.bloques || []).length) === 1 ? tr('1 bloque') : tr('{0} bloques', (proyecto.bloques || []).length)}{' · '}{((proyecto.notas || []).length) === 1 ? tr('1 nota') : tr('{0} notas', (proyecto.notas || []).length)}{' · '}{((proyecto.enlaces || []).length) === 1 ? tr('1 enlace') : tr('{0} enlaces', (proyecto.enlaces || []).length)}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEditarProyecto(proyecto)} accessibilityLabel={tr('Editar {0}', proyecto.nombre)}><Pencil size={13} color={T.muted} /></Pressable>{estadoListaProyectos === 'curso' && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onAgregarBloque(proyecto)} accessibilityLabel={tr('Agregar bloque a {0}', proyecto.nombre)}><Plus size={13} color={T.accent} /></Pressable>}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setEnlacesAbiertos(actual => ({ ...actual, [proyecto.id]: !actual[proyecto.id] }))} accessibilityLabel={tr('Mostrar enlaces del proyecto')}><Link2 size={14} color={T.accent} /></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => proyecto.completado ? onCompletarProyecto?.(proyecto, false, false) : setProyectoRevisar(proyecto)} accessibilityLabel={proyecto.completado ? tr('Reabrir {0}', proyecto.nombre) : tr('Revisar finalización de {0}', proyecto.nombre)}>{proyecto.completado ? <CheckCircle2 size={14} color={T.accent2} /> : <Check size={14} color={T.muted} />}</Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onArchivarProyecto(proyecto, !proyecto.archivado)} accessibilityLabel={proyecto.archivado ? tr('Restaurar {0}', proyecto.nombre) : tr('Archivar {0}', proyecto.nombre)}>{proyecto.archivado ? <ArchiveRestore size={14} color={T.accent2} /> : <Archive size={14} color={T.muted} />}</Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarProyecto?.(proyecto)} accessibilityLabel={tr('Eliminar {0}', proyecto.nombre)}><Trash2 size={13} color={T.danger} /></Pressable></View>
          {enlacesAbiertos[proyecto.id] && <View style={{ marginTop: 8, gap: 6 }}>{(proyecto.enlaces || []).map(enlace => <View key={enlace.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => /^https?:\/\//i.test(enlace.url || '') && Linking.openURL(enlace.url).catch(() => setErrorEnlace(actual => ({ ...actual, [proyecto.id]: tr('No se pudo abrir el enlace.') })))} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 }}><ExternalLink size={11} color={T.accent} /><Text numberOfLines={1} style={{ color: T.accentText, fontSize: 12, textDecorationLine: 'underline' }}>{enlace.titulo}: {enlace.url}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarEnlace(proyecto, enlace)}><X size={11} color={T.danger} /></Pressable></View>)}<View style={{ flexDirection: 'row', gap: 5 }}><TextInput value={nuevoEnlace[proyecto.id]?.titulo || ''} onChangeText={titulo => { setNuevoEnlace(actual => ({ ...actual, [proyecto.id]: { ...actual[proyecto.id], titulo } })); setErrorEnlace(actual => ({ ...actual, [proyecto.id]: '' })); }} placeholder={tr('GitHub, Wokwi…')} placeholderTextColor={T.muted} style={{ width: 95, color: T.text, fontSize: 12, padding: 6, borderWidth: 1, borderColor: T.line, borderRadius: 6 }} /><TextInput value={nuevoEnlace[proyecto.id]?.url || ''} onChangeText={url => { setNuevoEnlace(actual => ({ ...actual, [proyecto.id]: { ...actual[proyecto.id], url } })); setErrorEnlace(actual => ({ ...actual, [proyecto.id]: '' })); }} placeholder="https://…" placeholderTextColor={T.muted} autoCapitalize="none" keyboardType="url" style={{ flex: 1, minWidth: 80, color: T.text, fontSize: 12, padding: 6, borderWidth: 1, borderColor: T.line, borderRadius: 6 }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => guardarEnlace(proyecto)} accessibilityLabel={tr('Guardar enlace del proyecto')}><Plus size={15} color={T.accent} /></Pressable></View>{errorEnlace[proyecto.id] ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorEnlace[proyecto.id]}</Text> : null}</View>}
        </View>)}{!proyectosVisibles.length && <Text style={{ color: T.muted, fontSize: 12 }}>{busquedaProyectos ? tr('No hay proyectos que coincidan con la búsqueda.') : estadoListaProyectos === 'archivados' ? tr('No hay proyectos archivados.') : estadoListaProyectos === 'completados' ? tr('Aún no hay proyectos completados.') : tr('Vincula un proyecto a una materia para verlo aquí.')}</Text>}</View>
      </View>
  );

  return <View style={{ gap: 12 }}>
    <Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{tr('Universidad')}</Text>

    <View onLayout={evento => setAnchoMetricas(actual => Math.abs(actual - evento.nativeEvent.layout.width) > 1 ? evento.nativeEvent.layout.width : actual)} style={{ flexDirection: 'row', flexWrap: columnasMetricas < 6 ? 'wrap' : 'nowrap', gap: 7, borderBottomWidth: 1, borderColor: T.line, paddingBottom: 8 }}>
      <TarjetaResumen titulo={tr('Materias completadas')} valor={`${materiasCompletadas}/${materiasTotal || '—'}`} detalle={materiasPendientes === null ? tr('Define el total de tu carrera') : tr('{0} pendientes para completar el plan', materiasPendientes)} Icono={BookOpen} color={T.accent2} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta}>
        {editarMeta ? <View style={{ flexDirection: 'row', gap: 4 }}><TextInput value={borradorMeta} onChangeText={setBorradorMeta} keyboardType="number-pad" placeholder={tr('Total de materias')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 50, color: T.text, fontSize: 12, borderWidth: 1, borderColor: T.line, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 4 }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardarMeta} accessibilityLabel={tr('Guardar total de materias')}><Check size={15} color={T.accent2} /></Pressable></View> : <Pressable dataSet={{ studyDegreeGoalLink: true }} onPress={() => { setBorradorMeta(String(materiasTotal || '')); setEditarMeta(true); }} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Definir total de la carrera')}</Text></Pressable>}
      </TarjetaResumen>
      <TarjetaResumen titulo={tr('Apuntes · último semestre')} valor={cantidadNotas} detalle={semestreActual?.nombre || tr('Sin semestre registrado')} Icono={Pencil} color={T.pink} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta} />
      <TarjetaResumen titulo={tr('Pendientes')} valor={tareas.filter(tarea => !tarea.hecha).length} detalle={tr('Tareas académicas')} Icono={ListTodo} color={T.orange} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta} />
      <TarjetaResumen titulo={tr('Evaluaciones próximas')} valor={evaluacionesProximas.length} detalle={tr('Pendientes de hoy en adelante')} Icono={CalendarDays} color={T.accent} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta} />
      <TarjetaResumen titulo={tr('Más tiempo registrado')} valor={asignaturaMasAtencion?.nombre || tr('Sin datos')} detalle={asignaturaMasAtencion?.segundos ? tr('{0}h {1}m estudiados', Math.floor(asignaturaMasAtencion.segundos / 3600), Math.floor(asignaturaMasAtencion.segundos % 3600 / 60)) : tr('Sin tiempo registrado')} Icono={Activity} color={T.accent} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta} />
      <TarjetaResumen titulo={tr('Menos tiempo registrado')} valor={asignaturaMenosAtencion?.nombre || tr('Sin asignaturas')} detalle={asignaturaMenosAtencion?.segundos ? tr('{0}h {1}m estudiados', Math.floor(asignaturaMenosAtencion.segundos / 3600), Math.floor(asignaturaMenosAtencion.segundos % 3600 / 60)) : tr('Sin sesiones aún')} Icono={Activity} color={T.pink} C={C} T={T} compacto={compacto} anchoTarjeta={anchoTarjeta} />
    </View>

    <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: compacto ? 'stretch' : 'flex-start', gap: 10 }}>
      <View style={{ flex: 1, minWidth: 0, gap: 10 }}>
        {panelSemestres}
        {compacto && panelProyectosUniversitarios}
      </View>
      <View style={{ flex: 1.25, minWidth: 0, gap: 10 }}>
        <View style={[C.panel, fondoPlano, { borderRadius: 0, padding: 13, borderBottomWidth: 1, borderColor: T.line }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}><View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Tareas académicas')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Vinculadas a una materia')}</Text></View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onNuevaTarea} accessibilityLabel={tr('Crear tarea universitaria')}><Plus size={16} color={T.accent} /></Pressable></View>
          <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: 4 }} nestedScrollEnabled>{tareas.slice(0, limiteTareas).map(tarea => <View key={tarea.id} dataSet={{ studyListRow: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Pressable accessibilityRole="checkbox" accessibilityLabel={tarea.texto} aria-checked={Boolean(tarea.hecha)} dataSet={{ studyPlainButton: true }} onPress={() => onAlternarTarea(tarea)} style={{ width: 16, height: 16, borderRadius: 5, borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha && <Check size={11} color="white" />}</Pressable><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{asignaturas.find(asignatura => asignatura.id === tarea.asignaturaId)?.nombre || tr('Materia')}{tarea.fecha ? ` · ${fechaCorta(tarea.fecha)}` : ''}</Text></View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onIniciarTarea(tarea)} accessibilityLabel={tr('Iniciar temporizador: {0}', tarea.texto)}><Timer size={13} color={T.accent} /></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEditarTarea(tarea)}><Pencil size={12} color={T.muted} /></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarTarea(tarea)}><Trash2 size={12} color={T.danger} /></Pressable></View>)}{tareas.length > limiteTareas && <Pressable onPress={() => setLimiteTareas(valor => valor + TAREAS_POR_TANDA)} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Ver más')}</Text></Pressable>}{!tareas.length && <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 8 }}>{tr('No hay tareas vinculadas a materias.')}</Text>}</ScrollView>
        </View>

        <View style={[C.panel, fondoPlano, { borderRadius: 0, padding: 13, borderBottomWidth: 1, borderColor: T.line }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
            <View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Evaluaciones')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{evaluacionesProximas.length === 1 ? tr('1 pendiente') : tr('{0} pendientes', evaluacionesProximas.length)}{' · ' + tr('próximas en todos los semestres')}</Text></View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable onPress={() => { setMostrarHistorialEvaluaciones(actual => !actual); setFechaEvaluacionSeleccionada(''); }} accessibilityRole="button" accessibilityLabel={mostrarHistorialEvaluaciones ? tr('Ver evaluaciones próximas') : tr('Ver historial de evaluaciones')} style={{ paddingHorizontal: 4, paddingVertical: 5 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{mostrarHistorialEvaluaciones ? tr('Próximas') : tr('Historial')}</Text></Pressable>
              <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => mostrarEvaluacion ? setMostrarEvaluacion(false) : abrirFormularioEvaluacion()} accessibilityLabel={mostrarEvaluacion ? tr('Cerrar formulario de evaluación') : tr('Agregar evaluación')} style={{ padding: 3 }}><Plus size={16} color={T.accent} /></Pressable>
            </View>
          </View>
          {avisoEstadoEvaluacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginBottom: 6 }}>{avisoEstadoEvaluacion}</Text> : null}
          <View style={{ flexDirection: compacto ? 'column-reverse' : 'row', flexWrap: compacto ? 'nowrap' : 'wrap', gap: 12, alignItems: 'stretch' }}>
            <ScrollView style={{ flexGrow: 1, flexShrink: 1, flexBasis: compacto ? 'auto' : 220, minWidth: 0, maxHeight: 260 }} contentContainerStyle={{ gap: 5 }} nestedScrollEnabled>
              {mostrarEvaluacion && <View style={{ gap: 7, padding: 9, marginBottom: 6, borderRadius: 9, backgroundColor: T.panel2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{idEvaluacionEditando ? tr('Editar evaluación') : tr('Nueva evaluación')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setMostrarEvaluacion(false); setIdEvaluacionEditando(null); setErrorEvaluacion(''); }} accessibilityLabel={tr('Cancelar edición de evaluación')}><X size={13} color={T.muted} /></Pressable></View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
                  {TIPOS_EVALUACION.map(tipo => <Pressable key={tipo} onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, tipo }))} accessibilityRole="button" accessibilityState={{ selected: evaluacion.tipo === tipo }} aria-pressed={evaluacion.tipo === tipo} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: evaluacion.tipo === tipo ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: evaluacion.tipo === tipo ? T.accent : T.line }}><Text style={{ color: evaluacion.tipo === tipo ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{tr(tipo)}</Text></Pressable>)}
                </View>
                <TextInput value={evaluacion.titulo} onChangeText={titulo => cambiarBorradorEvaluacion(actual => ({ ...actual, titulo }))} maxLength={120} accessibilityLabel={tr('Qué se evaluará')} placeholder={tr('Qué se evaluará (ej. Parcial 2)')} placeholderTextColor={T.muted} style={{ color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: 7, padding: 8, fontSize: 12 }} />
                <CampoFecha value={evaluacion.fecha} onChange={fecha => cambiarBorradorEvaluacion(actual => ({ ...actual, fecha }))} T={T} compact style={{ color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: 7, padding: 8, fontSize: 12 }} />
                <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Asignatura opcional ·') + ' '}{semestreActual?.nombre || tr('semestre activo')}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                  <Pressable onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, asignaturaId: null }))} accessibilityRole="button" accessibilityState={{ selected: !evaluacion.asignaturaId }} aria-pressed={!evaluacion.asignaturaId} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: !evaluacion.asignaturaId ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: !evaluacion.asignaturaId ? T.accent : T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('General')}</Text></Pressable>
                  {asignaturasDisponiblesFormulario.map(asignatura => <Pressable key={asignatura.id} onPress={() => cambiarBorradorEvaluacion(actual => ({ ...actual, asignaturaId: asignatura.id }))} accessibilityRole="button" accessibilityState={{ selected: evaluacion.asignaturaId === asignatura.id }} aria-pressed={evaluacion.asignaturaId === asignatura.id} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: evaluacion.asignaturaId === asignatura.id ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: evaluacion.asignaturaId === asignatura.id ? T.accent : T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{asignatura.nombre}{asignatura.archivada ? tr(' · anterior') : ''}</Text></Pressable>)}
                </View>
                <TextInput value={evaluacion.estudiar} onChangeText={estudiar => cambiarBorradorEvaluacion(actual => ({ ...actual, estudiar }))} maxLength={2000} accessibilityLabel={tr('Qué debes estudiar o preparar')} placeholder={tr('Qué debes estudiar o preparar')} placeholderTextColor={T.muted} multiline style={{ minHeight: 55, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: 7, padding: 8, fontSize: 12, textAlignVertical: 'top' }} />
                <Text style={{ color: T.muted, fontSize: 12, textAlign: 'right' }}>{evaluacion.estudiar.length}/2000</Text>
                {!asignaturasActivas.length && !asignaturaAnterior && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Puedes guardar esta evaluación como general o crear una asignatura para vincularla.')}</Text>}
                {errorEvaluacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorEvaluacion}</Text> : null}
                <Pressable onPress={guardarEvaluacion} disabled={guardandoEvaluacion} accessibilityRole="button" style={[C.button, { alignSelf: 'flex-start', paddingVertical: 7, opacity: guardandoEvaluacion ? 0.55 : 1 }]}><Text style={{ color: T.onAccent, fontWeight: '700', fontSize: 12 }}>{guardandoEvaluacion ? tr('Guardando…') : idEvaluacionEditando ? tr('Guardar cambios') : tr('Guardar evaluación')}</Text></Pressable>
              </View>}
              {fechaEvaluacionSeleccionada && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Día:') + ' '}{parseFecha(fechaEvaluacionSeleccionada)?.toLocaleDateString(locale)}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setFechaEvaluacionSeleccionada('')} accessibilityLabel={tr('Quitar filtro de fecha')}><Text style={{ color: T.accentText, fontSize: 12 }}>{tr('Limpiar')}</Text></Pressable></View>}
              {evaluacionesDelDia.map(item => {
                const asignatura = asignaturasEnTodosLosSemestres.find(actual => actual.id === item.asignaturaId);
                const fechaBonita = parseFecha(item.fecha)?.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) || item.fecha;
                return <View key={item.id} dataSet={{ studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 7, padding: 8, borderRadius: 8, backgroundColor: T.panel2, opacity: item.hecha ? 0.72 : 1 }}>
                  <CalendarDays size={13} color={item.hecha ? T.accent2 : T.orange} />
                  <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{item.tipo ? tr(item.tipo) : tr('Evaluación')} · {item.titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{fechaBonita} · {asignatura?.nombre || (item.asignaturaId ? tr('Asignatura anterior') : tr('General'))}</Text><Text numberOfLines={2} style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{item.estudiar || tr('Sin temas de estudio definidos')}</Text></View>
                  <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => cambiarEstadoEvaluacion(item)} disabled={idsEvaluacionActualizando.includes(item.id)} accessibilityState={{ disabled: idsEvaluacionActualizando.includes(item.id) }} aria-disabled={idsEvaluacionActualizando.includes(item.id)} accessibilityLabel={item.hecha ? tr('Marcar evaluación pendiente') : tr('Marcar evaluación completada')}>{item.hecha ? <CheckCircle2 size={13} color={T.accent2} /> : <Circle size={13} color={T.muted} />}</Pressable>
                  <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => editarEvaluacion(item)} accessibilityLabel={tr('Editar {0}', item.titulo)}><Pencil size={12} color={T.muted} /></Pressable>
                  <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarEvaluacion(item)} accessibilityLabel={tr('Eliminar {0}', item.titulo)}><X size={12} color={T.danger} /></Pressable>
                </View>;
              })}
              {!evaluacionesDelDia.length && <View style={{ alignItems: 'flex-start', gap: 6, paddingVertical: 7 }}><Text style={{ color: T.muted, fontSize: 12 }}>{fechaEvaluacionSeleccionada ? tr('No hay evaluación este día.') : mostrarHistorialEvaluaciones ? tr('Todavía no hay evaluaciones en el historial.') : tr('No hay evaluaciones próximas.')}</Text>{fechaEvaluacionSeleccionada && fechaEvaluacionSeleccionada >= hoy && !mostrarHistorialEvaluaciones && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => abrirFormularioEvaluacion(fechaEvaluacionSeleccionada)} style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, backgroundColor: T.accent + '20' }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Programar para este día')}</Text></Pressable>}</View>}
            </ScrollView>
            <View style={{ width: compacto ? '100%' : 232, paddingLeft: compacto ? 0 : 12, borderLeftWidth: compacto ? 0 : 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => desplazarMesEvaluaciones(-1)} accessibilityLabel={tr('Mes anterior')}><ChevronLeft size={15} color={T.muted} /></Pressable><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tituloMes(mesCalendarioEvaluaciones)}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => desplazarMesEvaluaciones(1)} accessibilityLabel={tr('Mes siguiente')}><ChevronRight size={15} color={T.muted} /></Pressable></View>
              <View style={{ flexDirection: 'row', marginBottom: 2 }}>{INICIALES_DIAS.map((dia, indice) => <Text key={`${dia}-${indice}`} style={{ width: '14.285%', textAlign: 'center', color: T.muted, fontSize: 12 }}>{dia}</Text>)}</View>
              <CuadriculaCalendario dia={mesCalendarioEvaluaciones} selectedDate={fechaEvaluacionSeleccionada ? parseFecha(fechaEvaluacionSeleccionada) : null} T={T} datos={{ proyectos: [] }} festivos={obtenerFestivosColombia(mesCalendarioEvaluaciones.getFullYear())} evaluaciones={evaluacionesOrdenadas} compacto onSelect={dia => { if (!dia) return; const seleccion = fechaKey(dia); setFechaEvaluacionSeleccionada(seleccion); if (mostrarEvaluacion && !idEvaluacionEditando) cambiarBorradorEvaluacion(actual => ({ ...actual, fecha: seleccion })); }} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 5, marginTop: 4 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Text accessibilityLabel={tr('Indicador de fechas con evaluaciones')} style={{ color: T.orangeText, fontSize: 12 }}>{tr('● Evaluación')}</Text><Text accessibilityLabel={tr('Indicador de festivo nacional de Colombia')} style={{ color: T.dangerText, fontSize: 12 }}>{tr('● Festivo nacional Colombia')}</Text></View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={irAFechaHoyEvaluaciones} accessibilityLabel={tr('Ir al día de hoy')}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Hoy')}</Text></Pressable></View>
            </View>
          </View>
        </View>

      </View>
    </View>

    {!compacto && panelProyectosUniversitarios}
    <Modal transparent animationType="fade" visible={Boolean(proyectoRevisar)} onRequestClose={() => setProyectoRevisar(null)}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}><View dataSet={{ studyDialog: true }} style={{ width: '100%', maxWidth: 440, padding: 18, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, gap: 10 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>{tr('Revisar finalización')}</Text><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{proyectoRevisar?.nombre}</Text>{(() => { const subtareas = (proyectoRevisar?.bloques || []).flatMap(bloque => bloque.subtareas || []); const pendientes = subtareas.filter(item => !item.hecha).length; return <Text style={{ color: pendientes ? T.orangeText : T.muted, fontSize: 12, lineHeight: 16 }}>{subtareas.length ? tr('{0} de {1} subtareas completas; {2} pendientes.', subtareas.length - pendientes, subtareas.length, pendientes) : tr('Este proyecto no tiene subtareas para comprobar.')}{pendientes ? tr(' Puedes completarlo de todos modos si el trabajo está terminado.') : ''}</Text>; })()}<View style={{ flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 7 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setProyectoRevisar(null)} style={{ paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Seguir en curso')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { onCompletarProyecto?.(proyectoRevisar, true, false); setProyectoRevisar(null); }} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Completar, mantener visible')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { onCompletarProyecto?.(proyectoRevisar, true, true); setProyectoRevisar(null); }} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Completar y archivar')}</Text></Pressable></View></View></View></Modal>
  </View>;
}
