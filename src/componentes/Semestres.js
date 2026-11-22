// Panel lateral para cambiar de semestre y gestionar sus asignaturas.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BookOpen, ChevronLeft, ChevronRight, Pencil, Plus, X } from 'lucide-react-native';
import { BotonNavegacion, ContenidoDeslizable } from './ElementosBase';
export function PanelSemestres({
  semestres,
  activoId,
  ancho,
  T,
  C,
  onSeleccionar,
  onCrear,
  onRenombrar,
  onAgregarAsignatura,
  onRenombrarAsignatura,
  onEliminarAsignatura,
  onAbrirAsignatura
}) {
  const [nuevaAsignatura, setNuevaAsignatura] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [sentido, setSentido] = useState(1);
  const indice = Math.max(0, semestres.findIndex(s => s.id === activoId));
  const semestre = semestres[indice];
  useEffect(() => setNuevaAsignatura(''), [semestre?.id]);
  const mover = sentido => {
    const siguiente = Math.max(0, Math.min(semestres.length - 1, indice + sentido));
    if (siguiente !== indice) {
      setSentido(sentido);
      onSeleccionar(semestres[siguiente].id);
    }
  };
  const agregar = () => {
    const nombre = nuevaAsignatura.trim();
    if (!nombre || !semestre) return;
    onAgregarAsignatura(semestre.id, nombre);
    setNuevaAsignatura('');
  };
  return <View style={[C.panel, {
    width: ancho || 252,
    minHeight: 236,
    padding: 14
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10
    }}><Text style={{
        color: T.text,
        fontSize: 13,
        fontWeight: '800'
      }}>Asignaturas</Text><Pressable onPress={onCrear} style={{
        width: 30,
        height: 30,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: T.accent + '22'
      }}><Plus size={16} color={T.accent} /></Pressable></View>
    {!semestre ? <View style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9
    }}><Text style={{
        color: T.muted,
        fontSize: 11,
        textAlign: 'center'
      }}>Crea un semestre para agregar tus asignaturas.</Text><Pressable onPress={onCrear} style={C.button}><Plus size={14} color="white" /><Text style={{
          color: 'white',
          fontSize: 10,
          fontWeight: '700'
        }}>Nuevo semestre</Text></Pressable></View> : <>
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 4
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Semestre anterior" onPress={() => mover(-1)} style={{
          width: 30,
          height: 30
        }}><ChevronLeft size={15} color={T.text} /></BotonNavegacion><ContenidoDeslizable clave={semestre.id} sentido={sentido} style={{
          flex: 1
        }}><TextInput value={semestre.nombre} onChangeText={nombre => onRenombrar(semestre.id, nombre)} placeholder="Nombre del semestre" placeholderTextColor={T.muted} style={{
            color: T.text,
            fontSize: 13,
            fontWeight: '800',
            textAlign: 'center',
            paddingVertical: 5
          }} /></ContenidoDeslizable><Text style={{
          color: T.muted,
          fontSize: 9
        }}>{indice + 1}/{semestres.length}</Text><BotonNavegacion sentido={1} T={T} accessibilityLabel="Semestre siguiente" onPress={() => mover(1)} style={{
          width: 30,
          height: 30
        }}><ChevronRight size={15} color={T.text} /></BotonNavegacion></View>
      <View style={{
        height: 1,
        backgroundColor: T.line,
        marginVertical: 9
      }} />
      <ContenidoDeslizable clave={semestre.id} sentido={sentido}>
        <ScrollView style={{
          maxHeight: 190
        }} contentContainerStyle={{
          gap: 5
        }} keyboardShouldPersistTaps="handled">{(semestre.asignaturas || []).map(asignatura => <View key={asignatura.id} style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 8,
            borderRadius: 9,
            backgroundColor: T.panel2
          }}><Pressable onPress={() => onAbrirAsignatura(asignatura.id)} style={{
              flex: 1,
              minHeight: 36,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7
            }}><View style={{
                width: 6,
                height: 6,
                borderRadius: 4,
                backgroundColor: T.accent
              }} /><Text numberOfLines={1} style={{
                flex: 1,
                color: T.text,
                fontSize: 10,
                fontWeight: '700'
              }}>{asignatura.nombre}</Text><BookOpen size={13} color={T.accent} /></Pressable>{editandoId === asignatura.id ? <TextInput autoFocus value={asignatura.nombre} onChangeText={nombre => onRenombrarAsignatura(semestre.id, asignatura.id, nombre)} onBlur={() => setEditandoId(null)} placeholder="Asignatura" placeholderTextColor={T.muted} style={{
              flex: 1,
              color: T.text,
              fontSize: 10,
              paddingVertical: 8
            }} /> : <Pressable onPress={() => setEditandoId(asignatura.id)} hitSlop={6}><Pencil size={12} color={T.muted} /></Pressable>}<Pressable onPress={() => onEliminarAsignatura(semestre.id, asignatura.id)} hitSlop={6}><X size={13} color={T.muted} /></Pressable></View>)}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5
          }}><TextInput value={nuevaAsignatura} onChangeText={setNuevaAsignatura} onSubmitEditing={agregar} placeholder="Agregar asignatura" placeholderTextColor={T.muted} style={{
              flex: 1,
              color: T.text,
              fontSize: 10,
              paddingHorizontal: 8,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: T.line,
              borderRadius: 9
            }} /><Pressable onPress={agregar} style={{
              width: 30,
              height: 30,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: T.accent,
              borderRadius: 9
            }}><Plus size={15} color="white" /></Pressable></View>
        </ScrollView>
      </ContenidoDeslizable>
    </>}
  </View>;
}
