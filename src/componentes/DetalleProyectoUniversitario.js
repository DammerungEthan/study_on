import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Archive, ArchiveRestore, ArrowLeft, CalendarDays, ChevronDown, FileText, Folder, FolderPlus, GripVertical, Link2, Pencil, Plus, Search, Trash2, X } from 'lucide-react-native';
import { EditorNotas } from './EditorNotas';
import { formatearAcumulado } from '../datos/normalizacion';
import { fechaKey, id, parseFecha } from '../datos/constantes';
import { validarNombreCarpetaProyecto, validarNotaProyecto } from '../datos/validacionesProyectos';

const PLANTILLAS_NOTA = [
  { id: 'vacia', titulo: 'En blanco', html: '' },
  { id: 'reunion', titulo: 'Reunión', html: '<h2>Objetivo</h2><p></p><h2>Acuerdos</h2><ul><li></li></ul><h2>Próximos pasos</h2><ul><li></li></ul>' },
  { id: 'avance', titulo: 'Avance', html: '<h2>Objetivo del proyecto</h2><p></p><h2>Avances</h2><ul><li></li></ul><h2>Bloqueos</h2><p></p><h2>Siguiente paso</h2><p></p>' },
  { id: 'investigacion', titulo: 'Investigación', html: '<h2>Pregunta</h2><p></p><h2>Hallazgos</h2><ul><li></li></ul><h2>Fuentes</h2><ul><li></li></ul>' },
  { id: 'retrospectiva', titulo: 'Retrospectiva', html: '<h2>Qué salió bien</h2><ul><li></li></ul><h2>Qué mejorar</h2><ul><li></li></ul><h2>Acciones</h2><ul><li></li></ul>' }
];

const fechaFinBloque = bloque => {
  const fin = parseFecha(bloque.fecha);
  fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
  return fechaKey(fin);
};

export function DetalleProyectoUniversitario({
  proyecto, asignaturaNombre, registros, T, C, compacto, ancho, contenidosNotas, estadoGuardado,
  onBack, onEditar, onEliminarProyecto, onAgregarBloque, onEditarBloque, onCambiarSubtarea,
  onGuardarNotas, onGuardarCarpetas, onCambiarContenido, onEliminarNota, onRestaurarNota, onEliminarNotaPermanente,
  bloqueSeleccionadoId = null, onSeleccionarBloque
}) {
  const notas = Array.isArray(proyecto.notas) ? proyecto.notas : [];
  const notasEliminadas = Array.isArray(proyecto.notasEliminadas) ? proyecto.notasEliminadas : [];
  const carpetas = Array.isArray(proyecto.carpetasNotas) ? proyecto.carpetasNotas : [];
  const bloques = proyecto.bloques || [];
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
    if (notas.length >= 500) return setErrorNota('Este proyecto ya tiene el máximo de 500 notas.');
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
    ? bloques.find(bloque => bloque.id === referencia.id)?.titulo || 'Bloque eliminado'
    : (() => { const sesion = sesiones.find(item => item.id === referencia.id); return sesion ? `${sesion.fecha} · ${sesion.titulo || 'Sesión'}` : 'Sesión eliminada'; })();

  const filaNota = (nota, carpetaId = null) => <View key={nota.id} className={`study-tree-row${idDestinoArrastre === nota.id ? ' is-target' : ''}${idArrastrado === nota.id ? ' is-moving' : ''}`} onMouseEnter={() => soltarEnFila('nota', nota, carpetaId)} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: carpetaId ? 16 : 0, paddingHorizontal: 5, paddingVertical: 4, borderRadius: 7, backgroundColor: idArrastrado === nota.id ? T.accent + '18' : notaActiva?.id === nota.id ? T.accent + '24' : T.panel, borderWidth: 1, borderColor: idDestinoArrastre === nota.id ? T.accent : notaActiva?.id === nota.id ? T.accent : T.line }}>
    <View onMouseDown={iniciarArrastre('nota', nota, carpetaId)} style={{ padding: 4, cursor: 'grab' }}><GripVertical size={11} color={T.muted} /></View>
    <Pressable onPress={() => { if (suprimirClicArrastreRef.current) { suprimirClicArrastreRef.current = false; return; } setMostrarPapelera(false); setNotaId(nota.id); }} style={{ flex: 1, minWidth: 0, paddingVertical: 4 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 10, fontWeight: notaActiva?.id === nota.id ? '800' : '600' }}>{nota.titulo || 'Sin título'}</Text><Text style={{ color: T.muted, fontSize: 10 }}>{nota.actualizadoEn ? new Date(nota.actualizadoEn).toLocaleDateString('es-CO') : nota.creadoEn ? `Creada ${new Date(nota.creadoEn).toLocaleDateString('es-CO')}` : 'Sin fecha'}</Text></Pressable>
    <Pressable onPress={() => onEliminarNota(proyecto.id, nota)} accessibilityLabel={`Mover ${nota.titulo} a papelera`} style={{ padding: 4 }}><Trash2 size={11} color={T.danger} /></Pressable>
  </View>;

  return <View style={{ gap: 10 }}>
    <View style={[C.panel, { padding: 10, gap: 6 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Volver a proyectos" style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: T.panel2, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={15} color={T.text} /></Pressable>
        <View style={{ flex: 1, minWidth: compacto ? 120 : 170 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{proyecto.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 10 }}>{asignaturaNombre || 'Sin asignatura'}</Text></View>
        <View style={{ paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Subtareas</Text><Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{subtareasCompletadas}/{subtareas.length}{subtareas.length ? ` · ${Math.round(subtareasCompletadas / subtareas.length * 100)}%` : ''}</Text></View>
        <View style={{ paddingHorizontal: 7, paddingVertical: 4, borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Enlaces · {(proyecto.enlaces || []).length}</Text></View>
        <Pressable onPress={onAgregarBloque} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, backgroundColor: T.panel2 }}><Plus size={12} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '700' }}>Bloque</Text></Pressable>
        <Pressable onPress={onEditar} accessibilityRole="button" style={{ padding: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Editar</Text></Pressable>
        <Pressable onPress={onEliminarProyecto} accessibilityRole="button" accessibilityLabel={`Eliminar proyecto ${proyecto.nombre}`} style={{ padding: 7, borderRadius: 8, backgroundColor: T.danger + '18' }}><Trash2 size={12} color={T.danger} /></Pressable>
      </View>
      {proyecto.descripcion ? <Text style={{ color: T.muted, fontSize: 10, lineHeight: 14 }}>{proyecto.descripcion}</Text> : null}
    </View>

    <View style={[C.panel, { padding: 10, gap: 8 }]}>
      <View><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Apuntes · {contextoBloqueId ? bloques.find(bloque => bloque.id === contextoBloqueId)?.titulo || 'Bloque' : 'General'}</Text></View>
      <View style={{ minHeight: 29, maxHeight: 32 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 2 }}>
          {[{ id: null, titulo: 'General', cantidad: notas.filter(nota => !nota.bloqueId).length }, ...bloques.map(bloque => ({ id: bloque.id, titulo: bloque.titulo || bloque.fecha || 'Bloque', cantidad: notas.filter(nota => nota.bloqueId === bloque.id).length }))].map(pestana => {
            const activa = (pestana.id || null) === contextoBloqueId;
            return <Pressable key={pestana.id || 'general'} onPress={() => onSeleccionarBloque?.(pestana.id)} accessibilityRole="tab" accessibilityState={{ selected: activa }} style={{ height: 27, maxWidth: 190, flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: activa ? T.accent + '25' : T.panel2, borderWidth: 1, borderColor: activa ? T.accent : T.line }}><Text numberOfLines={1} style={{ maxWidth: 135, color: activa ? T.accent : T.text, fontSize: 10, fontWeight: '700' }}>{pestana.titulo}</Text><Text style={{ color: T.muted, fontSize: 10 }}>{pestana.cantidad} notas</Text></Pressable>;
          })}
        </ScrollView>
      </View>
      <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 8, minHeight: 520 }}>

        <View style={{ width: compacto ? '100%' : 220, maxHeight: 520, minHeight: compacto ? 100 : 180, padding: 6, gap: 5, borderRadius: 9, backgroundColor: T.panel2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: T.line, borderRadius: 7, paddingHorizontal: 6 }}><Search size={11} color={T.muted} /><TextInput value={busquedaNotas} onChangeText={setBusquedaNotas} placeholder="Buscar notas" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 10, paddingVertical: 6 }} /></View>
          {!mostrarPapelera && <View style={{ flexDirection: 'row', gap: 4 }}>
            <Pressable className="study-project-note-action" onPress={() => { setMostrarFormularioCarpeta(actual => !actual); setErrorCarpeta(''); }} accessibilityRole="button" accessibilityLabel="Crear carpeta de notas" style={{ flex: 1, minWidth: 0, minHeight: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 4, paddingVertical: 4, borderRadius: 6, backgroundColor: T.panel }}><FolderPlus size={11} color={T.accent} /><Text numberOfLines={1} style={{ color: T.accent, fontSize: 10, fontWeight: '700' }}>Nueva carpeta</Text></Pressable>
            <Pressable className="study-project-note-action" onPress={() => { setCreandoNota(actual => !actual); setErrorNota(''); setTituloNuevaNota(''); }} accessibilityRole="button" accessibilityLabel="Crear nota de proyecto" style={{ flex: 1, minWidth: 0, minHeight: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 4, paddingVertical: 4, borderRadius: 6, backgroundColor: T.accent }}><Plus size={11} color="#fff" /><Text numberOfLines={1} style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Nueva nota</Text></Pressable>
          </View>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>{[['manual', 'Manual'], ['recientes', 'Recientes'], ['antiguas', 'Antiguas'], ['az', 'A–Z']].map(([valor, texto]) => <Pressable key={valor} onPress={() => setOrdenNotas(valor)} style={{ paddingHorizontal: 6, paddingVertical: 4, borderRadius: 5, backgroundColor: ordenNotas === valor ? T.accent + '25' : T.panel }}><Text style={{ color: ordenNotas === valor ? T.accent : T.muted, fontSize: 10 }}>{texto}</Text></Pressable>)}</View>
          <Pressable onPress={() => setMostrarPapelera(false)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 5, borderRadius: 6, backgroundColor: !mostrarPapelera ? T.accent + '20' : 'transparent' }}><FileText size={11} color={T.accent} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '700', flex: 1 }}>Apuntes</Text><Text style={{ color: T.muted, fontSize: 10 }}>{notasContexto.length}</Text></Pressable>
          <View onMouseEnter={() => soltarEnFila('raiz', { id: 'raiz' }, null)} style={{ gap: 3, flex: 1, minHeight: 0 }}>
            <ScrollView contentContainerStyle={{ gap: 3 }} nestedScrollEnabled>
              {!mostrarPapelera && <>
                <View onMouseEnter={() => soltarEnFila('raiz', { id: 'raiz' }, null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 6, borderRadius: 6, backgroundColor: idDestinoArrastre === 'raiz' ? T.accent + '25' : 'transparent' }}><Folder size={10} color={T.muted} /><Text style={{ color: T.muted, fontSize: 10 }}>Sin carpeta · {notasContexto.filter(nota => !nota.carpetaId || !carpetasContexto.some(carpeta => carpeta.id === nota.carpetaId)).length}</Text></View>
                {notasFiltradas.filter(nota => !nota.carpetaId || !carpetasContexto.some(carpeta => carpeta.id === nota.carpetaId)).map(nota => filaNota(nota, null))}
                {carpetasOrdenadas.filter(carpeta => !consulta || carpeta.nombre.toLocaleLowerCase('es').includes(consulta) || notasFiltradas.some(nota => nota.carpetaId === carpeta.id)).map(carpeta => {
                  const abierta = carpetasAbiertas[carpeta.id] !== false;
                  const notasCarpeta = notasFiltradas.filter(nota => nota.carpetaId === carpeta.id);
                  return <View key={carpeta.id} className={`study-tree-row${idDestinoArrastre === carpeta.id ? ' is-target' : ''}${idArrastrado === carpeta.id ? ' is-moving' : ''}`} onMouseEnter={() => soltarEnFila('carpeta', carpeta, carpeta.id)} style={{ gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 3, borderRadius: 6, backgroundColor: idDestinoArrastre === carpeta.id ? T.accent + '25' : T.panel }}>
                      <View onMouseDown={iniciarArrastre('carpeta', carpeta)} style={{ padding: 3, cursor: 'grab' }}><GripVertical size={10} color={T.muted} /></View>
                      <Pressable onPress={() => setCarpetasAbiertas(actual => ({ ...actual, [carpeta.id]: !abierta }))} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6 }}><ChevronDown size={10} color={T.muted} style={{ transform: [{ rotate: abierta ? '0deg' : '-90deg' }] }} /><Folder size={11} color={T.accent} />{carpetaEditandoId === carpeta.id ? <TextInput autoFocus value={borradorCarpeta} onChangeText={setBorradorCarpeta} maxLength={40} onSubmitEditing={() => guardarNombreCarpeta(carpeta)} onBlur={() => { if (carpetaEditandoId === carpeta.id) guardarNombreCarpeta(carpeta); }} style={{ flex: 1, color: T.text, fontSize: 10, padding: 2 }} /> : <Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 10, fontWeight: '700' }}>{carpeta.nombre}</Text>}<Text style={{ color: T.muted, fontSize: 10 }}>{notasCarpeta.length}</Text></Pressable>
                      <Pressable onPress={() => { setCarpetaEditandoId(carpeta.id); setBorradorCarpeta(carpeta.nombre); setErrorCarpeta(''); }} accessibilityLabel={`Renombrar ${carpeta.nombre}`} style={{ padding: 3 }}><Pencil size={9} color={T.muted} /></Pressable>
                      <Pressable onPress={() => eliminarCarpeta(carpeta)} accessibilityLabel={`Eliminar carpeta ${carpeta.nombre}; conserva sus notas`} style={{ padding: 3 }}><X size={10} color={T.muted} /></Pressable>
                    </View>
                    {abierta && notasCarpeta.map(nota => filaNota(nota, carpeta.id))}
                    {carpetaEditandoId === carpeta.id && errorCarpeta ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10, paddingLeft: 8 }}>{errorCarpeta}</Text> : null}
                  </View>;
                })}
                {!notasFiltradas.length && <Text style={{ color: T.muted, fontSize: 10, padding: 5 }}>{consulta ? 'No hay notas que coincidan.' : 'Crea una nota o carpeta para empezar.'}</Text>}
              </>}
              {mostrarPapelera && notasEliminadasContexto.filter(nota => String(nota.titulo || '').toLocaleLowerCase('es').includes(consulta)).map(nota => <View key={nota.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 6, borderRadius: 7, backgroundColor: T.panel }}><Archive size={10} color={T.muted} /><Pressable onPress={() => setNotaId(nota.id)} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>{nota.titulo}</Text><Text style={{ color: T.muted, fontSize: 10 }}>Eliminada {nota.eliminadaEn ? new Date(nota.eliminadaEn).toLocaleDateString('es-CO') : ''}</Text></Pressable><Pressable onPress={() => restaurarNota(nota)} accessibilityLabel={`Restaurar ${nota.titulo}`} style={{ padding: 4 }}><ArchiveRestore size={11} color={T.accent2} /></Pressable><Pressable onPress={() => onEliminarNotaPermanente(proyecto.id, nota)} accessibilityLabel={`Eliminar permanentemente ${nota.titulo}`} style={{ padding: 4 }}><Trash2 size={10} color={T.danger} /></Pressable></View>)}
            </ScrollView>
          </View>
          <Pressable onPress={() => setMostrarPapelera(actual => !actual)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderTopWidth: 1, borderColor: T.line, padding: 6 }}><Archive size={11} color={mostrarPapelera ? T.accent : T.muted} /><Text style={{ flex: 1, color: mostrarPapelera ? T.accent : T.muted, fontSize: 10, fontWeight: '700' }}>{mostrarPapelera ? 'Volver a apuntes' : 'Papelera'}</Text><Text style={{ color: T.muted, fontSize: 10 }}>{notasEliminadasContexto.length}</Text></Pressable>
        </View>
        <View style={{ flex: 1, minWidth: 0, minHeight: 450, gap: 6 }}>
          {mostrarPapelera ? notaPapeleraActiva ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: T.panel2, borderRadius: 8 }}><Archive size={18} color={T.muted} /><Text style={{ color: T.text, fontSize: 11, fontWeight: '700' }}>{notaPapeleraActiva.titulo}</Text><Text style={{ color: T.muted, fontSize: 10 }}>Esta nota está en la papelera.</Text><View style={{ flexDirection: 'row', gap: 6 }}><Pressable onPress={() => restaurarNota(notaPapeleraActiva)} style={{ padding: 8, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10 }}>Restaurar</Text></Pressable><Pressable onPress={() => onEliminarNotaPermanente(proyecto.id, notaPapeleraActiva)} style={{ padding: 8, borderRadius: 7, backgroundColor: T.danger + '22' }}><Text style={{ color: T.danger, fontSize: 10 }}>Eliminar definitivamente</Text></Pressable></View></View> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.panel2, borderRadius: 8 }}><Text style={{ color: T.muted, fontSize: 10 }}>Selecciona una nota eliminada para restaurarla o borrarla definitivamente.</Text></View>
            : notaActiva ? <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><TextInput value={tituloBorrador} maxLength={80} onChangeText={titulo => { setTituloBorrador(titulo); setErrorNota(''); }} onBlur={guardarTitulo} onSubmitEditing={guardarTitulo} placeholder="Nombre de nota" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800', padding: 8, borderRadius: 8, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line }} /><Text style={{ color: String(estadoGuardado || '').toLowerCase().includes('error') ? T.danger : T.muted, fontSize: 10 }}>{String(estadoGuardado || '').toLowerCase().includes('error') ? 'Error al guardar' : String(estadoGuardado || '').toLowerCase().includes('guardando') ? 'Guardando…' : 'Guardado'}</Text></View>
              {errorNota ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{errorNota}</Text> : null}
              <Pressable onPress={() => setMostrarVinculos(actual => !actual)} accessibilityRole="button" accessibilityState={{ expanded: mostrarVinculos }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 7, backgroundColor: T.panel2 }}><Link2 size={11} color={T.accent} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '700', flex: 1 }}>Vínculos · {(notaActiva.referencias || []).length}</Text><ChevronDown size={10} color={T.muted} style={{ transform: [{ rotate: mostrarVinculos ? '180deg' : '0deg' }] }} /></Pressable>
              {mostrarVinculos && <View style={{ gap: 5, padding: 7, borderRadius: 8, backgroundColor: T.panel2 }}>
                <Text style={{ color: T.muted, fontSize: 10 }}>Bloques del proyecto</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>{bloques.map(bloque => { const activo = (notaActiva.referencias || []).some(ref => ref.tipo === 'bloque' && ref.id === bloque.id); return <Pressable key={bloque.id} onPress={() => alternarReferencia('bloque', bloque.id)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: activo ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: activo ? T.accent : T.line }}><Text style={{ color: activo ? T.accent : T.text, fontSize: 10 }}>{bloque.titulo || bloque.fecha}</Text></Pressable>; })}{!bloques.length && <Text style={{ color: T.muted, fontSize: 10 }}>Todavía no hay bloques.</Text>}</ScrollView>
                <Text style={{ color: T.muted, fontSize: 10 }}>Sesiones registradas</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>{sesiones.map(sesion => { const activo = (notaActiva.referencias || []).some(ref => ref.tipo === 'sesion' && ref.id === sesion.id); return <Pressable key={sesion.id} onPress={() => alternarReferencia('sesion', sesion.id)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 6, backgroundColor: activo ? T.accent2 + '25' : T.panel, borderWidth: 1, borderColor: activo ? T.accent2 : T.line }}><Text style={{ color: activo ? T.accent2 : T.text, fontSize: 10 }}>{sesion.fecha} · {formatearAcumulado(Number(sesion.segundos) || 0)}</Text></Pressable>; })}{!sesiones.length && <Text style={{ color: T.muted, fontSize: 10 }}>Todavía no hay sesiones.</Text>}</ScrollView>
                {(notaActiva.referencias || []).length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{notaActiva.referencias.map(ref => <View key={`${ref.tipo}-${ref.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, backgroundColor: T.panel }}><Text style={{ color: T.muted, fontSize: 10 }}>{ref.tipo === 'bloque' ? 'Bloque' : 'Sesión'}: {etiquetaReferencia(ref)}</Text><Pressable onPress={() => alternarReferencia(ref.tipo, ref.id)}><X size={8} color={T.muted} /></Pressable></View>)}</View>}
              </View>}
              <EditorNotas notaId={notaActiva.id} titulo={notaActiva.titulo || 'Apuntes'} valor={contenidosNotas[notaActiva.id] || ''} esHtml onChange={html => onCambiarContenido(notaActiva.id, html)} colorHoja={notaActiva.colorHoja || 'blanco'} onColorHojaChange={colorHoja => cambiarNota({ colorHoja })} T={T} ancho={ancho} compacto={compacto} />
            </> : <View style={{ flex: 1, minHeight: 260, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Crea una nota con nombre para este proyecto.</Text></View>}
        </View>
      </View>
      {mostrarFormularioCarpeta && !mostrarPapelera && <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 6, padding: 7, borderRadius: 8, backgroundColor: T.panel2 }}><TextInput value={nombreCarpeta} onChangeText={nombre => { setNombreCarpeta(nombre); setErrorCarpeta(''); }} maxLength={40} onSubmitEditing={crearCarpeta} placeholder="Nombre de carpeta" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 10, padding: 7, borderRadius: 6, borderWidth: 1, borderColor: T.line }} /><Pressable onPress={crearCarpeta} style={{ paddingHorizontal: 9, justifyContent: 'center', borderRadius: 6, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Crear</Text></Pressable>{errorCarpeta ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{errorCarpeta}</Text> : null}</View>}
      {creandoNota && !mostrarPapelera && <View style={{ gap: 6, padding: 8, borderRadius: 8, backgroundColor: T.panel2 }}><TextInput value={tituloNuevaNota} onChangeText={titulo => { setTituloNuevaNota(titulo); setErrorNota(''); }} onSubmitEditing={guardarNuevaNota} maxLength={80} placeholder="Nombre de la nota" placeholderTextColor={T.muted} style={{ color: T.text, fontSize: 10, padding: 8, borderRadius: 7, borderWidth: 1, borderColor: T.line }} /><Text style={{ color: T.muted, fontSize: 10, fontWeight: '700' }}>Plantilla</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 5 }}>{PLANTILLAS_NOTA.map(plantilla => <Pressable key={plantilla.id} onPress={() => setPlantillaNuevaNota(plantilla.id)} style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, backgroundColor: plantillaNuevaNota === plantilla.id ? T.accent + '25' : T.panel, borderWidth: 1, borderColor: plantillaNuevaNota === plantilla.id ? T.accent : T.line }}><Text style={{ color: plantillaNuevaNota === plantilla.id ? T.accent : T.muted, fontSize: 10 }}>{plantilla.titulo}</Text></Pressable>)}</ScrollView>{errorNota ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{errorNota}</Text> : null}<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6 }}><Pressable onPress={() => setCreandoNota(false)} style={{ paddingHorizontal: 9, paddingVertical: 7 }}><Text style={{ color: T.muted, fontSize: 10 }}>Cancelar</Text></Pressable><Pressable onPress={guardarNuevaNota} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Crear nota</Text></Pressable></View></View>}
    </View>
  </View>;
}
