import { tr, locale } from '../i18n';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ArrowLeft, FileText, Folder, Layers3, Link2, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { formatearAcumulado } from '../datos/normalizacion';
import { fechaCorta, fechaKey, parseFecha } from '../datos/constantes';

const fechaFinBloque = bloque => {
  const fin = parseFecha(bloque.fecha);
  fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
  return fechaKey(fin);
};

export function DetalleProyectoUniversitario({
  proyecto, asignaturaNombre, registros, T, C, compacto, ancho, contenidosNotas, estadoGuardado,
  onBack, onEditar, onEliminarProyecto, onAgregarBloque, onEditarBloque, onCambiarSubtarea,
  onAbrirApuntes, bloqueSeleccionadoId = null, onSeleccionarBloque, onAbrirMazoProyecto, mazosEstudio = []
}) {
  const notas = Array.isArray(proyecto.notas) ? proyecto.notas : [];
  const bloques = proyecto.bloques || [];
  const mazosProyecto = mazosEstudio.filter(mazo => mazo.vinculoTipo === 'proyecto' && mazo.vinculoId === proyecto.id);
  const contextoBloqueId = bloques.some(bloque => bloque.id === bloqueSeleccionadoId) ? bloqueSeleccionadoId : null;
  const idsBloques = useMemo(() => new Set(bloques.map(bloque => bloque.id)), [bloques]);
  const sesiones = useMemo(() => registros.filter(registro => registro.proyectoId === proyecto.id || idsBloques.has(registro.bloqueId)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), [registros, proyecto.id, idsBloques]);
  const subtareas = bloques.flatMap(bloque => (bloque.subtareas || []).map(tarea => ({ ...tarea, bloqueId: bloque.id })));
  const subtareasCompletadas = subtareas.filter(tarea => tarea.hecha).length;
  const seccionesNotas = [{ id: null, titulo: tr('General'), notas: notas.filter(nota => !nota.bloqueId) }, ...bloques.map(bloque => ({ id: bloque.id, titulo: bloque.titulo || bloque.fecha || tr('Bloque'), notas: notas.filter(nota => nota.bloqueId === bloque.id) }))];
  const filaNota = nota => <View key={nota.id} dataSet={{ studyListRow: true, studyDivider: true }} style={{ borderBottomWidth: 1, borderColor: T.line }}><Pressable onPress={() => onAbrirApuntes(nota.id)} accessibilityRole="button" accessibilityLabel={tr('Abrir nota {0}', nota.titulo || tr('sin título'))} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7 }}>
    <FileText size={13} color={T.accent} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{nota.titulo || tr('Sin título')}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{nota.actualizadoEn ? tr('Actualizada {0}', new Date(nota.actualizadoEn).toLocaleDateString(locale)) : nota.creadoEn ? tr('Creada {0}', new Date(nota.creadoEn).toLocaleDateString(locale)) : tr('Sin fecha')}</Text>
    </View>
  </Pressable></View>;

  return <View style={{ gap: 10 }}>
    <View style={{ paddingVertical: 5, gap: 7, borderBottomWidth: 1, borderColor: T.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={tr('Volver a proyectos')} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: T.panel2, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={15} color={T.text} /></Pressable>
        <View style={{ flex: 1, minWidth: compacto ? 120 : 180 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{proyecto.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{asignaturaNombre || tr('Sin asignatura')} · {(bloques.length) === 1 ? tr('1 bloque') : tr('{0} bloques', bloques.length)}</Text></View>
        {mazosProyecto.length > 0 && <Pressable onPress={() => onAbrirMazoProyecto?.(proyecto)} accessibilityRole="button" accessibilityLabel={(mazosProyecto.length === 1 ? tr('1 mazo disponible para {0}', proyecto.nombre) : tr('{0} mazos disponibles para {1}', mazosProyecto.length, proyecto.nombre))} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 6, borderRadius: 8, backgroundColor: 'transparent' }}><Layers3 size={12} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Mazos ·') + ' '}{mazosProyecto.length}</Text></Pressable>}
        <Pressable onPress={onAgregarBloque} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, backgroundColor: T.accent }}><Plus size={12} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Nuevo bloque')}</Text></Pressable>
        <Pressable onPress={onEditar} accessibilityRole="button" style={{ minHeight: 30, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Editar')}</Text></Pressable>
        <Pressable onPress={onEliminarProyecto} accessibilityRole="button" accessibilityLabel={tr('Eliminar proyecto {0}', proyecto.nombre)} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: T.danger + '18' }}><Trash2 size={12} color={T.danger} /></Pressable>
      </View>
      {proyecto.descripcion ? <Text style={{ color: T.muted, fontSize: 12, lineHeight: 14 }}>{proyecto.descripcion}</Text> : null}
    </View>

    <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 12 }}>
      <View style={{ flex: 1.2, minWidth: compacto ? '100%' : 340, paddingVertical: 5, paddingRight: compacto ? 0 : 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Plan de trabajo')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{bloques.length === 1 ? tr('1 bloque') : tr('{0} bloques', bloques.length)} · {sesiones.length === 1 ? tr('1 sesión') : tr('{0} sesiones', sesiones.length)}</Text></View>
        <ScrollView style={{ maxHeight: compacto ? 340 : 520 }} contentContainerStyle={{ gap: 7 }} nestedScrollEnabled>
          {bloques.map(bloque => {
            const tareas = bloque.subtareas || [];
            const hechas = tareas.filter(tarea => tarea.hecha).length;
            const notasBloque = notas.filter(nota => nota.bloqueId === bloque.id);
            const activa = bloque.id === contextoBloqueId;
            return <View key={bloque.id} dataSet={{ studyListRow: true, studyDivider: true, studySelected: activa ? 'true' : 'false' }} style={{ paddingVertical: 8, paddingHorizontal: 4, gap: 6, borderBottomWidth: 1, borderColor: T.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{bloque.titulo || tr('Bloque de estudio')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{fechaCorta(bloque.fecha)}{bloque.dias > 1 ? ` – ${fechaCorta(fechaFinBloque(bloque))}` : ''} · {hechas}/{tareas.length}{' ' + tr('subtareas ·') + ' '}{(notasBloque.length) === 1 ? tr('1 nota') : tr('{0} notas', notasBloque.length)}</Text></View>
                <Pressable onPress={() => onEditarBloque?.(bloque)} accessibilityRole="button" accessibilityLabel={tr('Editar bloque {0}', bloque.titulo || '')} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}><Pencil size={13} color={T.muted} /></Pressable>
              </View>
              {tareas.length ? tareas.map(tarea => <Pressable key={tarea.id} onPress={() => onCambiarSubtarea?.(bloque.id, tarea.id, !tarea.hecha)} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(tarea.hecha) }} aria-checked={Boolean(tarea.hecha)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3, paddingHorizontal: 4 }}><View style={{ width: 15, height: 15, borderRadius: 4, borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha ? <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>✓</Text> : null}</View><Text style={{ flex: 1, color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text></Pressable>) : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin subtareas todavía.')}</Text>}
            </View>;
          })}
          {!bloques.length && <View style={{ padding: 18, alignItems: 'center', gap: 7 }}><Layers3 size={20} color={T.muted} /><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Crea un bloque para organizar el trabajo y sus subtareas.')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onAgregarBloque} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Crear bloque')}</Text></Pressable></View>}
        </ScrollView>
        {proyecto.enlaces?.length > 0 && <View style={{ gap: 5, borderTopWidth: 1, borderColor: T.line, paddingTop: 7 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Enlaces del proyecto ·') + ' '}{proyecto.enlaces.length}</Text>{proyecto.enlaces.map(enlace => <View key={enlace.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}><Link2 size={11} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{enlace.titulo || enlace.url}</Text></View>)}</View>}
      </View>

      <View style={{ flex: 1, minWidth: compacto ? '100%' : 300, paddingVertical: 5, paddingLeft: compacto ? 0 : 12, gap: 8, borderLeftWidth: compacto ? 0 : 1, borderTopWidth: compacto ? 1 : 0, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Notas')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onAbrirApuntes(null)} style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Abrir apuntes')}</Text></Pressable></View>
        <ScrollView style={{ maxHeight: compacto ? 340 : 520 }} contentContainerStyle={{ gap: 8 }} nestedScrollEnabled>
          {seccionesNotas.map(seccion => <View key={seccion.id || 'general'} style={{ gap: 5, paddingVertical: 7, paddingHorizontal: 4, borderBottomWidth: 1, borderColor: T.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Folder size={12} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{seccion.titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{seccion.notas.length}</Text><Pressable onPress={() => onAbrirApuntes(null, { grupoId: seccion.id })} accessibilityRole="button" accessibilityLabel={tr('Crear nota en {0}', seccion.titulo)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 28, paddingHorizontal: 7, borderRadius: 6, backgroundColor: T.accent }}><Plus size={10} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 11, fontWeight: '800' }}>{tr('Nota')}</Text></Pressable></View>
            {seccion.notas.length ? seccion.notas.map(filaNota) : <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 3 }}>{tr('Todavía no hay notas en este espacio.')}</Text>}
          </View>)}
        </ScrollView>
      </View>
    </View>
  </View>;
}
