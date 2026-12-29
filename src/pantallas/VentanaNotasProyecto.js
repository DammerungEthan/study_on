import { tr } from '../i18n';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { ArrowLeft, BookOpen } from 'lucide-react-native';
import { EditorNotas } from '../componentes/EditorNotas';
import { BarraTituloVentana } from '../componentes/BarraTituloVentana';
import { CLAVE_ALMACENAMIENTO } from '../datos/constantes';
import { leerContenidoNota, guardarContenidoNota } from '../datos/almacenamiento';
import { PALETAS } from '../datos/constantes';
import { ESTILOS_BASE } from '../datos/estilos';
import { obtenerEstiloControles } from '../datos/presentacion';
import { crearEstilosGlobales } from '../datos/estilosWeb';

const vacio = { proyecto: null, notaId: null, tema: 'Violeta nocturno', estiloControles: 'clasico', tipografia: 'lato', escalaTexto: 100, reducirMovimiento: false };

export function VentanaNotasProyecto() {
  const [contexto, setContexto] = useState(vacio);
  const [contenido, setContenido] = useState('');
  const [cargando, setCargando] = useState(true);
  const [estado, setEstado] = useState('');
  const [error, setError] = useState('');
  const temporizador = useRef(null);
  const pendiente = useRef(null);
  const actual = useRef(null);
  actual.current = { notaId: contexto.notaId, contenido };
  const T = PALETAS[contexto.tema] || PALETAS['Violeta nocturno'];
  const controles = obtenerEstiloControles(contexto.estiloControles);
  const C = useMemo(() => ({
    panel: [ESTILOS_BASE.panel, { backgroundColor: T.panel, borderColor: 'transparent', borderWidth: 0, borderRadius: controles.radioPanel }],
    subtle: [ESTILOS_BASE.sutil, { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, borderRadius: controles.radioSutil }]
  }), [T, controles]);
  const nota = contexto.proyecto?.notas?.find(item => item.id === contexto.notaId) || null;
  const guardarPendiente = useCallback(async () => {
    clearTimeout(temporizador.current);
    const guardado = pendiente.current;
    if (!guardado?.notaId) return true;
    pendiente.current = null;
    setEstado(tr('Guardando…'));
    try {
      const ok = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, guardado.notaId, guardado.contenido);
      if (!ok) throw new Error(tr('No se pudo guardar el apunte.'));
      setEstado(tr('Guardado'));
      setError('');
      return true;
    } catch (e) {
      console.error('No se pudo guardar un apunte de proyecto.', e?.name || 'Error');
      pendiente.current = guardado;
      setEstado(tr('Error al guardar'));
      setError(tr('No se pudo guardar esta nota. Comprueba el almacenamiento y vuelve a intentarlo; el borrador permanece abierto.'));
      return false;
    }
  }, []);
  const cambiarContenido = valor => {
    setContenido(valor);
    pendiente.current = { notaId: contexto.notaId, contenido: valor };
    setEstado(tr('Cambios pendientes'));
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => { guardarPendiente(); }, 450);
  };
  const seleccionarNota = async notaId => {
    if (notaId === contexto.notaId) return;
    if (!await guardarPendiente()) return;
    setContexto(actualContexto => ({ ...actualContexto, notaId }));
    window.electronAPI?.selectProjectNote?.(notaId);
  };

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    let style = document.getElementById('study-on-window-style');
    if (!style) { style = document.createElement('style'); style.id = 'study-on-window-style'; document.head.appendChild(style); }
    style.textContent = crearEstilosGlobales(T, contexto.tipografia, contexto.estiloControles, contexto.reducirMovimiento, contexto.escalaTexto);
  }, [T, contexto.tipografia, contexto.estiloControles, contexto.reducirMovimiento, contexto.escalaTexto]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.getProjectNotesContext) { setError(tr('Esta ventana necesita Study On para escritorio.')); setCargando(false); return undefined; }
    let vigente = true;
    const aplicar = async siguiente => {
      if (!vigente || !siguiente) return;
      const notaAnteriorId = actual.current?.notaId;
      if (notaAnteriorId && notaAnteriorId !== siguiente.notaId && pendiente.current?.notaId === notaAnteriorId && !await guardarPendiente()) return;
      setContexto(siguiente);
      setError('');
    };
    const quitar = api.onProjectNotesUpdate?.(aplicar);
    api.getProjectNotesContext().then(aplicar).catch(e => {
      console.error('No se pudo cargar el contexto de apuntes de proyecto.', e?.name || 'Error');
      setError(tr('No se pudo cargar el contexto del proyecto. Vuelve a abrir la nota desde Proyectos.'));
    }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; quitar?.(); };
  }, []);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.onPrepareProjectNotesClose) return undefined;
    return api.onPrepareProjectNotesClose(async solicitud => {
      const guardado = await guardarPendiente();
      try {
        const confirmado = await api.confirmProjectNotesClose?.({ solicitudId: solicitud?.solicitudId, ok: guardado, error: guardado ? undefined : tr('No se pudo guardar el apunte. La ventana permanece abierta para conservar el borrador.') });
        if (!confirmado) setError(guardado ? tr('No se confirmó el cierre. Vuelve a intentarlo; el contenido guardado se conserva.') : tr('No se pudo guardar. El apunte permanece abierto y el borrador sigue disponible.'));
      } catch (e) {
        console.error('No se pudo confirmar el cierre del apunte.', e?.name || 'Error');
        setError(tr('No se pudo confirmar el cierre. Vuelve a intentarlo; el contenido guardado se conserva.'));
      }
    });
  }, [guardarPendiente]);

  useEffect(() => {
    let vigente = true;
    if (!nota?.id) { setContenido(''); setEstado(''); return undefined; }
    setCargando(true);
    leerContenidoNota(CLAVE_ALMACENAMIENTO, nota.id).then(valor => {
      if (!vigente) return;
      setContenido(typeof valor === 'string' ? valor : '');
      setEstado(tr('Guardado'));
      setError('');
    }).catch(e => {
      console.error('No se pudo leer un apunte de proyecto.', e?.name || 'Error');
      if (vigente) setError(tr('No se pudo leer el contenido guardado. Comprueba el almacenamiento local y vuelve a intentarlo.'));
    }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [nota?.id]);

  useEffect(() => () => {
    clearTimeout(temporizador.current);
    const guardado = pendiente.current;
    if (guardado?.notaId) guardarContenidoNota(CLAVE_ALMACENAMIENTO, guardado.notaId, guardado.contenido).catch(e => console.error('No se pudo guardar el apunte al cerrar la ventana.', e?.name || 'Error'));
  }, []);

  const bloque = contexto.proyecto?.bloques?.find(item => item.id === nota?.bloqueId);
  const volver = () => window.electronAPI?.returnToMainFromProjectNotes?.().catch(e => { console.error('No se pudo volver al proyecto.', e?.name || 'Error'); setError(tr('No se pudo guardar el apunte para volver al proyecto.')); });
  return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}><BarraTituloVentana T={T} titulo="Study On" /><View style={{ flex: 1, minHeight: 0, paddingHorizontal: 16, paddingVertical: 8 }}>
    <View style={{ minHeight: 48, paddingHorizontal: 2, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderColor: T.line }}>
      <BookOpen size={17} color={T.accent} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 13, fontWeight: '900' }}>{contexto.proyecto?.nombre || tr('Apuntes del proyecto')}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{bloque?.titulo || (nota?.bloqueId ? tr('Bloque') : tr('General'))} · {nota?.titulo || tr('Selecciona una nota')}</Text></View><Text style={{ color: estado === 'Error al guardar' ? T.dangerText : T.muted, fontSize: 12 }}>{estado}</Text>
    </View>
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    {cargando ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cargando apunte…')}</Text></View> : <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 230, maxWidth: '33%', minHeight: 0, paddingRight: 9, gap: 6, borderRightWidth: 1, borderColor: T.line }}><Pressable onPress={volver} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 2, borderBottomWidth: 1, borderColor: T.line }}><ArrowLeft size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Volver al proyecto')}</Text></Pressable><ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 0 }} keyboardShouldPersistTaps="handled">{(contexto.proyecto?.notas || []).map((item, indice) => {
        const nombreBloque = contexto.proyecto?.bloques?.find(b => b.id === item.bloqueId)?.titulo || (item.bloqueId ? tr('Bloque') : tr('General'));
        return <Pressable key={item.id} onPress={() => seleccionarNota(item.id)} accessibilityRole="button" accessibilityState={{ selected: item.id === nota?.id }} style={{ paddingVertical: 9, paddingLeft: 8, paddingRight: 4, borderLeftWidth: item.id === nota?.id ? 2 : 0, borderLeftColor: T.accent, borderBottomWidth: indice === (contexto.proyecto?.notas?.length || 0) - 1 ? 0 : 1, borderBottomColor: T.line }}><Text numberOfLines={1} style={{ color: item.id === nota?.id ? T.accentText : T.text, fontSize: 12, fontWeight: '800' }}>{item.titulo}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{nombreBloque}</Text></Pressable>;
      })}{!contexto.proyecto?.notas?.length && <Text style={{ color: T.muted, fontSize: 12, padding: 8 }}>{tr('No hay notas activas en este proyecto.')}</Text>}</ScrollView></View>
      <View style={{ flex: 1, minWidth: 0, minHeight: 0, gap: 6 }}>{nota ? <EditorNotas key={nota.id} notaId={nota.id} titulo={nota.titulo} valor={contenido} esHtml onChange={cambiarContenido} colorHoja={nota.colorHoja || 'blanco'} onColorHojaChange={colorHoja => window.electronAPI?.updateProjectNoteColor?.(nota.id, colorHoja)} T={T} ancho="100%" compacto={false} /> : <View style={[C.subtle, { flex: 1, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Crea una nota desde el proyecto para empezar.')}</Text></View>}</View>
    </View>}
  </View></SafeAreaView>;
}
