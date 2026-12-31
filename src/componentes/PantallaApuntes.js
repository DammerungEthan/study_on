import { tr, locale } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { PanelEstudioActivo } from './PanelEstudioActivo';
import { BotonAccion } from './ElementosBase';
import { Archive, ArchiveRestore, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, Folder, FolderPlus, GripVertical, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { EditorNotas } from './EditorNotas';
import { esNotaHtml } from '../datos/formatoNotas';
import { plegar } from '../datos/busquedaNotas';
import { BotonDialogo, Dialogo, estiloCampo as campoDialogo, PieDialogo } from './Dialogo';
import { Divisor } from './Divisor';
import { PLANTILLAS_NOTA } from '../datos/plantillasNota';
import { curva } from '../datos/curva';

const creada = nota => Number(nota.creadoEn) || 0;
const editada = nota => Number(nota.actualizadoEn) || creada(nota);
const ordenar = (lista, orden) => orden === 'manual' ? lista : [...lista].sort((a, b) => orden === 'recientes' ? editada(b) - editada(a)
  : orden === 'antiguas' ? creada(a) - creada(b)
    : String(a.titulo || a.nombre || '').localeCompare(String(b.titulo || b.nombre || ''), locale));

export const Opcion = ({ T, activa, texto, onPress }) => <Pressable accessibilityRole="button" aria-selected={activa} dataSet={{ studyPlainButton: true, studyChoice: true }} onPress={onPress}
  style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: curva(8), borderWidth: 1, borderColor: activa ? T.accent : T.line, backgroundColor: activa ? T.accent + '25' : 'transparent' }}>
  <Text numberOfLines={1} style={{ color: activa ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
</Pressable>;

// La misma pantalla sirve para materias y proyectos: carpetas editables y, en proyectos, también bloques.
export function PantallaApuntes({
  T, compacto, ancho, anchos, titulo, subtitulo, onVolver,
  notas, papelera, grupos, grupoDe, carpetas, notasHtml, orden = 'manual', notaId, crearAlEntrar, onCrearConsumido,
  contenidoDe, versionContenidos = 0, onSeleccionar, onOrden, onCrearNota, onTitulo, onContenido, onCambiarNota, onMover,
  onPapelera, onRestaurar, onEliminarPermanente, onCrearTarjeta, mazosTarjeta = [], preguntasTarjeta, historialTarjeta, C,
  onCrearCarpeta, onRenombrarCarpeta, onEliminarCarpeta, onOrdenarCarpetas,
  // Dentro de Universidad la columna lleva accesos propios y la derecha puede mostrar otra vista.
  accesos, panel, vista
}) {
  const [filtro, setFiltro] = useState('');
  const [verPapelera, setVerPapelera] = useState(false);
  const [plegados, setPlegados] = useState({});
  const [carpetaEditada, setCarpetaEditada] = useState(null);
  // Nota cuyo nombre se está cambiando en la lista.
  const [renombrando, setRenombrando] = useState(null);
  const [error, setError] = useState('');
  const [nueva, setNueva] = useState(null);
  const [tarjeta, setTarjeta] = useState(null);
  const [moviendo, setMoviendo] = useState(null);
  const [aviso, setAviso] = useState('');
  const [arrastre, setArrastre] = useState(null);
  const [menuOrden, setMenuOrden] = useState(false);
  // El menú se cierra al pulsar fuera o con Escape.
  useEffect(() => {
    if (!menuOrden) return undefined;
    const fuera = evento => { if (!evento.target.closest?.('[data-study-menu-orden]')) setMenuOrden(false); };
    const escape = evento => { if (evento.key === 'Escape') setMenuOrden(false); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', escape); };
  }, [menuOrden]);
  const arrastreRef = useRef(null);
  const suprimirClicRef = useRef(false);
  const soltarRef = useRef(null);

  const nota = notas.find(item => item.id === notaId) || null;
  useEffect(() => { setVerPapelera(false); }, [vista]);
  const conBloques = grupos.some(grupo => !grupo.carpeta);
  const nombreGrupo = idGrupo => grupos.find(grupo => grupo.id === idGrupo)?.nombre || (conBloques ? tr('General') : tr('Sin carpeta'));
  const opcionesGrupo = [{ id: null, nombre: nombreGrupo(null) }, ...grupos];
  const buscado = plegar(filtro.trim());
  const visibles = ordenar(notas, orden).filter(item => !buscado || plegar(item.titulo).includes(buscado));
  const gruposOrdenados = [...ordenar(grupos.filter(grupo => grupo.carpeta), orden), ...grupos.filter(grupo => !grupo.carpeta)];

  useEffect(() => { setError(''); setMoviendo(null); setAviso(''); }, [nota?.id]);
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

  const filaBase = (item, grupoId) => <Pressable accessibilityRole="button" aria-current={item.id === nota?.id ? 'true' : undefined}
    dataSet={{ studyTreeRow: 'true', studySelected: item.id === nota?.id ? 'true' : 'false', studyTreeTarget: esDestino('nota', item.id) ? 'true' : undefined, studyTreeMoving: arrastre?.id === item.id ? 'true' : undefined }}
    {...apuntar({ tipo: 'nota', id: item.id, grupoId })} onPress={clic(() => { setVerPapelera(false); onSeleccionar(item.id); })}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, paddingVertical: 7, borderRadius: curva(8), borderWidth: 1, borderColor: esDestino('nota', item.id) ? T.accent : 'transparent', backgroundColor: item.id === nota?.id ? T.accent + '25' : 'transparent' }}>
    <View onMouseDown={agarrar('nota', item.id)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View>
    <BookOpen size={12} color={T.muted} />
    <Text dataSet={{ studyTitulo: grupos.length > 0 ? '3' : '2' }} numberOfLines={2} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: item.id === nota?.id ? '800' : '600' }}>{item.titulo || tr('Sin título')}</Text>
  </Pressable>;

  const guardarNombreNota = () => {
    if (!renombrando) return;
    const titulo = renombrando.titulo.trim();
    const actual = notas.find(item => item.id === renombrando.id);
    if (!titulo || !actual || titulo === actual.titulo) { setRenombrando(null); return; }
    const fallo = onTitulo(renombrando.id, titulo);
    if (fallo) { setRenombrando({ ...renombrando, error: fallo }); return; }
    setRenombrando(null);
  };
  const fila = (item, grupoId) => <View key={item.id} dataSet={{ studyZona: true }} style={{ marginLeft: grupoId ? 18 : 0, gap: 3 }}>
    {renombrando?.id === item.id ? <TextInput autoFocus selectTextOnFocus value={renombrando.titulo} maxLength={80} onChangeText={titulo => setRenombrando({ id: item.id, titulo, error: '' })} onSubmitEditing={guardarNombreNota} onBlur={guardarNombreNota}
      onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setRenombrando(null); }} accessibilityLabel={tr('Título de la nota')} style={{ minHeight: 32, paddingHorizontal: 8, borderRadius: curva(8), borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 12 }} />
      : <View>
        {filaBase(item, grupoId)}
        <View dataSet={{ studyAcciones: true }} style={{ position: 'absolute', right: 4, top: 0, bottom: 0, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            <BotonAccion T={T} etiqueta={tr('Editar nombre de {0}', item.titulo)} Icono={Pencil} onPress={() => setRenombrando({ id: item.id, titulo: item.titulo || '', error: '' })} />
            {grupos.length > 0 && <BotonAccion T={T} etiqueta={tr('Mover {0}', item.titulo)} Icono={Folder} onPress={() => setMoviendo(actual => actual === item.id ? null : item.id)} />}
            <BotonAccion T={T} etiqueta={tr('Mover {0} a papelera', item.titulo)} Icono={Trash2} onPress={() => onPapelera(item)} peligro />
          </View>
        </View>
      </View>}
    {renombrando?.id === item.id && renombrando.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{renombrando.error}</Text> : null}
    {moviendo === item.id && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{opcionesGrupo.map(opcion => <Opcion key={opcion.id || 'general'} T={T} texto={opcion.nombre} activa={grupoDe(item) === opcion.id} onPress={() => { setError(onMover(item.id, opcion.id, null) || ''); setMoviendo(null); }} />)}</View>}
  </View>;

  const guardarNombreCarpeta = () => {
    if (!carpetaEditada) return;
    const fallo = onRenombrarCarpeta(carpetaEditada.id, carpetaEditada.nombre);
    if (fallo) { setCarpetaEditada({ ...carpetaEditada, error: fallo }); return; }
    setCarpetaEditada(null);
  };
  const crearCarpeta = () => {
    const carpeta = onCrearCarpeta();
    setError(carpeta?.error || '');
    if (carpeta && !carpeta.error) setCarpetaEditada({ id: carpeta.id, nombre: carpeta.nombre, error: '' });
  };

  // El lector de pantalla no debe leer «Carpeta 1 0».
  const conCantidad = (nombre, cantidad) => `${nombre}, ${cantidad === 1 ? tr('1 nota') : tr('{0} notas', cantidad)}`;
  const cabeceraGrupo = (grupo, cantidad, abierto) => <View dataSet={{ studyZona: true }} key={`cabecera-${grupo.id}`} style={{ flexDirection: 'row', alignItems: 'center' }}>
    {carpetaEditada?.id === grupo.id ? <TextInput autoFocus selectTextOnFocus value={carpetaEditada.nombre} maxLength={40}
      onChangeText={nombre => setCarpetaEditada({ ...carpetaEditada, nombre, error: '' })} onSubmitEditing={guardarNombreCarpeta} onBlur={guardarNombreCarpeta}
      onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setCarpetaEditada(null); }}
      accessibilityLabel={tr('Nombre de la carpeta')} style={{ flex: 1, minWidth: 0, minHeight: 30, paddingHorizontal: 8, borderRadius: curva(8), borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 12 }} />
      : <Pressable accessibilityRole="button" accessibilityLabel={conCantidad(grupo.nombre, cantidad)} aria-expanded={abierto} {...apuntar({ tipo: grupo.carpeta ? 'carpeta' : 'bloque', id: grupo.id })}
        onPress={clic(() => setPlegados(actual => ({ ...actual, [grupo.id]: abierto })))}
        style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 7, paddingVertical: 7, borderRadius: curva(8), backgroundColor: arrastre?.destino?.id === grupo.id ? T.accent + '20' : 'transparent' }}>
        {grupo.carpeta && <View onMouseDown={agarrar('carpeta', grupo.id)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View>}
        <ChevronDown size={12} color={T.muted} style={{ transform: [{ rotate: abierto ? '0deg' : '-90deg' }] }} />
        {grupo.carpeta ? <Folder size={13} color={T.accent} /> : <CalendarDays size={13} color={T.accent} />}
        <Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '700' }}>{grupo.nombre}{grupo.detalle ? <Text style={{ color: T.muted, fontWeight: '500' }}> · {grupo.detalle}</Text> : null}</Text>
        <Text style={{ color: T.muted, fontSize: 12 }}>{cantidad}</Text>
      </Pressable>}
    <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Crear nota en {0}', grupo.nombre)} Icono={Plus} onPress={() => abrirNueva(grupo.id)} /></View>
    {grupo.carpeta && <>
      <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Renombrar carpeta {0}', grupo.nombre)} Icono={Pencil} onPress={() => setCarpetaEditada({ id: grupo.id, nombre: grupo.nombre, error: '' })} />
      <BotonAccion T={T} etiqueta={tr('Eliminar carpeta {0}', grupo.nombre)} Icono={X} onPress={() => onEliminarCarpeta(grupo.id)} peligro /></View>
    </>}
  </View>;

  const confirmarNueva = () => {
    const fallo = onCrearNota(nueva.titulo, nueva.grupoId, PLANTILLAS_NOTA.find(item => item.id === nueva.plantilla)?.html || '');
    if (fallo) { setNueva({ ...nueva, error: fallo }); return; }
    setVerPapelera(false);
    setFiltro('');
    setNueva(null);
  };

  // Al pulsar el botón se pierde la selección: se recoge antes, en mousedown.
  const estiloCampo = campoDialogo(T);
  const etiquetaCampo = { color: T.muted, fontSize: 12, fontWeight: '700' };

  const anchoNotas = anchos.de('notas');
  return <View style={{ flex: 1, padding: compacto ? 7 : 12, paddingTop: 6, flexDirection: compacto ? 'column' : 'row', gap: 8 }}>
    <View dataSet={{ studySeccion: true }} style={{ width: compacto ? '100%' : anchoNotas, height: compacto ? (accesos ? 500 : 360) : undefined, borderRightWidth: compacto ? 0 : 1, borderBottomWidth: compacto ? 1 : 0, borderColor: T.line, paddingRight: compacto ? 0 : 8, gap: 6 }}>
      {onVolver ? <Pressable onPress={onVolver} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}><ChevronLeft size={14} color={T.accent} /><Text style={{ color: T.accentText, fontWeight: '700', fontSize: 12 }}>{tr('Atrás')}</Text></Pressable> : null}
      {titulo ? <View><Text numberOfLines={2} style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>{titulo}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{subtitulo}</Text></View> : null}
      {accesos}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderTopWidth: 1, borderColor: T.line, paddingTop: 8 }}>
        <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Apuntes')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('Ordenar notas')} title={tr('Ordenar notas')} aria-expanded={menuOrden} dataSet={{ studyPlainButton: true, studyMenuOrden: true }} onPress={() => setMenuOrden(actual => !actual)} style={{ width: 26, height: 26, borderRadius: curva(8), alignItems: 'center', justifyContent: 'center', backgroundColor: menuOrden ? T.accent + '25' : 'transparent' }}><MoreHorizontal size={14} color={T.muted} /></Pressable>
        <View style={{ flex: 1 }} />
        {carpetas && <View dataSet={{ studyMas: true, studyVacio: !notas.length && !grupos.length ? 'true' : undefined }}><BotonAccion T={T} etiqueta={tr('Crear carpeta')} Icono={FolderPlus} onPress={crearCarpeta} /></View>}
        <View dataSet={{ studyMas: true, studyVacio: !notas.length ? 'true' : undefined }}><BotonAccion T={T} etiqueta={tr('Crear nota')} Icono={Plus} onPress={() => abrirNueva()} /></View>
      </View>
      {menuOrden && <View style={{ height: 0, zIndex: 30 }}><View accessibilityRole="menu" dataSet={{ studyMenuOrden: true }} style={{ position: 'absolute', top: 0, left: 40, minWidth: 140, padding: 4, borderRadius: curva(10), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel }}>
        {[['manual', tr('Manual')], ['recientes', tr('Recientes')], ['antiguas', tr('Antiguas')], ['az', 'A–Z']].map(([valor, texto]) => <Pressable key={valor} accessibilityRole="menuitem" aria-checked={orden === valor} dataSet={{ studyPlainButton: true }} onPress={() => { onOrden(valor); setMenuOrden(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(7) }}>
          <Text style={{ flex: 1, color: orden === valor ? T.text : T.muted, fontSize: 12, fontWeight: orden === valor ? '800' : '600' }}>{texto}</Text>
          {orden === valor && <Check size={12} color={T.accent} />}
        </Pressable>)}
      </View></View>}
      {notas.length > 5 && <TextInput value={filtro} onChangeText={setFiltro} accessibilityLabel={tr('Filtrar notas por título')} placeholder={tr('Filtrar por título')} placeholderTextColor={T.muted} style={[estiloCampo, { minHeight: 30, paddingVertical: 4, fontSize: 12, backgroundColor: T.panel2 }]} />}
      {carpetaEditada?.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{carpetaEditada.error}</Text> : null}
      {aviso ? <Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12 }}>{aviso}</Text> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 3 }} showsVerticalScrollIndicator>
        <View {...apuntar({ tipo: 'bloque', id: null })} style={{ gap: 3 }}>
          {conBloques && <Text style={{ color: T.muted, fontSize: 12, fontWeight: '800', paddingHorizontal: 7, paddingTop: 3 }}>{tr('General')}</Text>}
          {visibles.filter(item => !grupoDe(item)).map(item => fila(item, null))}
        </View>
        {gruposOrdenados.map(grupo => {
          const dentro = visibles.filter(item => grupoDe(item) === grupo.id);
          const abierto = Boolean(buscado) || !plegados[grupo.id];
          return <View key={grupo.id} style={{ gap: 3 }}>{cabeceraGrupo(grupo, dentro.length, abierto)}{abierto && dentro.map(item => fila(item, grupo.id))}</View>;
        })}
        {arrastre && carpetas && <View {...apuntar({ tipo: 'bloque', id: null })} style={{ padding: 8, borderRadius: curva(8), borderWidth: 1, borderStyle: 'dashed', borderColor: T.line }}><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Soltar aquí para sacar de la carpeta')}</Text></View>}
        {!notas.length && <Text style={{ color: T.muted, fontSize: 12, padding: 5 }}>{tr('Todavía no hay notas en este espacio.')}</Text>}
        {Boolean(buscado) && notas.length > 0 && !visibles.length && <Text style={{ color: T.muted, fontSize: 12, padding: 5 }}>{tr('Sin coincidencias.')}</Text>}
      </ScrollView>
      <Pressable onPress={() => setVerPapelera(actual => !actual)} accessibilityRole="button" accessibilityLabel={conCantidad(tr('Papelera'), papelera.length)} aria-expanded={verPapelera} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, borderTopWidth: 1, borderColor: T.line }}>
        <Archive size={12} color={verPapelera ? T.accent : T.muted} />
        <Text style={{ flex: 1, color: verPapelera ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Papelera')}</Text>
        <Text style={{ color: T.muted, fontSize: 12 }}>{papelera.length}</Text>
      </Pressable>
    </View>
    {!compacto && <Divisor panel="notas" etiqueta={tr('Ancho de la lista de notas')} ancho={anchoNotas} anchos={anchos} desplazar={-8} />}

    {verPapelera ? <ScrollView style={{ flex: 1, minWidth: 0 }} contentContainerStyle={{ gap: 4 }}>
      <Text accessibilityRole="header" style={{ color: T.text, fontSize: 15, fontWeight: '800', paddingVertical: 6 }}>{tr('Papelera')}</Text>
      {!papelera.length && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('La papelera está vacía.')}</Text>}
      {[...papelera].sort((a, b) => (Number(b.eliminadaEn) || 0) - (Number(a.eliminadaEn) || 0)).map(item => <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 1, borderColor: T.line }} dataSet={{ studyZona: true }}>
        <Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 13 }}>{item.titulo || tr('Sin título')}</Text>
        <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Restaurar {0}', item.titulo)} Icono={ArchiveRestore} onPress={() => setError(onRestaurar(item) || '')} />
        <BotonAccion T={T} etiqueta={tr('Eliminar permanentemente {0}', item.titulo)} Icono={Trash2} onPress={() => onEliminarPermanente(item)} peligro /></View>
      </View>)}
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    </ScrollView> : panel ? <View style={{ flex: 1, minWidth: 0, minHeight: compacto ? 520 : 0 }}>{panel}</View> : nota ? <View style={{ flex: 1, minWidth: 0, minHeight: compacto ? 520 : 420, gap: 5 }}>
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
      <EditorNotas key={`${nota.id}:${versionContenidos}`} onCrearTarjeta={onCrearTarjeta ? borrador => setTarjeta({ ...borrador, notaId: nota.id, clave: Date.now() }) : undefined} notaId={nota.id} titulo={nota.titulo} valor={contenidoDe(nota)} esHtml={notasHtml || esNotaHtml({ ...nota, contenido: contenidoDe(nota) })} onChange={html => onContenido(nota.id, html)}
        colorHoja={nota.colorHoja || 'blanco'} onColorHojaChange={colorHoja => onCambiarNota(nota.id, { colorHoja })}
        colorTexto={nota.colorTexto || '#202838'} onColorTextoChange={colorTexto => onCambiarNota(nota.id, { colorTexto })}
        T={T} ancho={ancho - (compacto ? 20 : 300)} compacto={compacto} />
    </View> : <View style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 8 }}><BookOpen size={20} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Selecciona una nota o crea una nueva.')}</Text></View>}

    {nueva && <Dialogo T={T} titulo={tr('Nueva nota')} onCerrar={() => setNueva(null)}>
      <Text style={etiquetaCampo}>{tr('Título de la nota')}</Text>
      <TextInput autoFocus selectTextOnFocus value={nueva.titulo} onChangeText={texto => setNueva({ ...nueva, titulo: texto, error: '' })} onSubmitEditing={confirmarNueva} maxLength={80} accessibilityLabel={tr('Título de la nota')} style={estiloCampo} />
      <Text style={etiquetaCampo}>{tr('Plantilla')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{PLANTILLAS_NOTA.map(plantilla => <Opcion key={plantilla.id} T={T} texto={plantilla.titulo} activa={nueva.plantilla === plantilla.id} onPress={() => setNueva({ ...nueva, plantilla: plantilla.id })} />)}</View>
      {grupos.length > 0 && <><Text style={etiquetaCampo}>{conBloques ? tr('Carpeta o bloque') : tr('Carpeta')}</Text>
        <ScrollView style={{ maxHeight: 140 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{opcionesGrupo.map(opcion => <Opcion key={opcion.id || 'general'} T={T} texto={opcion.nombre} activa={nueva.grupoId === opcion.id} onPress={() => setNueva({ ...nueva, grupoId: opcion.id, error: '' })} />)}</ScrollView></>}
      {nueva.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{nueva.error}</Text> : null}
      <PieDialogo><BotonDialogo T={T} texto={tr('Cancelar')} onPress={() => setNueva(null)} /><BotonDialogo T={T} principal texto={tr('Crear nota')} onPress={confirmarNueva} /></PieDialogo>
    </Dialogo>}

    {tarjeta && <PanelEstudioActivo key={tarjeta.clave} T={T} C={C} borrador={tarjeta} asignaturas={mazosTarjeta} preguntas={preguntasTarjeta} historialRepasos={historialTarjeta} ocultarAsignatura={mazosTarjeta.length < 2}
      alCrear={onCrearTarjeta} alCerrarBorrador={mazo => { setTarjeta(null); if (mazo) setAviso(tr('Tarjeta guardada en el mazo “{0}”.', mazo.nombre)); }} />}
  </View>;
}
