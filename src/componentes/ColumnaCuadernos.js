import { tr } from '../i18n';
// Primera columna de Apuntes: materias por semestre y proyectos, para cambiar sin volver atrás.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpen, FolderOpen, NotebookPen, Plus } from 'lucide-react-native';
import { BotonAccion } from './ElementosBase';
import { curva } from '../datos/curva';

export function ColumnaCuadernos({ T, semestres, proyectos, activoId, ancho, onTodas, onAbrir }) {
  const total = [...semestres.flatMap(semestre => semestre.asignaturas || []), ...proyectos].reduce((suma, item) => suma + (item.notas || []).length, 0);
  const fila = (id, nombre, cantidad, Icono, alPulsar, alCrear) => {
    const elegida = activoId === id;
    const boton = <Pressable key={id || 'todas'} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={alPulsar} accessibilityRole="button" aria-current={elegida ? 'true' : undefined} accessibilityLabel={`${nombre}, ${cantidad === 1 ? tr('1 nota') : tr('{0} notas', cantidad)}`} title={nombre} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, borderRadius: curva(8) }}>
      <Icono size={14} color={elegida ? T.accent : T.muted} />
      <Text numberOfLines={1} style={{ flex: 1, color: elegida ? T.text : T.muted, fontSize: 12, fontWeight: elegida ? '800' : '600' }}>{nombre}</Text>
      <Text style={{ color: T.muted, fontSize: 11 }}>{cantidad}</Text>
    </Pressable>;
    if (!alCrear) return boton;
    return <View key={id} dataSet={{ studyZona: true }}>{boton}
      <View style={{ display: 'none' }}><BotonAccion T={T} etiqueta={tr('Crear nota en {0}', nombre)} Icono={Plus} onPress={alCrear} /></View>
    </View>;
  };
  const grupo = (clave, titulo, filas) => filas.length ? <View key={clave} style={{ gap: 2 }}>
    <Text numberOfLines={1} style={{ color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: 9, paddingTop: 14, paddingBottom: 4 }}>{titulo}</Text>
    {filas}
  </View> : null;
  const visibles = proyectos.filter(proyecto => !proyecto.archivado || (proyecto.notas || []).length || proyecto.id === activoId);

  return <View accessibilityLabel={tr('Materias y proyectos')} style={{ width: ancho, flexShrink: 0, borderRightWidth: 1, borderColor: T.line }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 2 }}>
      {fila(null, tr('Todas las notas'), total, NotebookPen, onTodas)}
      {[...semestres].reverse().map((semestre, indice) => grupo(semestre.id, semestre.nombre || tr('Semestre {0}', semestres.length - indice),
        (semestre.asignaturas || []).map(materia => fila(materia.id, materia.nombre, (materia.notas || []).length, BookOpen, () => onAbrir({ asignaturaId: materia.id, notaId: null }), () => onAbrir({ asignaturaId: materia.id, notaId: null, crear: {} })))))}
      {grupo('proyectos', tr('Proyectos'), visibles.map(proyecto => fila(proyecto.id, proyecto.nombre, (proyecto.notas || []).length, FolderOpen, () => onAbrir({ proyectoId: proyecto.id, notaId: null }), () => onAbrir({ proyectoId: proyecto.id, notaId: null, crear: {} }))))}
    </ScrollView>
  </View>;
}
