import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BookOpenCheck, Eye, ListChecks, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react-native';
import { obtenerPreguntasVencidas } from '../datos/repasoEstudio';

const etiquetas = { otra_vez: 'No la recordé', dificil: 'Difícil', bien: 'Bien', facil: 'Fácil' };

export function PanelEstudioActivo({ T, C, preguntas = [], asignaturas = [], alCrear, alEditar, alEliminar, alCalificar }) {
  const vencidas = useMemo(() => obtenerPreguntasVencidas(preguntas), [preguntas]);
  const [repasando, setRepasando] = useState(false);
  const [indice, setIndice] = useState(0);
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [asignaturaId, setAsignaturaId] = useState(asignaturas[0]?.id || '');
  const [notaId, setNotaId] = useState('');
  const [tema, setTema] = useState('');
  const [pregunta, setPregunta] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState('');
  const [bibliotecaAbierta, setBibliotecaAbierta] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [confirmarBorradoId, setConfirmarBorradoId] = useState(null);
  const [filtro, setFiltro] = useState('');
  const actual = vencidas[indice];
  const notas = useMemo(() => (asignaturas.find(item => item.id === asignaturaId)?.notas || []).filter(nota => nota && nota.id), [asignaturas, asignaturaId]);
  const totalIntentos = preguntas.reduce((total, item) => total + (Number(item.intentos) || 0), 0);
  const respuestasRecordadas = preguntas.reduce((total, item) => total + (Number(item.correctas) || 0), 0);
  const porcentajePositivo = totalIntentos ? Math.round(respuestasRecordadas / totalIntentos * 100) : null;
  const preguntasVisibles = useMemo(() => {
    const texto = filtro.trim().toLocaleLowerCase();
    return [...preguntas].filter(item => !texto || `${item.pregunta} ${item.tema} ${item.asignaturaNombre}`.toLocaleLowerCase().includes(texto))
      .sort((a, b) => (Number(b.creadaEn) || 0) - (Number(a.creadaEn) || 0)).slice(0, 50);
  }, [preguntas, filtro]);
  const boton = (texto, accion, color = T.accent) => <Pressable key={texto} onPress={accion} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: color + '20', borderWidth: 1, borderColor: color }}><Text style={{ color, fontSize: 9, fontWeight: '800', textAlign: 'center' }}>{texto}</Text></Pressable>;
  const campo = (valor, cambiar, etiqueta, multiline = false, maxLength = 200) => <TextInput value={valor} onChangeText={cambiar} placeholder={etiqueta} placeholderTextColor={T.muted} accessibilityLabel={etiqueta} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} maxLength={maxLength} style={[C.input, { minHeight: multiline ? 66 : 36, paddingHorizontal: 10, paddingVertical: 8, fontSize: 10, ...(multiline ? { minWidth: 0 } : {}) }]} />;
  const guardar = () => {
    setError('');
    try {
      const asignatura = asignaturas.find(item => item.id === asignaturaId) || null;
      const nota = notas.find(item => item.id === notaId) || null;
      const valores = { asignatura, nota, tema, pregunta, respuesta };
      if (editandoId) alEditar(editandoId, valores);
      else alCrear(valores);
      setTema(''); setPregunta(''); setRespuesta(''); setNotaId(''); setEditandoId(null);
    } catch (e) { setError(e.message || 'No se pudo guardar la pregunta.'); }
  };
  const editar = item => {
    setEditandoId(item.id); setAsignaturaId(item.asignaturaId || ''); setNotaId(item.notaId || '');
    setTema(item.tema || ''); setPregunta(item.pregunta); setRespuesta(item.respuesta);
    setError(''); setBibliotecaAbierta(false);
  };
  const calificar = resultado => {
    if (!actual) return;
    alCalificar(actual.id, resultado);
    setMostrarRespuesta(false);
    if (indice + 1 >= vencidas.length) { setRepasando(false); setIndice(0); }
    else setIndice(actualIndex => actualIndex + 1);
  };
  return <View style={[C.panel, { padding: 12, gap: 10 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><BookOpenCheck size={16} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Estudio activo</Text><Text style={{ color: T.muted, fontSize: 9, marginTop: 2 }}>Recuerda primero; consulta la respuesta después.</Text></View><View style={[C.subtle, { paddingHorizontal: 8, paddingVertical: 5 }]}><Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{vencidas.length} para repasar</Text></View></View>
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[[preguntas.length, 'preguntas'], [totalIntentos, 'intentos'], [porcentajePositivo === null ? '—' : `${porcentajePositivo}%`, 'autoevaluación positiva']].map(([valor, titulo]) => <View key={titulo} style={[C.subtle, { flex: 1, minWidth: 0, padding: 7 }]}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{valor}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 8 }}>{titulo}</Text></View>)}
    </View>
    {repasando && actual ? <View style={[C.subtle, { padding: 11, gap: 9 }]}>
      <Text style={{ color: T.muted, fontSize: 8 }}>{actual.asignaturaNombre || 'Sin asignatura'}{actual.tema ? ` · ${actual.tema}` : ''} · {indice + 1}/{vencidas.length}</Text>
      <Text selectable style={{ color: T.text, fontSize: 12, lineHeight: 19, fontWeight: '700' }}>{actual.pregunta}</Text>
      {mostrarRespuesta && <View style={{ borderTopWidth: 1, borderColor: T.line, paddingTop: 8 }}><Text selectable style={{ color: T.text, fontSize: 11, lineHeight: 17 }}>{actual.respuesta}</Text></View>}
      {!mostrarRespuesta ? <Pressable onPress={() => setMostrarRespuesta(true)} accessibilityRole="button" style={{ minHeight: 35, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, borderRadius: 9 }}><Eye size={14} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Mostrar respuesta</Text></Pressable>
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Object.entries(etiquetas).map(([clave, etiqueta]) => boton(etiqueta, () => calificar(clave), clave === 'otra_vez' ? T.danger : clave === 'facil' ? T.accent2 : T.accent))}</View>}
    </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Pressable onPress={() => { setIndice(0); setMostrarRespuesta(false); setRepasando(vencidas.length > 0); }} disabled={!vencidas.length} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 9, backgroundColor: vencidas.length ? T.accent : T.panel2, opacity: vencidas.length ? 1 : 0.6 }}><RotateCcw size={13} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Empezar repaso</Text></Pressable>
      {!vencidas.length && <Text style={{ flex: 1, color: T.muted, fontSize: 9 }}>No hay preguntas vencidas. Añade algunas para empezar.</Text>}
    </View>}
    <View style={{ height: 1, backgroundColor: T.line }} />
    <Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{editandoId ? 'Editar pregunta de repaso' : 'Crear pregunta de repaso'}</Text>
    {asignaturas.length > 0 && <select aria-label="Asignatura de la pregunta" value={asignaturaId} onChange={e => { setAsignaturaId(e.target.value); setNotaId(''); }} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Sin asignatura</option>{asignaturas.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select>}
    {notas.length > 0 && <select aria-label="Nota relacionada" value={notaId} onChange={e => setNotaId(e.target.value)} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Sin nota relacionada</option>{notas.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}</select>}
    {campo(tema, setTema, 'Tema (opcional)')}{campo(pregunta, setPregunta, 'Pregunta o concepto que debes recordar', true, 10000)}{campo(respuesta, setRespuesta, 'Respuesta o explicación', true, 20000)}
    {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', gap: 6 }}><Pressable onPress={guardar} accessibilityRole="button" style={{ flex: 1, minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 9, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line }}>{editandoId ? <Save size={13} color={T.accent} /> : <Plus size={13} color={T.accent} />}<Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{editandoId ? 'Guardar cambios' : 'Guardar pregunta'}</Text></Pressable>{editandoId && <Pressable onPress={() => { setEditandoId(null); setTema(''); setPregunta(''); setRespuesta(''); setNotaId(''); setError(''); }} accessibilityRole="button" accessibilityLabel="Cancelar edición" style={{ minWidth: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><X size={14} color={T.muted} /></Pressable>}</View>
    <Pressable onPress={() => setBibliotecaAbierta(abierta => !abierta)} accessibilityRole="button" accessibilityState={{ expanded: bibliotecaAbierta }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, borderRadius: 8, backgroundColor: T.panel2 }}><ListChecks size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{bibliotecaAbierta ? 'Ocultar banco de preguntas' : `Gestionar preguntas (${preguntas.length})`}</Text></Pressable>
    {bibliotecaAbierta && <View style={{ gap: 7 }}>
      {campo(filtro, setFiltro, 'Buscar pregunta, tema o asignatura')}
      {preguntasVisibles.map(item => <View key={item.id} style={[C.subtle, { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 8 }]}><View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>{item.pregunta}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 8 }}>{item.asignaturaNombre || 'Sin asignatura'}{item.tema ? ` · ${item.tema}` : ''} · {item.intentos || 0} intentos · vence {item.proximaRevision}</Text></View><Pressable onPress={() => editar(item)} accessibilityRole="button" accessibilityLabel="Editar pregunta" style={{ padding: 6 }}><Pencil size={13} color={T.accent} /></Pressable><Pressable onPress={() => confirmarBorradoId === item.id ? (alEliminar(item.id), setConfirmarBorradoId(null)) : setConfirmarBorradoId(item.id)} accessibilityRole="button" accessibilityLabel={confirmarBorradoId === item.id ? 'Confirmar eliminación' : 'Eliminar pregunta'} style={{ padding: 6 }}><Trash2 size={13} color={confirmarBorradoId === item.id ? T.danger : T.muted} /></Pressable>{confirmarBorradoId === item.id && <Text style={{ position: 'absolute', right: 4, bottom: -15, color: T.danger, fontSize: 7 }}>Pulsa borrar de nuevo</Text>}</View>)}
      {!preguntasVisibles.length && <Text style={{ color: T.muted, fontSize: 9 }}>No hay coincidencias.</Text>}
      {preguntasVisibles.length === 50 && preguntas.length > 50 && <Text style={{ color: T.muted, fontSize: 8 }}>Se muestran hasta 50 resultados; usa la búsqueda para localizar los demás.</Text>}
      <Text style={{ color: T.muted, fontSize: 8 }}>La autoevaluación resume tus respuestas marcadas como recordadas; no es una medición objetiva del dominio.</Text>
    </View>}
  </View>;
}
