import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowLeft, CalendarDays, Clock3, Plus, Trash2 } from 'lucide-react-native';
import { EditorNotas } from './EditorNotas';
import { formatearAcumulado } from '../datos/normalizacion';
import { fechaKey, id, parseFecha } from '../datos/constantes';

const fechaFinBloque = bloque => {
  const fin = parseFecha(bloque.fecha);
  fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
  return fechaKey(fin);
};

export function DetalleProyectoUniversitario({
  proyecto, asignaturaNombre, registros, T, C, compacto, ancho,
  contenidosNotas, onBack, onEditar, onAgregarBloque,
  onGuardarNotas, onCambiarContenido, onEliminarNota
}) {
  const notas = Array.isArray(proyecto.notas) ? proyecto.notas : [];
  const [notaId, setNotaId] = useState(notas[0]?.id || null);
  const [tituloBorrador, setTituloBorrador] = useState('');
  const notaActiva = notas.find(nota => nota.id === notaId) || null;
  const bloques = proyecto.bloques || [];
  const idsBloques = useMemo(() => new Set(bloques.map(bloque => bloque.id)), [bloques]);
  const sesiones = useMemo(() => registros.filter(registro => registro.proyectoId === proyecto.id || idsBloques.has(registro.bloqueId)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), [registros, proyecto.id, idsBloques]);
  const totalSegundos = sesiones.reduce((total, sesion) => total + (Number(sesion.segundos) || 0), 0);

  useEffect(() => {
    if (!notas.some(nota => nota.id === notaId)) setNotaId(notas[0]?.id || null);
  }, [notas, notaId]);
  useEffect(() => setTituloBorrador(notaActiva?.titulo || ''), [notaActiva?.id, notaActiva?.titulo]);

  const crearNota = () => {
    const nota = { id: id(), titulo: `Nota ${notas.length + 1}`, colorHoja: 'blanco', creadoEn: Date.now() };
    onGuardarNotas(proyecto.id, [...notas, nota]);
    onCambiarContenido(nota.id, '');
    setNotaId(nota.id);
    setTituloBorrador(nota.titulo);
  };
  const guardarTitulo = () => {
    if (!notaActiva || !tituloBorrador.trim()) return setTituloBorrador(notaActiva?.titulo || '');
    if (tituloBorrador.trim() !== notaActiva.titulo) onGuardarNotas(proyecto.id, notas.map(nota => nota.id === notaId ? { ...nota, titulo: tituloBorrador.trim() } : nota));
  };
  const cambiarNota = cambios => onGuardarNotas(proyecto.id, notas.map(nota => nota.id === notaId ? { ...nota, ...cambios } : nota));

  return <View style={{ gap: 10 }}>
    <View style={[C.panel, { padding: 12, gap: 9 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Volver a proyectos" style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: T.panel2, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={16} color={T.text} /></Pressable>
        <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>{proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 9, marginTop: 2 }}>{asignaturaNombre || 'Sin asignatura'} · {bloques.length} bloques · {sesiones.length} sesiones · {formatearAcumulado(totalSegundos)}</Text></View>
        <Pressable onPress={onAgregarBloque} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Plus size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 9, fontWeight: '700' }}>Bloque</Text></Pressable>
        <Pressable onPress={onEditar} accessibilityRole="button" style={{ padding: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>Editar</Text></Pressable>
      </View>
      <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 8 }}>
        <View style={[C.subtle, { flex: 1, minWidth: 0, padding: 9, borderRadius: 9 }]}>
          <Text style={{ color: T.text, fontSize: 11, fontWeight: '800', marginBottom: 6 }}>Bloques del proyecto</Text>
          <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled contentContainerStyle={{ gap: 5 }}>
            {bloques.map(bloque => <View key={bloque.id} style={{ padding: 7, borderRadius: 7, backgroundColor: T.panel, borderLeftWidth: 2, borderLeftColor: T.accent }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><CalendarDays size={11} color={T.accent} /><Text style={{ color: T.text, fontSize: 9, fontWeight: '700', flex: 1 }}>{bloque.titulo || proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 8 }}>{bloque.fecha}{bloque.dias > 1 ? ` → ${fechaFinBloque(bloque)}` : ''}</Text></View>{(bloque.subtareas || []).length > 0 && <Text style={{ color: T.muted, fontSize: 8, marginTop: 4 }}>{bloque.subtareas.map(tarea => `${tarea.hecha ? '✓' : '○'} ${tarea.titulo || tarea.texto || 'Subtarea'}`).join(' · ')}</Text>}</View>)}
            {!bloques.length && <Text style={{ color: T.muted, fontSize: 9 }}>Este proyecto todavía no tiene bloques.</Text>}
          </ScrollView>
        </View>
        <View style={[C.subtle, { flex: 1, minWidth: 0, padding: 9, borderRadius: 9 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 }}><Clock3 size={11} color={T.accent2} /><Text style={{ color: T.text, fontSize: 11, fontWeight: '800' }}>Sesiones registradas</Text></View>
          <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled contentContainerStyle={{ gap: 4 }}>
            {sesiones.map(sesion => <View key={sesion.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingVertical: 4, borderBottomWidth: 1, borderColor: T.line }}><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 9 }}>{sesion.fecha} · {sesion.titulo || (bloques.find(bloque => bloque.id === sesion.bloqueId)?.titulo) || proyecto.nombre}</Text><Text style={{ color: T.accent2, fontSize: 9, fontWeight: '700' }}>{formatearAcumulado(Number(sesion.segundos) || 0)}</Text></View>)}
            {!sesiones.length && <Text style={{ color: T.muted, fontSize: 9 }}>Las sesiones cronometradas del proyecto aparecerán aquí.</Text>}
          </ScrollView>
        </View>
      </View>
    </View>

    <View style={[C.panel, { padding: 10, gap: 8 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Apuntes del proyecto</Text><Text style={{ color: T.muted, fontSize: 9 }}>Notas propias, separadas de los apuntes de la asignatura.</Text></View><Pressable onPress={crearNota} accessibilityRole="button" accessibilityLabel="Crear nota de proyecto" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.accent }}><Plus size={13} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Nueva nota</Text></Pressable></View>
      <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 8, minHeight: 520 }}>
        <View style={{ width: compacto ? '100%' : 190, maxHeight: compacto ? 130 : 520, minHeight: compacto ? 65 : 180, padding: 6, gap: 4, borderRadius: 9, backgroundColor: T.panel2 }}>
          <ScrollView contentContainerStyle={{ gap: 4 }} nestedScrollEnabled>{notas.map(nota => <View key={nota.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 7, borderWidth: 1, borderColor: notaActiva?.id === nota.id ? T.accent : T.line, backgroundColor: notaActiva?.id === nota.id ? T.accent + '24' : T.panel }}><Pressable onPress={() => setNotaId(nota.id)} style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 8 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>{nota.titulo || 'Sin título'}</Text></Pressable><Pressable onPress={() => onEliminarNota(proyecto.id, nota)} accessibilityLabel={`Eliminar ${nota.titulo}`} style={{ padding: 5 }}><Trash2 size={12} color={T.danger} /></Pressable></View>)}</ScrollView>
        </View>
        <View style={{ flex: 1, minWidth: 0, minHeight: 450, gap: 6 }}>
          {notaActiva ? <><TextInput value={tituloBorrador} onChangeText={setTituloBorrador} onBlur={guardarTitulo} onSubmitEditing={guardarTitulo} placeholder="Nombre de nota" placeholderTextColor={T.muted} style={{ color: T.text, fontSize: 12, fontWeight: '800', padding: 8, borderRadius: 8, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line }} /><EditorNotas notaId={notaActiva.id} titulo={notaActiva.titulo || 'Apuntes'} valor={contenidosNotas[notaActiva.id] || ''} esHtml onChange={html => onCambiarContenido(notaActiva.id, html)} colorHoja={notaActiva.colorHoja || 'blanco'} onColorHojaChange={colorHoja => cambiarNota({ colorHoja })} T={T} ancho={ancho} compacto={compacto} /></> : <View style={{ flex: 1, minHeight: 260, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Crea una nota para este proyecto.</Text></View>}
        </View>
      </View>
    </View>
  </View>;
}
