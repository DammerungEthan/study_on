import { tr } from '../i18n';
// Columna de proyectos: misma forma que la de semestres y materias.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BotonAccion } from './ElementosBase';
import { ChevronDown, Folder, LayoutDashboard, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { curva } from '../datos/curva';

export const estadoProyecto = proyecto => proyecto.archivado === true ? 'archivados' : proyecto.completado === true ? 'completados' : 'activos';

export function ColumnaProyectos({ T, proyectos, colorDe, seleccionado, ancho, onResumen, onElegir, onCrear, onRenombrar, onEliminar }) {
  // Lo terminado empieza recogido para que la lista muestre lo que está en curso.
  const [plegados, setPlegados] = useState({ completados: true, archivados: true });
  const [editado, setEditado] = useState(null);
  const guardarNombre = () => {
    if (!editado) return;
    const nombre = editado.nombre.trim();
    if (nombre) onRenombrar(editado.id, nombre);
    setEditado(null);
  };
  const fila = (clave, nombre, icono, elegida, alPulsar, pendientes) => <Pressable key={clave} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={alPulsar} accessibilityRole="button" aria-current={elegida ? 'true' : undefined}
    accessibilityLabel={pendientes ? `${nombre}, ${pendientes === 1 ? tr('1 pendiente') : tr('{0} pendientes', pendientes)}` : nombre} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, borderRadius: curva(8) }}>
    {icono}
    <View dataSet={clave === 'resumen' ? undefined : { studyTitulo: '2' }} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text numberOfLines={1} style={{ flex: 1, color: elegida ? T.text : T.muted, fontSize: 12, fontWeight: elegida ? '800' : '600' }}>{nombre}</Text>
      {pendientes ? <Text style={{ color: T.muted, fontSize: 11 }}>{pendientes}</Text> : null}
    </View>
  </Pressable>;
  const grupos = [['activos', tr('En curso')], ['completados', tr('Completados')], ['archivados', tr('Archivados')]];
  const elegido = proyectos.find(item => item.id === seleccionado);

  return <View accessibilityLabel={tr('Lista de proyectos')} style={{ width: ancho, flexShrink: 0, borderRightWidth: 1, borderColor: T.line }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 2 }} keyboardShouldPersistTaps="handled">
      {fila('resumen', tr('Resumen'), <LayoutDashboard size={14} color={seleccionado ? T.muted : T.accent} />, !seleccionado, onResumen)}
      {grupos.map(([estado, titulo]) => {
        const lista = proyectos.filter(item => estadoProyecto(item) === estado);
        if (!lista.length && estado !== 'activos') return null;
        // El proyecto abierto no puede quedar escondido en un grupo recogido.
        const plegado = plegados[estado] && !(elegido && estadoProyecto(elegido) === estado);
        return <View key={estado} style={{ gap: 2 }}>
          <Pressable accessibilityRole="button" aria-expanded={!plegado} accessibilityLabel={titulo} dataSet={{ studyPlainButton: true }} onPress={() => setPlegados(actual => ({ ...actual, [estado]: !plegado }))} style={{ minHeight: 30, marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: 8 }}>
            <ChevronDown size={12} color={T.muted} style={{ transform: [{ rotate: plegado ? '-90deg' : '0deg' }] }} />
            <Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{titulo}</Text>
            <Text style={{ color: T.muted, fontSize: 11 }}>{lista.length}</Text>
          </Pressable>
          {!plegado && lista.map(proyecto => editado?.id === proyecto.id
            ? <TextInput key={proyecto.id} autoFocus selectTextOnFocus accessibilityLabel={tr('Nombre del proyecto')} maxLength={120} value={editado.nombre} onChangeText={nombre => setEditado({ ...editado, nombre })} onSubmitEditing={guardarNombre} onBlur={guardarNombre}
              onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setEditado(null); }} style={{ minWidth: 0, color: T.text, fontSize: 12, paddingHorizontal: 8, paddingVertical: 7, borderWidth: 1, borderColor: T.lineField, borderRadius: curva(8) }} />
            : <View key={proyecto.id} dataSet={{ studyZona: true }}>
              {fila(proyecto.id, proyecto.nombre, <Folder size={14} color={colorDe(proyecto.color)} />, seleccionado === proyecto.id, () => onElegir(proyecto.id), (proyecto.bloques || []).flatMap(bloque => bloque.subtareas || []).filter(tarea => !tarea.hecha).length)}
              <View dataSet={{ studyAcciones: true }} style={{ position: 'absolute', right: 2, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <BotonAccion T={T} etiqueta={tr('Editar {0}', proyecto.nombre)} Icono={Pencil} onPress={() => setEditado({ id: proyecto.id, nombre: proyecto.nombre })} />
                <BotonAccion T={T} etiqueta={tr('Eliminar {0}', proyecto.nombre)} Icono={Trash2} onPress={() => onEliminar(proyecto)} peligro />
              </View>
            </View>)}
          {!plegado && !lista.length && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 9, paddingVertical: 4 }}>{tr('No hay proyectos en curso.')}</Text>}
        </View>;
      })}
      <Pressable onPress={onCrear} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, paddingVertical: 9, marginTop: 10 }}><Plus size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Nuevo proyecto')}</Text></Pressable>
    </ScrollView>
  </View>;
}
