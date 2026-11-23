// Gestión de semestres y materias de la sección Universidad.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { BotonNavegacion, ContenidoDeslizable } from './ElementosBase';

export function PanelSemestres({
  semestres, activoId, ancho, T, C, onSeleccionar, onCrear, onEliminarSemestre,
  onAgregarAsignatura, onRenombrarAsignatura, onEliminarAsignatura,
  onAlternarAsignatura, onAbrirAsignatura, onCrearNota
}) {
  const [nuevaAsignatura, setNuevaAsignatura] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [sentido, setSentido] = useState(1);
  const indice = Math.max(0, semestres.findIndex(semestre => semestre.id === activoId));
  const semestre = semestres[indice];
  useEffect(() => setNuevaAsignatura(''), [semestre?.id]);
  const mover = delta => {
    const siguiente = Math.max(0, Math.min(semestres.length - 1, indice + delta));
    if (siguiente !== indice) {
      setSentido(delta);
      onSeleccionar(semestres[siguiente].id);
    }
  };
  const agregar = () => {
    const nombre = nuevaAsignatura.trim();
    if (!nombre || !semestre) return;
    onAgregarAsignatura(semestre.id, nombre);
    setNuevaAsignatura('');
  };

  return <View style={[C.panel, { width: ancho || 252, minHeight: 236, padding: 14 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Semestres y materias</Text>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <Pressable onPress={() => onEliminarSemestre?.(semestre)} disabled={!semestre} accessibilityLabel="Eliminar semestre" title="Eliminar semestre" style={{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: semestre ? T.danger + '18' : 'transparent' }}><Trash2 size={13} color={semestre ? T.danger : T.muted} /></Pressable>
        <Pressable onPress={onCrear} accessibilityLabel="Crear semestre" style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '22' }}><Plus size={16} color={T.accent} /></Pressable>
      </View>
    </View>
    {!semestre ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9 }}>
      <Text style={{ color: T.muted, fontSize: 11, textAlign: 'center' }}>Crea un semestre para agregar tus materias.</Text>
      <Pressable onPress={onCrear} style={C.button}><Plus size={14} color="white" /><Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>Nuevo semestre</Text></Pressable>
    </View> : <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel="Semestre anterior" onPress={() => mover(-1)} style={{ width: 30, height: 30 }}><ChevronLeft size={15} color={T.text} /></BotonNavegacion>
        <ContenidoDeslizable clave={semestre.id} sentido={sentido} style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '800', textAlign: 'center', paddingVertical: 5 }}>{semestre.nombre || `Semestre ${indice + 1}`}</Text></ContenidoDeslizable>
        <Text style={{ color: T.muted, fontSize: 9 }}>{indice + 1}/{semestres.length}</Text>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel="Semestre siguiente" onPress={() => mover(1)} style={{ width: 30, height: 30 }}><ChevronRight size={15} color={T.text} /></BotonNavegacion>
      </View>
      <View style={{ height: 1, backgroundColor: T.line, marginVertical: 9 }} />
      <ContenidoDeslizable clave={semestre.id} sentido={sentido}>
        <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 5 }} keyboardShouldPersistTaps="handled">
          {(semestre.asignaturas || []).map(asignatura => <View key={asignatura.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, borderRadius: 9, backgroundColor: T.panel2 }}>
            <Pressable onPress={() => onAlternarAsignatura?.(semestre.id, asignatura.id)} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(asignatura.completada) }} accessibilityLabel={`${asignatura.completada ? 'Marcar pendiente' : 'Marcar completada'}: ${asignatura.nombre}`} style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: asignatura.completada ? T.accent2 : T.line, backgroundColor: asignatura.completada ? T.accent2 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{asignatura.completada && <Check size={12} color="white" />}</Pressable>
            {editandoId === asignatura.id ? <TextInput autoFocus value={asignatura.nombre} onChangeText={nombre => onRenombrarAsignatura(semestre.id, asignatura.id, nombre)} onBlur={() => setEditandoId(null)} placeholder="Materia" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 10, paddingVertical: 8 }} /> : <Pressable onPress={() => onAbrirAsignatura(asignatura.id)} style={{ flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 10, fontWeight: '700', textDecorationLine: asignatura.completada ? 'line-through' : 'none' }}>{asignatura.nombre}</Text><BookOpen size={13} color={T.accent} /></Pressable>}
            <Pressable onPress={() => onCrearNota?.(asignatura.id)} accessibilityRole="button" accessibilityLabel={`Crear nota en ${asignatura.nombre}`} title="Nueva nota" style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '20' }}><Plus size={14} color={T.accent} /></Pressable>
            <Pressable onPress={() => setEditandoId(editandoId === asignatura.id ? null : asignatura.id)} accessibilityLabel={`Editar nombre de ${asignatura.nombre}`} hitSlop={6}><Pencil size={12} color={T.muted} /></Pressable>
            <Pressable onPress={() => onEliminarAsignatura(semestre.id, asignatura.id)} accessibilityLabel={`Eliminar ${asignatura.nombre}`} hitSlop={6}><X size={13} color={T.muted} /></Pressable>
          </View>)}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TextInput value={nuevaAsignatura} onChangeText={setNuevaAsignatura} onSubmitEditing={agregar} placeholder="Agregar materia" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 10, paddingHorizontal: 8, paddingVertical: 8, borderWidth: 1, borderColor: T.line, borderRadius: 9 }} />
            <Pressable onPress={agregar} accessibilityLabel="Agregar materia" style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, borderRadius: 9 }}><Plus size={15} color="white" /></Pressable>
          </View>
        </ScrollView>
      </ContenidoDeslizable>
    </>}
  </View>;
}
