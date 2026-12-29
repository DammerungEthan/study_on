import { tr } from '../i18n';
// Navegación principal: secciones agrupadas y proyectos activos. Cerrada, queda como una tira de iconos.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpen, CalendarDays, ChevronRight, FolderOpen, House, Layers3, NotebookPen, Plus, Search, Settings } from 'lucide-react-native';

export const ANCHO_RIEL = 54;

const GRUPOS = [
  [tr('Organización'), [
    ['inicio', tr('Inicio'), House],
    ['calendario', tr('Calendario'), CalendarDays],
    ['proyectos', tr('Proyectos'), FolderOpen]
  ]],
  [tr('Estudio'), [
    ['universidad', tr('Universidad'), BookOpen],
    ['apuntes', tr('Apuntes'), NotebookPen],
    ['mazos', tr('Mazos'), Layers3]
  ]]
];

export function BarraLateral({
  T, riel, activa, proyectos, expandidos, proyectoId, bloqueId, colorDe,
  onIr, onMazos, onBuscar, onConfiguracion, onCrearProyecto, onAlternarProyecto, onAbrirProyecto, onAgregarBloque
}) {
  const rotulo = texto => <Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{texto}</Text>;
  const entrada = (id, titulo, Icono, alPulsar) => {
    const elegida = activa === id;
    return <Pressable key={id} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={alPulsar} accessibilityRole="button" accessibilityLabel={titulo} title={riel ? titulo : undefined} accessibilityState={{ selected: elegida }} aria-pressed={elegida}
      style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: riel ? 'center' : 'flex-start', gap: 10, paddingHorizontal: riel ? 0 : 10, borderRadius: 8 }}>
      <Icono size={riel ? 17 : 15} color={elegida ? T.accent : T.muted} />
      {riel ? null : <Text numberOfLines={1} style={{ flex: 1, color: elegida ? T.text : T.muted, fontSize: 13, fontWeight: elegida ? '800' : '600' }}>{titulo}</Text>}
    </Pressable>;
  };
  const activos = proyectos.filter(proyecto => !proyecto.archivado);

  return <View style={{ flex: 1, backgroundColor: T.panel }}>
    <View style={{ padding: 8, paddingBottom: 0 }}>
      <Pressable onPress={onBuscar} accessibilityRole="button" accessibilityLabel={tr('Buscar en los apuntes')} title="Ctrl + K" dataSet={{ studyPlainButton: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: riel ? 'center' : 'flex-start', gap: 10, paddingHorizontal: riel ? 0 : 10, borderRadius: 8, backgroundColor: T.panel2 }}>
        <Search size={riel ? 16 : 14} color={T.muted} />
        {riel ? null : <><Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 12 }}>{tr('Buscar en los apuntes')}</Text><Text style={{ color: T.muted, fontSize: 11 }}>Ctrl K</Text></>}
      </Pressable>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 2 }} showsVerticalScrollIndicator={!riel}>
      {GRUPOS.map(([grupo, lista], indice) => <View key={grupo} style={{ gap: 2 }}>
        {riel ? (indice ? <View style={{ height: 1, backgroundColor: T.line, margin: 8 }} /> : null) : <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingTop: 12, paddingBottom: 4 }}>{rotulo(grupo)}</View>}
        {lista.map(([id, titulo, Icono]) => entrada(id, titulo, Icono, id === 'mazos' ? onMazos : () => onIr(id)))}
      </View>)}
      {riel ? null : <>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 4, paddingTop: 12 }}>
          {rotulo(tr('Proyectos activos'))}
          <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onCrearProyecto} accessibilityLabel={tr('Crear proyecto')} title={tr('Crear proyecto')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Plus size={14} color={T.accent} /></Pressable>
        </View>
        {activos.map(proyecto => {
          const abierto = Boolean(expandidos[proyecto.id]);
          const bloques = proyecto.bloques || [];
          const color = colorDe(proyecto.color);
          return <View key={proyecto.id} style={{ gap: 2 }}>
            <View dataSet={{ studyProjectTreeRow: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 4 }}>
              <Pressable dataSet={{ studyProjectTreeToggle: true }} onPress={() => onAlternarProyecto(proyecto.id)} accessibilityRole="button" aria-expanded={abierto} accessibilityLabel={tr('{0} bloques de {1}', abierto ? tr('Contraer') : tr('Expandir'), proyecto.nombre)} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={13} color={T.muted} style={{ transform: [{ rotate: abierto ? '90deg' : '0deg' }] }} /></Pressable>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
              <Pressable dataSet={{ studyProjectTreeName: true }} onPress={() => onAbrirProyecto(proyecto)} accessibilityRole="button" accessibilityLabel={tr('Abrir notas de {0}', proyecto.nombre)} style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}><Text numberOfLines={1} style={{ color: proyectoId === proyecto.id ? T.text : T.muted, fontSize: 13, fontWeight: proyectoId === proyecto.id ? '800' : '600' }}>{proyecto.nombre}</Text></Pressable>
              <Pressable dataSet={{ studyProjectTreeAdd: true }} onPress={evento => { evento.stopPropagation?.(); onAgregarBloque(proyecto); }} accessibilityRole="button" accessibilityLabel={tr('Agregar bloque a {0}', proyecto.nombre)} title={tr('Agregar bloque')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><Plus size={13} color={T.muted} /></Pressable>
            </View>
            {abierto && bloques.map(bloque => {
              const elegido = bloqueId === bloque.id && proyectoId === proyecto.id;
              const notas = (proyecto.notas || []).filter(nota => nota.bloqueId === bloque.id).length;
              return <Pressable key={bloque.id} dataSet={{ studyListRow: true, studySelected: elegido ? 'true' : 'false' }} onPress={() => onAbrirProyecto(proyecto, bloque.id)} accessibilityRole="button" accessibilityState={{ selected: elegido }} aria-pressed={elegido} accessibilityLabel={tr('Abrir notas del bloque {0} de {1}', bloque.titulo || bloque.fecha, proyecto.nombre)} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: 34, paddingHorizontal: 8, borderRadius: 7 }}><Text numberOfLines={1} style={{ flex: 1, color: elegido ? T.text : T.muted, fontSize: 12 }}>{bloque.titulo || proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 11 }}>{notas === 1 ? tr('1 nota') : tr('{0} notas', notas)}</Text></Pressable>;
            })}
            {abierto && !bloques.length && <Text style={{ color: T.muted, fontSize: 12, marginLeft: 42, paddingVertical: 5 }}>{tr('Aún no tiene bloques.')}</Text>}
          </View>;
        })}
        {!activos.length && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 10 }}>{tr('Aún no hay proyectos activos.')}</Text>}
      </>}
    </ScrollView>
    <View style={{ padding: 8, borderTopWidth: 1, borderColor: T.line }}>{entrada('configuracion', tr('Configuración'), Settings, onConfiguracion)}</View>
  </View>;
}
