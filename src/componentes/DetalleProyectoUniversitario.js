import { tr, locale } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Archive, ArchiveRestore, ArrowLeft, CalendarDays, ChevronDown, FileText, Folder, FolderPlus, GripVertical, Layers3, Link2, Pencil, Plus, Search, Trash2, X } from 'lucide-react-native';
import { formatearAcumulado } from '../datos/normalizacion';
import { fechaKey, id, parseFecha } from '../datos/constantes';
import { validarNombreCarpetaProyecto, validarNotaProyecto } from '../datos/validacionesProyectos';

const PLANTILLAS_NOTA = [
  { id: 'vacia', titulo: tr('En blanco'), html: '' },
  { id: 'reunion', titulo: tr('Reunión'), html: '<h2>Objetivo</h2><p></p><h2>Acuerdos</h2><ul><li></li></ul><h2>Próximos pasos</h2><ul><li></li></ul>' },
  { id: 'avance', titulo: tr('Avance'), html: '<h2>Objetivo del proyecto</h2><p></p><h2>Avances</h2><ul><li></li></ul><h2>Bloqueos</h2><p></p><h2>Siguiente paso</h2><p></p>' },
  { id: 'investigacion', titulo: tr('Investigación'), html: '<h2>Pregunta</h2><p></p><h2>Hallazgos</h2><ul><li></li></ul><h2>Fuentes</h2><ul><li></li></ul>' },
  { id: 'retrospectiva', titulo: tr('Retrospectiva'), html: '<h2>Qué salió bien</h2><ul><li></li></ul><h2>Qué mejorar</h2><ul><li></li></ul><h2>Acciones</h2><ul><li></li></ul>' }
];

const fechaFinBloque = bloque => {
  const fin = parseFecha(bloque.fecha);
  fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
  return fechaKey(fin);
};

export function DetalleProyectoUniversitario({
  proyecto, asignaturaNombre, registros, T, C, compacto, ancho, contenidosNotas, estadoGuardado,
  onBack, onEditar, onEliminarProyecto, onAgregarBloque, onEditarBloque, onCambiarSubtarea,
  onGuardarNotas, onGuardarCarpetas, onCambiarContenido, onEliminarNota, onRestaurarNota, onEliminarNotaPermanente, onConfirmarEliminarCarpeta, onAbrirNotaProyecto,
  bloqueSeleccionadoId = null, onSeleccionarBloque, onAbrirMazoProyecto, mazosEstudio = []
}) {
  const notas = Array.isArray(proyecto.notas) ? proyecto.notas : [];
  const notasEliminadas = Array.isArray(proyecto.notasEliminadas) ? proyecto.notasEliminadas : [];
  const carpetas = Array.isArray(proyecto.carpetasNotas) ? proyecto.carpetasNotas : [];
  const bloques = proyecto.bloques || [];
  const mazosProyecto = mazosEstudio.filter(mazo => mazo.vinculoTipo === 'proyecto' && mazo.vinculoId === proyecto.id);
  const contextoBloqueId = bloques.some(bloque => bloque.id === bloqueSeleccionadoId) ? bloqueSeleccionadoId : null;
  const notasContexto = notas.filter(nota => (nota.bloqueId || null) === contextoBloqueId);
  const notasEliminadasContexto = notasEliminadas.filter(nota => (nota.bloqueId || null) === contextoBloqueId);
  const carpetasContexto = carpetas.filter(carpeta => (carpeta.bloqueId || null) === contextoBloqueId);
  const [notaId, setNotaId] = useState(notasContexto[0]?.id || null);
  const [tituloBorrador, setTituloBorrador] = useState('');
  const [errorNota, setErrorNota] = useState('');
  const [creandoNota, setCreandoNota] = useState(false);
  const [tituloNuevaNota, setTituloNuevaNota] = useState('');
  const [plantillaNuevaNota, setPlantillaNuevaNota] = useState('vacia');
  const [busquedaNotas, setBusquedaNotas] = useState('');
  const [ordenNotas, setOrdenNotas] = useState('recientes');
  const [mostrarPapelera, setMostrarPapelera] = useState(false);
  const [mostrarFormularioCarpeta, setMostrarFormularioCarpeta] = useState(false);
  const [nombreCarpeta, setNombreCarpeta] = useState('');
  const [carpetaEditandoId, setCarpetaEditandoId] = useState(null);
  const [borradorCarpeta, setBorradorCarpeta] = useState('');
  const [errorCarpeta, setErrorCarpeta] = useState('');
  const [carpetasAbiertas, setCarpetasAbiertas] = useState({});
  const [mostrarVinculos, setMostrarVinculos] = useState(false);
  const [idArrastrado, setIdArrastrado] = useState(null);
  const [idDestinoArrastre, setIdDestinoArrastre] = useState(null);
  const arrastreRef = useRef(null);
  const alSoltarArrastreRef = useRef(null);
  const suprimirClicArrastreRef = useRef(false);
  const notaActiva = notasContexto.find(nota => nota.id === notaId) || null;
  const idsBloques = useMemo(() => new Set(bloques.map(bloque => bloque.id)), [bloques]);
  const sesiones = useMemo(() => registros.filter(registro => registro.proyectoId === proyecto.id || idsBloques.has(registro.bloqueId)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), [registros, proyecto.id, idsBloques]);
  const subtareas = bloques.flatMap(bloque => (bloque.subtareas || []).map(tarea => ({ ...tarea, bloqueId: bloque.id })));
  const subtareasCompletadas = subtareas.filter(tarea => tarea.hecha).length;
  const notasOrdenadas = useMemo(() => [...notasContexto].sort((a, b) => {
    if (ordenNotas === 'recientes') return Number(b.actualizadoEn || b.creadoEn || 0) - Number(a.actualizadoEn || a.creadoEn || 0);
    if (ordenNotas === 'antiguas') return Number(a.creadoEn || 0) - Number(b.creadoEn || 0);
    if (ordenNotas === 'az') return String(a.titulo || '').localeCompare(String(b.titulo || ''), 'es');
    return 0;
  }), [notasContexto, ordenNotas]);
  const consulta = busquedaNotas.trim().toLocaleLowerCase('es');
  const notasFiltradas = notasOrdenadas.filter(nota => String(nota.titulo || '').toLocaleLowerCase('es').includes(consulta));
  const carpetasOrdenadas = useMemo(() => [...carpetasContexto].sort((a, b) => ordenNotas === 'az' ? String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es') : ordenNotas === 'antiguas' ? Number(a.creadoEn || 0) - Number(b.creadoEn || 0) : Number(b.actualizadoEn || b.creadoEn || 0) - Number(a.actualizadoEn || a.creadoEn || 0)), [carpetasContexto, ordenNotas]);
  const notaPapeleraActiva = notasEliminadasContexto.find(nota => nota.id === notaId) || null;

  useEffect(() => {
    if (notaId && !notasContexto.some(nota => nota.id === notaId)) {
      if (notasEliminadasContexto.some(nota => nota.id === notaId)) setMostrarPapelera(true);
      else setNotaId(notasContexto[0]?.id || null);
    }
  }, [notasContexto, notasEliminadasContexto, notaId]);
  useEffect(() => { setNotaId(notasContexto[0]?.id || null); setMostrarPapelera(false); setCreandoNota(false); setErrorNota(''); }, [proyecto.id, contextoBloqueId]);
  useEffect(() => { setTituloBorrador(notaActiva?.titulo || ''); setErrorNota(''); }, [notaActiva?.id, notaActiva?.titulo]);
  useEffect(() => {
    const mover = evento => {
      const arrastre = arrastreRef.current;
      if (!arrastre) return;
      if (Math.abs(evento.clientX - arrastre.x) + Math.abs(evento.clientY - arrastre.y) > 6) {
        arrastre.movido = true;
        setIdArrastrado(arrastre.id);
      }
    };
    const soltar = () => alSoltarArrastreRef.current?.();
    if (typeof window === 'undefined') return undefined;
    window.addEventListener('mousemove', mover);
    window.addEventListener('mouseup', soltar);
    return () => { window.removeEventListener('mousemove', mover); window.removeEventListener('mouseup', soltar); };
  }, []);

  const guardarNuevaNota = () => {
    if (notas.length >= 500) return setErrorNota(tr('Este proyecto ya tiene el máximo de 500 notas.'));
    const error = validarNotaProyecto({ nota: { titulo: tituloNuevaNota, bloqueId: contextoBloqueId }, proyecto, notas });
    if (error) return setErrorNota(error);
    const plantilla = PLANTILLAS_NOTA.find(item => item.id === plantillaNuevaNota) || PLANTILLAS_NOTA[0];
    const nota = { id: id(), titulo: tituloNuevaNota.trim(), bloqueId: contextoBloqueId, colorHoja: 'blanco', creadoEn: Date.now(), actualizadoEn: Date.now(), carpetaId: null, referencias: [] };
    onGuardarNotas(proyecto.id, [...notas, nota]);
    onCambiarContenido(nota.id, plantilla.html);
    setNotaId(nota.id);
    setTituloBorrador(nota.titulo);
    setTituloNuevaNota('');
    setPlantillaNuevaNota('vacia');
    setCreandoNota(false);
    setErrorNota('');
  };
  const guardarTitulo = () => {
    if (!notaActiva) return;
    const error = validarNotaProyecto({ nota: { ...notaActiva, titulo: tituloBorrador }, proyecto, notas, idEditando: notaId });
    if (error) { setErrorNota(error); setTituloBorrador(notaActiva.titulo || ''); return; }
    setErrorNota('');
    if (tituloBorrador.trim() !== notaActiva.titulo) onGuardarNotas(proyecto.id, notas.map(nota => nota.id === notaId ? { ...nota, titulo: tituloBorrador.trim(), actualizadoEn: Date.now() } : nota));
  };
  const cambiarNota = cambios => onGuardarNotas(proyecto.id, notas.map(nota => nota.id === notaId ? { ...nota, actualizadoEn: Date.now(), ...cambios } : nota));
  const restaurarNota = nota => {
    if (onRestaurarNota(proyecto.id, nota)) {
      setNotaId(nota.id);
      setMostrarPapelera(false);
    }
  };
  const crearCarpeta = () => {
    const error = validarNombreCarpetaProyecto({ nombre: nombreCarpeta, carpetas });
    if (error) return setErrorCarpeta(error);
    const carpeta = { id: id(), nombre: nombreCarpeta.trim(), bloqueId: contextoBloqueId, creadoEn: Date.now(), actualizadoEn: Date.now() };
    onGuardarCarpetas(proyecto.id, [...carpetas, carpeta]);
    setCarpetasAbiertas(actual => ({ ...actual, [carpeta.id]: true }));
    setNombreCarpeta('');
    setMostrarFormularioCarpeta(false);
    setErrorCarpeta('');
    setOrdenNotas('manual');
  };
  const guardarNombreCarpeta = carpeta => {
    const error = validarNombreCarpetaProyecto({ nombre: borradorCarpeta, carpetas, idEditando: carpetaEditandoId });
    if (error) return setErrorCarpeta(error);
    onGuardarCarpetas(proyecto.id, carpetas.map(item => item.id === carpeta.id ? { ...item, nombre: borradorCarpeta.trim(), actualizadoEn: Date.now() } : item));
    setCarpetaEditandoId(null);
    setErrorCarpeta('');
  };
  const eliminarCarpeta = carpeta => {
    if (onConfirmarEliminarCarpeta) return onConfirmarEliminarCarpeta(proyecto, carpeta);
    if (!window.confirm(tr('¿Eliminar la carpeta «{0}»? Las notas se conservarán y pasarán a la lista principal.', carpeta.nombre))) return;
    onGuardarNotas(proyecto.id, notas.map(nota => nota.carpetaId === carpeta.id ? { ...nota, carpetaId: null, actualizadoEn: Date.now() } : nota));
    onGuardarCarpetas(proyecto.id, carpetas.filter(item => item.id !== carpeta.id));
    setCarpetasAbiertas(actual => { const siguiente = { ...actual }; delete siguiente[carpeta.id]; return siguiente; });
  };
  const iniciarArrastre = (tipo, elemento, carpetaId = null) => evento => {
    if (evento.button !== 0) return;
    evento.preventDefault?.();
    arrastreRef.current = { tipo, id: elemento.id, carpetaId, x: evento.clientX, y: evento.clientY, movido: false, destino: null };
    setIdDestinoArrastre(null);
  };
  const soltarEnFila = (tipo, elemento, carpetaId = null) => {
    const arrastre = arrastreRef.current;
    if (!arrastre || arrastre.id === elemento.id && arrastre.tipo === tipo) return;
    arrastre.destino = { tipo, id: elemento.id, carpetaId };
    setIdDestinoArrastre(elemento.id || 'raiz');
  };
  const moverElementoArrastrado = () => {
    const arrastre = arrastreRef.current;
    if (arrastre?.movido) {
      suprimirClicArrastreRef.current = true;
      setTimeout(() => { suprimirClicArrastreRef.current = false; }, 0);
    }
    if (arrastre?.movido && arrastre.destino) {
      const destino = arrastre.destino;
      if (arrastre.tipo === 'carpeta' && destino.tipo === 'carpeta') {
        const origen = carpetas.findIndex(item => item.id === arrastre.id);
        const fin = carpetas.findIndex(item => item.id === destino.id);
        if (origen >= 0 && fin >= 0) {
          const ordenadas = [...carpetas];
          const [movida] = ordenadas.splice(origen, 1);
          ordenadas.splice(fin, 0, movida);
          onGuardarCarpetas(proyecto.id, ordenadas);
          setOrdenNotas('manual');
        }
      } else if (arrastre.tipo === 'nota') {
        const nota = notas.find(item => item.id === arrastre.id);
        const folderDestino = destino.tipo === 'carpeta' ? destino.id : destino.tipo === 'raiz' ? null : destino.carpetaId || null;
        if (nota) {
          const restantes = notas.filter(item => item.id !== nota.id);
          const movida = { ...nota, carpetaId: folderDestino, actualizadoEn: Date.now() };
          let posicion = destino.tipo === 'nota' ? restantes.findIndex(item => item.id === destino.id) : -1;
          if (posicion < 0) {
            const ultimo = restantes.reduce((resultado, item, indice) => item.carpetaId === folderDestino ? indice : resultado, -1);
            posicion = ultimo + 1;
          }
          restantes.splice(posicion, 0, movida);
          onGuardarNotas(proyecto.id, restantes);
          setNotaId(nota.id);
          setOrdenNotas('manual');
        }
      }
    }
    arrastreRef.current = null;
    setIdArrastrado(null);
    setIdDestinoArrastre(null);
  };
  alSoltarArrastreRef.current = moverElementoArrastrado;
  const alternarReferencia = (tipo, referenciaId) => {
    if (!notaActiva) return;
    const referencias = notaActiva.referencias || [];
    const existe = referencias.some(referencia => referencia.tipo === tipo && referencia.id === referenciaId);
    cambiarNota({ referencias: existe ? referencias.filter(referencia => !(referencia.tipo === tipo && referencia.id === referenciaId)) : [...referencias, { tipo, id: referenciaId }], actualizadoEn: Date.now() });
  };
  const etiquetaReferencia = referencia => referencia.tipo === 'bloque'
    ? bloques.find(bloque => bloque.id === referencia.id)?.titulo || tr('Bloque eliminado')
    : (() => { const sesion = sesiones.find(item => item.id === referencia.id); return sesion ? `${sesion.fecha} · ${sesion.titulo || tr('Sesión')}` : tr('Sesión eliminada'); })();

  const seccionesNotas = [{ id: null, titulo: tr('General'), notas: notas.filter(nota => !nota.bloqueId) }, ...bloques.map(bloque => ({ id: bloque.id, titulo: bloque.titulo || bloque.fecha || tr('Bloque'), notas: notas.filter(nota => nota.bloqueId === bloque.id) }))];
  const abrirCreacionNota = bloqueId => {
    onSeleccionarBloque?.(bloqueId);
    setCreandoNota(true);
    setErrorNota('');
    setTituloNuevaNota('');
  };
  const filaNota = nota => <View key={nota.id} dataSet={{ studyListRow: true, studyDivider: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, borderBottomWidth: 1, borderColor: T.line }}>
    <FileText size={13} color={T.accent} />
    <Pressable dataSet={{ studyProjectNoteTitle: true }} onPress={() => onAbrirNotaProyecto?.(proyecto, nota.id)} accessibilityRole="button" accessibilityLabel={tr('Abrir nota {0}', nota.titulo || tr('sin título'))} style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{nota.titulo || tr('Sin título')}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{nota.actualizadoEn ? tr('Actualizada {0}', new Date(nota.actualizadoEn).toLocaleDateString(locale)) : nota.creadoEn ? tr('Creada {0}', new Date(nota.creadoEn).toLocaleDateString(locale)) : tr('Sin fecha')}</Text>
    </Pressable>
    <Pressable onPress={() => { const titulo = window.prompt(tr('Editar nombre de la nota'), nota.titulo || ''); if (titulo === null) return; const error = validarNotaProyecto({ nota: { ...nota, titulo }, proyecto, notas, idEditando: nota.id }); if (error) { setErrorNota(error); return; } onGuardarNotas(proyecto.id, notas.map(item => item.id === nota.id ? { ...item, titulo: titulo.trim(), actualizadoEn: Date.now() } : item)); setErrorNota(''); }} accessibilityRole="button" accessibilityLabel={tr('Editar título de {0}', nota.titulo || 'nota')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Pencil size={12} color={T.muted} /></Pressable>
    <Pressable dataSet={{ studyProjectNoteDelete: true }} onPress={() => onEliminarNota(proyecto.id, nota)} accessibilityRole="button" accessibilityLabel={tr('Mover {0} a papelera', nota.titulo)} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={12} color={T.danger} /></Pressable>
  </View>;

  return <View style={{ gap: 10 }}>
    <View style={{ paddingVertical: 5, gap: 7, borderBottomWidth: 1, borderColor: T.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr('Volver a proyectos')} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: T.panel2, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={15} color={T.text} /></Pressable>
        <View style={{ flex: 1, minWidth: compacto ? 120 : 180 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{proyecto.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{asignaturaNombre || tr('Sin asignatura')} · {(bloques.length) === 1 ? tr('1 bloque') : tr('{0} bloques', bloques.length)}</Text></View>
        {mazosProyecto.length > 0 && <Pressable onPress={() => onAbrirMazoProyecto?.(proyecto)} accessibilityRole="button" accessibilityLabel={(mazosProyecto.length === 1 ? tr('1 mazo disponible para {0}', proyecto.nombre) : tr('{0} mazos disponibles para {1}', mazosProyecto.length, proyecto.nombre))} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 6, borderRadius: 8, backgroundColor: 'transparent' }}><Layers3 size={12} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Mazos ·') + ' '}{mazosProyecto.length}</Text></Pressable>}
        <Pressable onPress={onAgregarBloque} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, backgroundColor: T.accent }}><Plus size={12} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Nuevo bloque')}</Text></Pressable>
        <Pressable onPress={onEditar} accessibilityRole="button" style={{ minHeight: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Editar')}</Text></Pressable>
        <Pressable onPress={onEliminarProyecto} accessibilityRole="button" accessibilityLabel={tr('Eliminar proyecto {0}', proyecto.nombre)} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: T.danger + '18' }}><Trash2 size={12} color={T.danger} /></Pressable>
      </View>
      {proyecto.descripcion ? <Text style={{ color: T.muted, fontSize: 12, lineHeight: 14 }}>{proyecto.descripcion}</Text> : null}
    </View>

    <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 12 }}>
      <View style={{ flex: 1.2, minWidth: compacto ? '100%' : 340, paddingVertical: 5, paddingRight: compacto ? 0 : 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Plan de trabajo')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{bloques.length}{' ' + tr('bloques ·') + ' '}{sesiones.length}{' ' + tr('sesiones')}</Text></View>
        <ScrollView style={{ maxHeight: compacto ? 340 : 520 }} contentContainerStyle={{ gap: 7 }} nestedScrollEnabled>
          {bloques.map(bloque => {
            const tareas = bloque.subtareas || [];
            const hechas = tareas.filter(tarea => tarea.hecha).length;
            const notasBloque = notas.filter(nota => nota.bloqueId === bloque.id);
            const activa = bloque.id === contextoBloqueId;
            return <View key={bloque.id} dataSet={{ studyListRow: true, studyDivider: true, studySelected: activa ? 'true' : 'false' }} style={{ paddingVertical: 8, paddingHorizontal: 4, gap: 6, borderBottomWidth: 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{bloque.titulo || tr('Bloque de estudio')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{bloque.fecha}{bloque.dias > 1 ? ` – ${fechaFinBloque(bloque)}` : ''} · {hechas}/{tareas.length}{' ' + tr('subtareas ·') + ' '}{(notasBloque.length) === 1 ? tr('1 nota') : tr('{0} notas', notasBloque.length)}</Text></View>
                <Pressable onPress={() => onEditarBloque?.(bloque)} accessibilityRole="button" accessibilityLabel={tr('Editar bloque {0}', bloque.titulo || '')} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}><Pencil size={13} color={T.muted} /></Pressable>
              </View>
              {tareas.length ? tareas.map(tarea => <Pressable key={tarea.id} onPress={() => onCambiarSubtarea?.(bloque.id, tarea.id, !tarea.hecha)} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(tarea.hecha) }} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3, paddingHorizontal: 4 }}><View style={{ width: 15, height: 15, borderRadius: 4, borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text> : null}</View><Text style={{ flex: 1, color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text></Pressable>) : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin subtareas todavía.')}</Text>}
            </View>;
          })}
          {!bloques.length && <View style={{ padding: 18, alignItems: 'center', gap: 7 }}><Layers3 size={20} color={T.muted} /><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Crea un bloque para organizar el trabajo y sus subtareas.')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onAgregarBloque} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Crear bloque')}</Text></Pressable></View>}
        </ScrollView>
        {proyecto.enlaces?.length > 0 && <View style={{ gap: 5, borderTopWidth: 1, borderColor: T.line, paddingTop: 7 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Enlaces del proyecto ·') + ' '}{proyecto.enlaces.length}</Text>{proyecto.enlaces.map(enlace => <View key={enlace.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}><Link2 size={11} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{enlace.titulo || enlace.url}</Text></View>)}</View>}
      </View>

      <View style={{ flex: 1, minWidth: compacto ? '100%' : 300, paddingVertical: 5, paddingLeft: compacto ? 0 : 12, gap: 8, borderLeftWidth: compacto ? 0 : 1, borderTopWidth: compacto ? 1 : 0, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Notas')}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, borderRadius: 7, backgroundColor: T.panel2 }}><Search size={11} color={T.muted} /><TextInput dataSet={{ studySearchInput: true }} value={busquedaNotas} onChangeText={setBusquedaNotas} placeholder={tr('Buscar')} placeholderTextColor={T.muted} style={{ width: 100, color: T.text, fontSize: 12, paddingVertical: 6 }} /></View></View>
        <ScrollView style={{ maxHeight: compacto ? 340 : 520 }} contentContainerStyle={{ gap: 8 }} nestedScrollEnabled>
          {seccionesNotas.map(seccion => {
            const notasSeccion = seccion.notas.filter(nota => !consulta || String(nota.titulo || '').toLocaleLowerCase('es').includes(consulta));
            return <View key={seccion.id || 'general'} style={{ gap: 5, paddingVertical: 7, paddingHorizontal: 4, borderBottomWidth: 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Folder size={12} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{seccion.titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{notasSeccion.length}</Text><Pressable onPress={() => abrirCreacionNota(seccion.id)} accessibilityRole="button" accessibilityLabel={tr('Crear nota en {0}', seccion.titulo)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 28, paddingHorizontal: 7, borderRadius: 6, backgroundColor: T.accent }}><Plus size={10} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 11, fontWeight: '800' }}>{tr('Nota')}</Text></Pressable></View>
              {notasSeccion.length ? notasSeccion.map(filaNota) : <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 3 }}>{consulta ? tr('Sin coincidencias.') : tr('Todavía no hay notas en este espacio.')}</Text>}
            </View>;
          })}
          {mostrarPapelera && notasEliminadas.map(nota => <View key={nota.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, borderBottomWidth: 1, borderColor: T.line }}><Archive size={12} color={T.muted} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{nota.titulo || tr('Nota eliminada')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => restaurarNota(nota)} accessibilityLabel={tr('Restaurar {0}', nota.titulo)} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><ArchiveRestore size={12} color={T.accent} /></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarNotaPermanente(proyecto.id, nota)} accessibilityLabel={tr('Eliminar permanentemente {0}', nota.titulo)} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={12} color={T.danger} /></Pressable></View>)}
        </ScrollView>
        <Pressable dataSet={{ studyProjectTrashToggle: true }} onPress={() => setMostrarPapelera(actual => !actual)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 7 }}><Archive size={12} color={mostrarPapelera ? T.accent : T.muted} /><Text style={{ flex: 1, color: mostrarPapelera ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{mostrarPapelera ? tr('Ocultar papelera') : tr('Papelera')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{notasEliminadas.length}</Text></Pressable>
      </View>
    </View>

    {creandoNota && <View style={[C.panel, { gap: 7, padding: 9 }]}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Nueva nota ·') + ' '}{contextoBloqueId ? bloques.find(bloque => bloque.id === contextoBloqueId)?.titulo || tr('Bloque') : tr('General')}</Text><TextInput value={tituloNuevaNota} onChangeText={titulo => { setTituloNuevaNota(titulo); setErrorNota(''); }} onSubmitEditing={guardarNuevaNota} maxLength={80} placeholder={tr('Nombre de la nota')} placeholderTextColor={T.muted} style={{ color: T.text, fontSize: 12, padding: 8, borderRadius: 7, borderWidth: 1, borderColor: T.line }} /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>{PLANTILLAS_NOTA.map(plantilla => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={plantilla.id} onPress={() => setPlantillaNuevaNota(plantilla.id)} style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, backgroundColor: plantillaNuevaNota === plantilla.id ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: plantillaNuevaNota === plantilla.id ? T.accent : T.line }}><Text style={{ color: plantillaNuevaNota === plantilla.id ? T.accentText : T.muted, fontSize: 12 }}>{plantilla.titulo}</Text></Pressable>)}</View>{errorNota ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorNota}</Text> : null}<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setCreandoNota(false)} style={{ paddingHorizontal: 9, paddingVertical: 7 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardarNuevaNota} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Crear nota')}</Text></Pressable></View></View>}
  </View>;
}
