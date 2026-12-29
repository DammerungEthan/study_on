import { tr, locale } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Archive, ArchiveRestore, BookOpen, ChevronDown, ChevronLeft, Folder, FolderPlus, GripVertical, Layers3, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { EditorNotas } from './EditorNotas';
import { estiloPestana } from './ElementosBase';
import { esNotaHtml } from '../datos/formatoNotas';
import { plegar } from '../datos/busquedaNotas';
import { PLANTILLAS_NOTA } from '../datos/plantillasNota';
import { LIMITE_TEXTO_PREGUNTA, LIMITE_TEXTO_RESPUESTA } from '../datos/repasoEstudio';

const creada = nota => Number(nota.creadoEn) || 0;
const editada = nota => Number(nota.actualizadoEn) || creada(nota);
const ordenar = (lista, orden) => orden === 'manual' ? lista : [...lista].sort((a, b) => orden === 'recientes' ? editada(b) - editada(a)
  : orden === 'antiguas' ? creada(a) - creada(b)
    : String(a.titulo || a.nombre || '').localeCompare(String(b.titulo || b.nombre || ''), locale));

// Las fórmulas se copian como $latex$, que es lo que entienden las tarjetas.
const textoDeSeleccion = seleccion => {
  if (!seleccion.rangeCount) return '';
  const copia = document.createElement('div');
  copia.appendChild(seleccion.getRangeAt(0).cloneContents());
  copia.querySelectorAll('.formula-matematica').forEach(formula => formula.replaceWith(` $${formula.getAttribute('data-latex') || ''}$ `));
  copia.querySelectorAll('br,p,div,li,h1,h2,h3,tr').forEach(bloque => bloque.append('\n'));
  return copia.textContent.replace(/[ \t]*\n\s*/g, '\n');
};

function Dialogo({ T, compacto, titulo, onCerrar, conservar, children }) {
  return <Modal transparent animationType="fade" visible onRequestClose={onCerrar}>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009', padding: 18 }}>
      <Pressable accessible={false} onPress={conservar ? undefined : onCerrar} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      <View style={{ width: compacto ? '100%' : 440, maxWidth: 440, maxHeight: '90%', padding: 18, gap: 10, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text accessibilityRole="header" style={{ flex: 1, color: T.text, fontSize: 15, fontWeight: '800' }}>{titulo}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Cerrar')} onPress={onCerrar} style={{ padding: 5 }}><X size={15} color={T.muted} /></Pressable>
        </View>
        {children}
      </View>
    </View>
  </Modal>;
}

const Opcion = ({ T, activa, texto, onPress }) => <Pressable accessibilityRole="button" aria-selected={activa} dataSet={{ studyPlainButton: true }} onPress={onPress}
  style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: activa ? T.accent : T.line, backgroundColor: activa ? T.accent + '25' : 'transparent' }}>
  <Text numberOfLines={1} style={{ color: activa ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
</Pressable>;

// La misma pantalla sirve para materias (carpetas editables) y proyectos (bloques fijos).
export function PantallaApuntes({
  T, compacto, ancho, titulo, subtitulo, onVolver,
  notas, papelera, grupos, carpetas, campo, orden = 'manual', notaId, crearAlEntrar, onCrearConsumido,
  contenidoDe, onSeleccionar, onOrden, onCrearNota, onTitulo, onContenido, onCambiarNota, onMover,
  onPapelera, onRestaurar, onEliminarPermanente, onCrearTarjeta,
  onCrearCarpeta, onRenombrarCarpeta, onEliminarCarpeta, onOrdenarCarpetas
}) {
  const [filtro, setFiltro] = useState('');
  const [verPapelera, setVerPapelera] = useState(false);
  const [plegados, setPlegados] = useState({});
  const [carpetaEditada, setCarpetaEditada] = useState(null);
  const [borradorTitulo, setBorradorTitulo] = useState('');
  const [error, setError] = useState('');
  const [nueva, setNueva] = useState(null);
  const [tarjeta, setTarjeta] = useState(null);
  const [eligiendoGrupo, setEligiendoGrupo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [arrastre, setArrastre] = useState(null);
  const arrastreRef = useRef(null);
  const suprimirClicRef = useRef(false);
  const soltarRef = useRef(null);

  const nota = notas.find(item => item.id === notaId) || null;
  const grupoDe = item => grupos.some(grupo => grupo.id === item[campo]) ? item[campo] : null;
  const nombreGrupo = idGrupo => grupos.find(grupo => grupo.id === idGrupo)?.nombre || (carpetas ? tr('Sin carpeta') : tr('General'));
  const opcionesGrupo = [{ id: null, nombre: nombreGrupo(null) }, ...grupos];
  const buscado = plegar(filtro.trim());
  const visibles = ordenar(notas, orden).filter(item => !buscado || plegar(item.titulo).includes(buscado));
  const gruposOrdenados = carpetas ? ordenar(grupos, orden) : grupos;

  useEffect(() => { setBorradorTitulo(nota?.titulo || ''); setError(''); setEligiendoGrupo(false); setAviso(''); }, [nota?.id]);
  const abrirNueva = (grupoId = nota ? grupoDe(nota) : null) => {
    let numero = notas.length + 1;
    while (notas.some(item => item.titulo === tr('Nota {0}', numero))) numero += 1;
    setNueva({ titulo: tr('Nota {0}', numero), grupoId, plantilla: 'vacia', error: '' });
  };
  useEffect(() => {
    if (!crearAlEntrar) return;
    abrirNueva(crearAlEntrar.grupoId || null);
    onCrearConsumido?.();
  }, [crearAlEntrar]);

  soltarRef.current = () => {
    const actual = arrastreRef.current;
    arrastreRef.current = null;
    setArrastre(null);
    if (!actual?.movido) return;
    suprimirClicRef.current = true;
    setTimeout(() => { suprimirClicRef.current = false; }, 0);
    const destino = actual.destino;
    if (!destino) return;
    if (actual.tipo === 'carpeta') { if (destino.tipo === 'carpeta' && destino.id !== actual.id) onOrdenarCarpetas(actual.id, destino.id); return; }
    const fallo = destino.tipo === 'nota' ? onMover(actual.id, destino.grupoId, destino.id) : onMover(actual.id, destino.id, null);
    setError(fallo || '');
  };
  useEffect(() => {
    const mover = evento => {
      const actual = arrastreRef.current;
      if (!actual || actual.movido || Math.abs(evento.clientX - actual.x) + Math.abs(evento.clientY - actual.y) <= 6) return;
      actual.movido = true;
      setArrastre({ id: actual.id, destino: actual.destino });
    };
    const soltar = () => soltarRef.current?.();
    window.addEventListener('mousemove', mover);
    window.addEventListener('mouseup', soltar);
    return () => { window.removeEventListener('mousemove', mover); window.removeEventListener('mouseup', soltar); };
  }, []);
  const agarrar = (tipo, idElemento) => evento => {
    if (evento.button !== 0) return;
    evento.preventDefault?.();
    arrastreRef.current = { tipo, id: idElemento, x: evento.clientX, y: evento.clientY, movido: false, destino: null };
  };
  const apuntar = destino => ({
    onMouseEnter: () => {
      const actual = arrastreRef.current;
      if (!actual || actual.id === destino.id) return;
      actual.destino = destino;
      if (actual.movido) setArrastre({ id: actual.id, destino });
    }
  });
  const esDestino = (tipo, idElemento) => arrastre?.destino?.tipo === tipo && arrastre.destino.id === idElemento;
  const clic = accion => () => { if (!suprimirClicRef.current) accion(); };

  const fila = (item, grupoId) => <Pressable key={item.id} accessibilityRole="button" aria-current={item.id === nota?.id ? 'true' : undefined}
    dataSet={{ studyTreeRow: 'true', studySelected: item.id === nota?.id ? 'true' : 'false', studyTreeTarget: esDestino('nota', item.id) ? 'true' : undefined, studyTreeMoving: arrastre?.id === item.id ? 'true' : undefined }}
    {...apuntar({ tipo: 'nota', id: item.id, grupoId })} onPress={clic(() => { setVerPapelera(false); onSeleccionar(item.id); })}
    style={{ marginLeft: grupoId ? 18 : 0, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 8, borderWidth: 1, borderColor: esDestino('nota', item.id) ? T.accent : 'transparent', backgroundColor: item.id === nota?.id ? T.accent + '25' : 'transparent' }}>
    <View onMouseDown={agarrar('nota', item.id)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View>
    <BookOpen size={12} color={T.muted} />
    <Text numberOfLines={2} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: item.id === nota?.id ? '800' : '600' }}>{item.titulo || tr('Sin título')}</Text>
  </Pressable>;

  const guardarNombreCarpeta = () => {
    if (!carpetaEditada) return;
    const fallo = onRenombrarCarpeta(carpetaEditada.id, carpetaEditada.nombre);
    if (fallo) { setCarpetaEditada({ ...carpetaEditada, error: fallo }); return; }
    setCarpetaEditada(null);
  };
  const crearCarpeta = () => {
    const carpeta = onCrearCarpeta();
    if (carpeta) setCarpetaEditada({ id: carpeta.id, nombre: carpeta.nombre, error: '' });
  };

  // El lector de pantalla no debe leer «Carpeta 1 0».
  const conCantidad = (nombre, cantidad) => `${nombre}, ${cantidad === 1 ? tr('1 nota') : tr('{0} notas', cantidad)}`;
  const cabeceraGrupo = (grupo, cantidad, abierto) => <View key={`cabecera-${grupo.id}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
    {carpetaEditada?.id === grupo.id ? <TextInput autoFocus selectTextOnFocus value={carpetaEditada.nombre} maxLength={40}
      onChangeText={nombre => setCarpetaEditada({ ...carpetaEditada, nombre, error: '' })} onSubmitEditing={guardarNombreCarpeta} onBlur={guardarNombreCarpeta}
      onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setCarpetaEditada(null); }}
      accessibilityLabel={tr('Nombre de la carpeta')} style={{ flex: 1, minWidth: 0, minHeight: 30, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 12 }} />
      : <Pressable accessibilityRole="button" accessibilityLabel={conCantidad(grupo.nombre, cantidad)} aria-expanded={abierto} {...apuntar({ tipo: carpetas ? 'carpeta' : 'bloque', id: grupo.id })}
        onPress={clic(() => setPlegados(actual => ({ ...actual, [grupo.id]: abierto })))}
        style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 7, paddingVertical: 7, borderRadius: 8, backgroundColor: arrastre?.destino?.id === grupo.id ? T.accent + '20' : 'transparent' }}>
        {carpetas && <View onMouseDown={agarrar('carpeta', grupo.id)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View>}
        <ChevronDown size={12} color={T.muted} style={{ transform: [{ rotate: abierto ? '0deg' : '-90deg' }] }} />
        <Folder size={13} color={T.accent} />
        <Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '700' }}>{grupo.nombre}</Text>
        <Text style={{ color: T.muted, fontSize: 12 }}>{cantidad}</Text>
      </Pressable>}
    <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => abrirNueva(grupo.id)} accessibilityLabel={tr('Crear nota en {0}', grupo.nombre)} style={{ padding: 6 }}><Plus size={12} color={T.accent} /></Pressable>
    {carpetas && <>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setCarpetaEditada({ id: grupo.id, nombre: grupo.nombre, error: '' })} accessibilityLabel={tr('Renombrar carpeta {0}', grupo.nombre)} style={{ padding: 6 }}><Pencil size={11} color={T.muted} /></Pressable>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarCarpeta(grupo.id)} accessibilityLabel={tr('Eliminar carpeta {0}', grupo.nombre)} style={{ padding: 6 }}><X size={11} color={T.muted} /></Pressable>
    </>}
  </View>;

  const confirmarNueva = () => {
    const fallo = onCrearNota(nueva.titulo, nueva.grupoId, PLANTILLAS_NOTA.find(item => item.id === nueva.plantilla)?.html || '');
    if (fallo) { setNueva({ ...nueva, error: fallo }); return; }
    setVerPapelera(false);
    setFiltro('');
    setNueva(null);
  };
  const guardarTarjeta = async () => {
    if (tarjeta.guardando) return;
    setTarjeta({ ...tarjeta, guardando: true, error: '' });
    try {
      const mazo = await onCrearTarjeta({ notaId: nota.id, pregunta: tarjeta.pregunta, respuesta: tarjeta.respuesta });
      setTarjeta(null);
      setAviso(tr('Tarjeta guardada en el mazo “{0}”.', mazo));
    } catch (fallo) {
      setTarjeta(actual => actual && ({ ...actual, guardando: false, error: fallo?.message || tr('No se guardó el cambio. Comprueba los datos y actualiza el mazo.') }));
    }
  };
  const cambiarTitulo = texto => {
    setBorradorTitulo(texto);
    setError(onTitulo(nota.id, texto) || '');
  };

  // Al pulsar el botón se pierde la selección: se recoge antes, en mousedown.
  const seleccionRef = useRef('');
  const recogerSeleccion = evento => {
    evento?.preventDefault?.();
    const seleccion = window.getSelection();
    const origen = seleccion?.anchorNode;
    const elemento = origen?.nodeType === 1 ? origen : origen?.parentElement;
    seleccionRef.current = elemento?.closest('[contenteditable="true"]') ? textoDeSeleccion(seleccion) : '';
  };
  const nuevaTarjeta = () => {
    setAviso('');
    setTarjeta({ pregunta: '', respuesta: seleccionRef.current.trim().slice(0, LIMITE_TEXTO_RESPUESTA), error: '' });
  };

  const estiloCampo = { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 13 };
  const etiquetaCampo = { color: T.muted, fontSize: 12, fontWeight: '700' };
  const botonPrincipal = (texto, onPress, desactivado) => <Pressable accessibilityRole="button" disabled={desactivado} onPress={onPress} style={{ alignSelf: 'flex-end', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 8, backgroundColor: T.accent, opacity: desactivado ? 0.6 : 1 }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{texto}</Text></Pressable>;

  return <View style={{ flex: 1, padding: compacto ? 7 : 12, paddingTop: 6, flexDirection: compacto ? 'column' : 'row', gap: 8 }}>
    <View style={{ width: compacto ? '100%' : 240, height: compacto ? 360 : undefined, borderRightWidth: compacto ? 0 : 1, borderBottomWidth: compacto ? 1 : 0, borderColor: T.line, paddingRight: compacto ? 0 : 8, gap: 6 }}>
      {onVolver ? <Pressable onPress={onVolver} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}><ChevronLeft size={14} color={T.accent} /><Text style={{ color: T.accentText, fontWeight: '700', fontSize: 12 }}>{tr('Atrás')}</Text></Pressable> : null}
      <View><Text numberOfLines={2} style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>{titulo}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{subtitulo}</Text></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderColor: T.line, paddingTop: 8 }}>
        <Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Apuntes')}</Text>
        {carpetas && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={crearCarpeta} accessibilityLabel={tr('Crear carpeta')} style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' }}><FolderPlus size={14} color={T.accent} /></Pressable>}
        <Pressable dataSet={{ studyPlainButton: true }} onPress={() => abrirNueva()} accessibilityRole="button" accessibilityLabel={tr('Crear nota')} style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent }}><Plus size={14} color={T.onAccent} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{[['manual', tr('Manual')], ['recientes', tr('Recientes')], ['antiguas', tr('Antiguas')], ['az', 'A–Z']].map(([valor, texto]) => <Pressable accessibilityRole="tab" aria-selected={orden === valor} dataSet={{ studyPlainButton: true }} key={valor} onPress={() => onOrden(valor)} style={[estiloPestana(T, orden === valor), { paddingHorizontal: 2 }]}><Text style={{ color: orden === valor ? T.text : T.muted, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>)}</View>
      {notas.length > 5 && <TextInput value={filtro} onChangeText={setFiltro} accessibilityLabel={tr('Filtrar notas por título')} placeholder={tr('Filtrar por título')} placeholderTextColor={T.muted} style={[estiloCampo, { minHeight: 30, paddingVertical: 4, fontSize: 12, backgroundColor: T.panel2 }]} />}
      {carpetaEditada?.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{carpetaEditada.error}</Text> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 3 }} showsVerticalScrollIndicator>
        <View {...apuntar({ tipo: 'bloque', id: null })} style={{ gap: 3 }}>
          {!carpetas && <Text style={{ color: T.muted, fontSize: 12, fontWeight: '800', paddingHorizontal: 7, paddingTop: 3 }}>{tr('General')}</Text>}
          {visibles.filter(item => !grupoDe(item)).map(item => fila(item, null))}
        </View>
        {gruposOrdenados.map(grupo => {
          const dentro = visibles.filter(item => grupoDe(item) === grupo.id);
          const abierto = Boolean(buscado) || !plegados[grupo.id];
          return <View key={grupo.id} style={{ gap: 3 }}>{cabeceraGrupo(grupo, dentro.length, abierto)}{abierto && dentro.map(item => fila(item, grupo.id))}</View>;
        })}
        {arrastre && carpetas && <View {...apuntar({ tipo: 'bloque', id: null })} style={{ padding: 8, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: T.line }}><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Soltar aquí para sacar de la carpeta')}</Text></View>}
        {!notas.length && <Text style={{ color: T.muted, fontSize: 12, padding: 5 }}>{tr('Todavía no hay notas en este espacio.')}</Text>}
        {Boolean(buscado) && notas.length > 0 && !visibles.length && <Text style={{ color: T.muted, fontSize: 12, padding: 5 }}>{tr('Sin coincidencias.')}</Text>}
      </ScrollView>
      <Pressable onPress={() => setVerPapelera(actual => !actual)} accessibilityRole="button" accessibilityLabel={conCantidad(tr('Papelera'), papelera.length)} aria-expanded={verPapelera} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, borderTopWidth: 1, borderColor: T.line }}>
        <Archive size={12} color={verPapelera ? T.accent : T.muted} />
        <Text style={{ flex: 1, color: verPapelera ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Papelera')}</Text>
        <Text style={{ color: T.muted, fontSize: 12 }}>{papelera.length}</Text>
      </Pressable>
    </View>

    {verPapelera ? <ScrollView style={{ flex: 1, minWidth: 0 }} contentContainerStyle={{ gap: 4 }}>
      <Text accessibilityRole="header" style={{ color: T.text, fontSize: 15, fontWeight: '800', paddingVertical: 6 }}>{tr('Papelera')}</Text>
      {!papelera.length && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('La papelera está vacía.')}</Text>}
      {[...papelera].sort((a, b) => (Number(b.eliminadaEn) || 0) - (Number(a.eliminadaEn) || 0)).map(item => <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: T.line }}>
        <Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 13 }}>{item.titulo || tr('Sin título')}</Text>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setError(onRestaurar(item) || '')} accessibilityLabel={tr('Restaurar {0}', item.titulo)} style={{ padding: 7 }}><ArchiveRestore size={14} color={T.accent} /></Pressable>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarPermanente(item)} accessibilityLabel={tr('Eliminar permanentemente {0}', item.titulo)} style={{ padding: 7 }}><Trash2 size={14} color={T.danger} /></Pressable>
      </View>)}
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    </ScrollView> : nota ? <View style={{ flex: 1, minWidth: 0, minHeight: compacto ? 520 : 420, gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={borradorTitulo} onChangeText={cambiarTitulo} onBlur={() => { if (error) { setBorradorTitulo(nota.titulo || ''); setError(''); } }} maxLength={80} accessibilityLabel={tr('Título de la nota')} placeholder={tr('Título de la nota')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 0, color: T.text, fontSize: 18, fontWeight: '800', backgroundColor: 'transparent', paddingHorizontal: 2, paddingVertical: 6 }} />
        {grupos.length > 0 && <Pressable accessibilityRole="button" aria-expanded={eligiendoGrupo} accessibilityLabel={tr('Mover la nota')} dataSet={{ studyPlainButton: true }} onPress={() => setEligiendoGrupo(actual => !actual)} style={{ maxWidth: 190, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: T.line }}>
          <Folder size={12} color={T.accent} /><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700', flexShrink: 1 }}>{nombreGrupo(grupoDe(nota))}</Text><ChevronDown size={11} color={T.muted} />
        </Pressable>}
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Crear tarjeta con la selección')} title={tr('Crear tarjeta con la selección')} dataSet={{ studyPlainButton: true }} onMouseDown={recogerSeleccion} onPress={nuevaTarjeta} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: T.line }}>
          <Layers3 size={12} color={T.accent} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Crear tarjeta')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onPapelera(nota)} accessibilityLabel={tr('Mover {0} a papelera', nota.titulo)} style={{ padding: 7 }}><Trash2 size={15} color={T.danger} /></Pressable>
      </View>
      {eligiendoGrupo && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{opcionesGrupo.map(opcion => <Opcion key={opcion.id || 'general'} T={T} texto={opcion.nombre} activa={grupoDe(nota) === opcion.id} onPress={() => { setError(onMover(nota.id, opcion.id, null) || ''); setEligiendoGrupo(false); }} />)}</View>}
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
      {aviso ? <Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12 }}>{aviso}</Text> : null}
      <EditorNotas key={nota.id} notaId={nota.id} titulo={nota.titulo} valor={contenidoDe(nota)} esHtml={campo === 'bloqueId' || esNotaHtml({ ...nota, contenido: contenidoDe(nota) })} onChange={html => onContenido(nota.id, html)}
        colorHoja={nota.colorHoja || 'blanco'} onColorHojaChange={colorHoja => onCambiarNota(nota.id, { colorHoja })}
        colorTexto={nota.colorTexto || '#202838'} onColorTextoChange={colorTexto => onCambiarNota(nota.id, { colorTexto })}
        T={T} ancho={ancho - (compacto ? 20 : 300)} compacto={compacto} />
    </View> : <View style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 8 }}><BookOpen size={20} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Selecciona una nota o crea una nueva.')}</Text></View>}

    {nueva && <Dialogo T={T} compacto={compacto} titulo={tr('Nueva nota')} onCerrar={() => setNueva(null)}>
      <Text style={etiquetaCampo}>{tr('Título de la nota')}</Text>
      <TextInput autoFocus selectTextOnFocus value={nueva.titulo} onChangeText={texto => setNueva({ ...nueva, titulo: texto, error: '' })} onSubmitEditing={confirmarNueva} maxLength={80} accessibilityLabel={tr('Título de la nota')} style={estiloCampo} />
      <Text style={etiquetaCampo}>{tr('Plantilla')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{PLANTILLAS_NOTA.map(plantilla => <Opcion key={plantilla.id} T={T} texto={plantilla.titulo} activa={nueva.plantilla === plantilla.id} onPress={() => setNueva({ ...nueva, plantilla: plantilla.id })} />)}</View>
      {grupos.length > 0 && <><Text style={etiquetaCampo}>{carpetas ? tr('Carpeta') : tr('Bloque')}</Text>
        <ScrollView style={{ maxHeight: 140 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{opcionesGrupo.map(opcion => <Opcion key={opcion.id || 'general'} T={T} texto={opcion.nombre} activa={nueva.grupoId === opcion.id} onPress={() => setNueva({ ...nueva, grupoId: opcion.id, error: '' })} />)}</ScrollView></>}
      {nueva.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{nueva.error}</Text> : null}
      {botonPrincipal(tr('Crear nota'), confirmarNueva)}
    </Dialogo>}

    {tarjeta && <Dialogo T={T} compacto={compacto} titulo={tr('Nueva tarjeta')} conservar={Boolean(tarjeta.pregunta)} onCerrar={() => setTarjeta(null)}>
      <Text style={etiquetaCampo}>{tr('Pregunta')}</Text>
      <TextInput autoFocus multiline value={tarjeta.pregunta} maxLength={LIMITE_TEXTO_PREGUNTA} onChangeText={pregunta => setTarjeta({ ...tarjeta, pregunta, error: '' })} accessibilityLabel={tr('Pregunta')} placeholder={tr('¿Qué quieres recordar de este apunte?')} placeholderTextColor={T.muted} style={[estiloCampo, { minHeight: 70 }]} />
      <Text style={etiquetaCampo}>{tr('Respuesta')}</Text>
      <TextInput multiline value={tarjeta.respuesta} maxLength={LIMITE_TEXTO_RESPUESTA} onChangeText={respuesta => setTarjeta({ ...tarjeta, respuesta, error: '' })} accessibilityLabel={tr('Respuesta')} placeholder={tr('Si seleccionas texto en el apunte, aparecerá aquí.')} placeholderTextColor={T.muted} style={[estiloCampo, { minHeight: 90 }]} />
      {tarjeta.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{tarjeta.error}</Text> : null}
      {botonPrincipal(tr('Guardar tarjeta'), guardarTarjeta, tarjeta.guardando)}
    </Dialogo>}
  </View>;
}
