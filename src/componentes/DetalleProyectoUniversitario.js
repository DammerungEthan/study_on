import { tr, locale } from '../i18n';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BotonAccion } from './ElementosBase';
import { Layers3, Link2, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { formatearAcumulado } from '../datos/normalizacion';
import { fechaCorta, fechaKey, parseFecha } from '../datos/constantes';
import { curva } from '../datos/curva';

const fechaFinBloque = bloque => {
  const fin = parseFecha(bloque.fecha);
  fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
  return fechaKey(fin);
};

export function DetalleProyectoUniversitario({
  proyecto, asignaturaNombre, registros, T, compacto,
  onEditar, onEliminarProyecto, onAgregarBloque, onEditarBloque, onCambiarSubtarea,
  bloqueSeleccionadoId = null, onAbrirMazoProyecto, onCompletar, onArchivar, mazosEstudio = []
}) {
  const notas = Array.isArray(proyecto.notas) ? proyecto.notas : [];
  const bloques = proyecto.bloques || [];
  const mazosProyecto = mazosEstudio.filter(mazo => mazo.vinculoTipo === 'proyecto' && mazo.vinculoId === proyecto.id);
  const contextoBloqueId = bloques.some(bloque => bloque.id === bloqueSeleccionadoId) ? bloqueSeleccionadoId : null;
  const idsBloques = useMemo(() => new Set(bloques.map(bloque => bloque.id)), [bloques]);
  const sesiones = useMemo(() => registros.filter(registro => registro.proyectoId === proyecto.id || idsBloques.has(registro.bloqueId)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), [registros, proyecto.id, idsBloques]);
  const subtareas = bloques.flatMap(bloque => (bloque.subtareas || []).map(tarea => ({ ...tarea, bloqueId: bloque.id })));
  const subtareasCompletadas = subtareas.filter(tarea => tarea.hecha).length;
  return <View style={{ gap: 10 }}>
    <View style={{ paddingVertical: 5, gap: 7, borderBottomWidth: 1, borderColor: T.line }}>
      <View dataSet={{ studyZona: true }} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
        <View style={{ flex: 1, minWidth: compacto ? 120 : 180 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{proyecto.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{asignaturaNombre || tr('Sin asignatura')} · {(bloques.length) === 1 ? tr('1 bloque') : tr('{0} bloques', bloques.length)}</Text></View>
        {mazosProyecto.length > 0 && <Pressable onPress={() => onAbrirMazoProyecto?.(proyecto)} accessibilityRole="button" accessibilityLabel={(mazosProyecto.length === 1 ? tr('1 mazo disponible para {0}', proyecto.nombre) : tr('{0} mazos disponibles para {1}', mazosProyecto.length, proyecto.nombre))} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 6, borderRadius: curva(8), backgroundColor: 'transparent' }}><Layers3 size={12} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Mazos ·') + ' '}{mazosProyecto.length}</Text></Pressable>}
        <Pressable onPress={onAgregarBloque} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: curva(8), backgroundColor: T.accent }}><Plus size={12} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Nuevo bloque')}</Text></Pressable>
        {[[proyecto.completado === true ? tr('Reabrir') : tr('Completar'), () => onCompletar(proyecto.completado !== true)], [proyecto.archivado === true ? tr('Restaurar') : tr('Archivar'), () => onArchivar(proyecto.archivado !== true)]].map(([texto, alPulsar]) => <Pressable key={texto} onPress={alPulsar} accessibilityRole="button" style={{ minHeight: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: curva(8), backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>)}
        <Pressable onPress={onEditar} accessibilityRole="button" style={{ minHeight: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: curva(8), backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Editar')}</Text></Pressable>
        <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Eliminar proyecto {0}', proyecto.nombre)} Icono={Trash2} onPress={onEliminarProyecto} peligro /></View>
      </View>
      {proyecto.descripcion ? <Text style={{ color: T.muted, fontSize: 12, lineHeight: 14 }}>{proyecto.descripcion}</Text> : null}
    </View>

    <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 12 }}>
      <View style={{ flex: 1, minWidth: compacto ? '100%' : 340, paddingVertical: 5, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Plan de trabajo')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{bloques.length === 1 ? tr('1 bloque') : tr('{0} bloques', bloques.length)} · {sesiones.length === 1 ? tr('1 sesión') : tr('{0} sesiones', sesiones.length)}</Text></View>
        <ScrollView style={{ maxHeight: compacto ? 340 : 520 }} contentContainerStyle={{ gap: 7 }} nestedScrollEnabled>
          {bloques.map(bloque => {
            const tareas = bloque.subtareas || [];
            const hechas = tareas.filter(tarea => tarea.hecha).length;
            const notasBloque = notas.filter(nota => nota.bloqueId === bloque.id);
            const activa = bloque.id === contextoBloqueId;
            return <View key={bloque.id} dataSet={{ studyZona: true, studyListRow: true, studyDivider: true, studySelected: activa ? 'true' : 'false' }} style={{ paddingVertical: 8, paddingHorizontal: 4, gap: 6, borderBottomWidth: 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{bloque.titulo || tr('Bloque de estudio')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{fechaCorta(bloque.fecha)}{bloque.dias > 1 ? ` – ${fechaCorta(fechaFinBloque(bloque))}` : ''} · {hechas}/{tareas.length}{' ' + tr('subtareas ·') + ' '}{(notasBloque.length) === 1 ? tr('1 nota') : tr('{0} notas', notasBloque.length)}</Text></View>
                <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Editar bloque {0}', bloque.titulo || '')} Icono={Pencil} onPress={() => onEditarBloque?.(bloque)} /></View>
              </View>
              {tareas.length ? tareas.map(tarea => <Pressable key={tarea.id} onPress={() => onCambiarSubtarea?.(bloque.id, tarea.id, !tarea.hecha)} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(tarea.hecha) }} aria-checked={Boolean(tarea.hecha)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3, paddingHorizontal: 4 }}><View style={{ width: 15, height: 15, borderRadius: curva(4), borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text> : null}</View><Text style={{ flex: 1, color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text></Pressable>) : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin subtareas todavía.')}</Text>}
            </View>;
          })}
          {!bloques.length && <View style={{ padding: 18, alignItems: 'center', gap: 7 }}><Layers3 size={20} color={T.muted} /><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Crea un bloque para organizar el trabajo y sus subtareas.')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onAgregarBloque} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: curva(7), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Crear bloque')}</Text></Pressable></View>}
        </ScrollView>
        {proyecto.enlaces?.length > 0 && <View style={{ gap: 5, borderTopWidth: 1, borderColor: T.line, paddingTop: 7 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Enlaces del proyecto ·') + ' '}{proyecto.enlaces.length}</Text>{proyecto.enlaces.map(enlace => <View key={enlace.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}><Link2 size={11} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{enlace.titulo || enlace.url}</Text></View>)}</View>}
      </View>

    </View>
  </View>;
}
