import { tr } from '../i18n';
// Navegación principal agrupada; los proyectos activos cuelgan de «Proyectos». Cerrada, queda como una tira de iconos.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BotonAccion } from './ElementosBase';
import { BookOpen, CalendarDays, ChevronRight, FolderOpen, House, Layers3, NotebookPen, Pencil, Plus, Search, Settings, Trash2 } from 'lucide-react-native';
import { curva } from '../datos/curva';

export const ANCHO_RIEL = 54;

// «Cursos y proyectos» va al final: su lista crece sin empujar el resto.
const GRUPOS = [
  [tr('Planificación'), [
    ['inicio', tr('Inicio'), House],
    ['calendario', tr('Calendario'), CalendarDays]
  ]],
  [tr('Material de estudio'), [
    ['apuntes', tr('Apuntes'), NotebookPen],
    ['mazos', tr('Mazos'), Layers3]
  ]],
  [tr('Cursos y proyectos'), [
    ['universidad', tr('Universidad'), BookOpen],
    ['proyectos', tr('Proyectos'), FolderOpen]
  ]]
];

export function BarraLateral({
  T, riel, activa, proyectos, expandidos, proyectoId, bloqueId, colorDe,
  onIr, onBuscar, onConfiguracion, onCrearProyecto, onAlternarProyecto, onAbrirProyecto, onAgregarBloque,
  onEditarProyecto, onEliminarProyecto, onEditarBloque, onEliminarBloque
}) {
  const rotulo = texto => <Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{texto}</Text>;
  const entrada = (id, titulo, Icono, alPulsar) => {
    const elegida = activa === id;
    return <Pressable key={id} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={alPulsar} accessibilityRole="button" accessibilityLabel={titulo} title={riel ? titulo : undefined} accessibilityState={{ selected: elegida }} aria-pressed={elegida}
      style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: riel ? 'center' : 'flex-start', gap: 10, paddingHorizontal: riel ? 0 : 10, borderRadius: curva(8) }}>
      <Icono size={riel ? 17 : 15} color={elegida ? T.accent : T.muted} />
      {riel ? null : <Text numberOfLines={1} style={{ flex: 1, color: elegida ? T.text : T.muted, fontSize: 13, fontWeight: elegida ? '800' : '600' }}>{titulo}</Text>}
    </Pressable>;
  };
  const activos = proyectos.filter(proyecto => !proyecto.archivado);

  return <View style={{ flex: 1, backgroundColor: T.panel }}>
    <View style={{ padding: 8, paddingBottom: 0 }}>
      <Pressable onPress={onBuscar} accessibilityRole="button" accessibilityLabel={tr('Buscar en los apuntes')} title="Ctrl + K" dataSet={{ studyPlainButton: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: riel ? 'center' : 'flex-start', gap: 10, paddingHorizontal: riel ? 0 : 10, borderRadius: curva(8), backgroundColor: T.panel2 }}>
        <Search size={riel ? 16 : 14} color={T.muted} />
        {riel ? null : <><Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 12 }}>{tr('Buscar en los apuntes')}</Text><Text style={{ color: T.muted, fontSize: 11 }}>Ctrl K</Text></>}
      </Pressable>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 2 }} showsVerticalScrollIndicator={!riel}>
      {GRUPOS.map(([grupo, lista], indice) => <View key={grupo} style={{ gap: 2 }}>
        {riel ? (indice ? <View style={{ height: 1, backgroundColor: T.line, margin: 8 }} /> : null) : <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingTop: indice ? 14 : 6, paddingBottom: 4 }}>{rotulo(grupo)}</View>}
        {lista.map(([id, titulo, Icono]) => id === 'proyectos' && !riel
          // El «+» va encima de la fila para que la selección ocupe todo el ancho.
          ? <View key={id} dataSet={{ studySeccion: true }}>
            {entrada(id, titulo, Icono, () => onIr(id))}
            <View dataSet={{ studyMas: true, studyVacio: !activos.length ? 'true' : undefined }} style={{ position: 'absolute', right: 4, top: 4 }}><BotonAccion T={T} etiqueta={tr('Crear proyecto')} Icono={Plus} onPress={onCrearProyecto} /></View>
          </View>
          : entrada(id, titulo, Icono, () => onIr(id)))}
      </View>)}
      {riel ? null : <View style={{ marginLeft: 17, paddingLeft: 3, gap: 2, borderLeftWidth: 1, borderColor: T.line }}>
        {activos.map(proyecto => {
          const abierto = Boolean(expandidos[proyecto.id]);
          const bloques = proyecto.bloques || [];
          const color = colorDe(proyecto.color);
          return <View key={proyecto.id} style={{ gap: 2 }}>
            <View dataSet={{ studySeccion: true, studyProjectTreeRow: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 4 }}>
              <Pressable dataSet={{ studyProjectTreeToggle: true }} onPress={() => onAlternarProyecto(proyecto.id)} accessibilityRole="button" aria-expanded={abierto} accessibilityLabel={tr('{0} bloques de {1}', abierto ? tr('Contraer') : tr('Expandir'), proyecto.nombre)} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={13} color={T.muted} style={{ transform: [{ rotate: abierto ? '90deg' : '0deg' }] }} /></Pressable>
              <View style={{ width: 8, height: 8, borderRadius: curva(4), backgroundColor: color }} />
              <Pressable dataSet={{ studyProjectTreeName: true }} onPress={() => onAbrirProyecto(proyecto)} accessibilityRole="button" accessibilityLabel={tr('Abrir notas de {0}', proyecto.nombre)} style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}><Text numberOfLines={1} style={{ color: proyectoId === proyecto.id ? T.text : T.muted, fontSize: 13, fontWeight: proyectoId === proyecto.id ? '800' : '600' }}>{proyecto.nombre}</Text></Pressable>
              <View dataSet={{ studyMas: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Agregar bloque a {0}', proyecto.nombre)} Icono={Plus} onPress={evento => { evento?.stopPropagation?.(); onAgregarBloque(proyecto); }} /></View>
              {/* Solo en el menú de clic derecho: la fila es estrecha. */}
              <View style={{ display: 'none' }}>
                <BotonAccion T={T} etiqueta={tr('Editar {0}', proyecto.nombre)} Icono={Pencil} onPress={() => onEditarProyecto(proyecto)} />
                <BotonAccion T={T} etiqueta={tr('Eliminar {0}', proyecto.nombre)} Icono={Trash2} onPress={() => onEliminarProyecto(proyecto)} peligro />
              </View>
            </View>
            {abierto && bloques.map(bloque => {
              const elegido = bloqueId === bloque.id && proyectoId === proyecto.id;
              const notas = (proyecto.notas || []).filter(nota => nota.bloqueId === bloque.id).length;
              return <View key={bloque.id} dataSet={{ studyZona: true }}><Pressable dataSet={{ studyListRow: true, studySelected: elegido ? 'true' : 'false' }} onPress={() => onAbrirProyecto(proyecto, bloque.id)} accessibilityRole="button" accessibilityState={{ selected: elegido }} aria-pressed={elegido} accessibilityLabel={tr('Abrir notas del bloque {0} de {1}', bloque.titulo || bloque.fecha, proyecto.nombre)} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: 30, paddingHorizontal: 8, borderRadius: curva(7) }}><Text numberOfLines={1} style={{ flex: 1, color: elegido ? T.text : T.muted, fontSize: 12 }}>{bloque.titulo || proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 11 }}>{notas === 1 ? tr('1 nota') : tr('{0} notas', notas)}</Text></Pressable>
                <View style={{ display: 'none' }}>
                  <BotonAccion T={T} etiqueta={tr('Editar bloque {0}', bloque.titulo || '')} Icono={Pencil} onPress={() => onEditarBloque(bloque)} />
                  <BotonAccion T={T} etiqueta={tr('Eliminar bloque {0}', bloque.titulo || '')} Icono={Trash2} onPress={() => onEliminarBloque(bloque)} peligro />
                </View>
              </View>;
            })}
            {abierto && !bloques.length && <Text style={{ color: T.muted, fontSize: 12, marginLeft: 38, paddingVertical: 5 }}>{tr('Aún no tiene bloques.')}</Text>}
          </View>;
        })}
        {!activos.length && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 10, paddingVertical: 5 }}>{tr('Aún no hay proyectos activos.')}</Text>}
      </View>}
    </ScrollView>
    <View style={{ padding: 8, borderTopWidth: 1, borderColor: T.line }}>{entrada('configuracion', tr('Configuración'), Settings, onConfiguracion)}</View>
  </View>;
}
