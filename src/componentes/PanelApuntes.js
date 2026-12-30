import { tr, locale } from '../i18n';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BookOpen, FolderOpen, Plus, Search } from 'lucide-react-native';
import { ListaMaterias } from './ListaMaterias';
import { buscarNotas, reunirNotas } from '../datos/busquedaNotas';
import { curva } from '../datos/curva';

const POR_TANDA = 50;

export function PanelApuntes({ T, semestres, proyectos, contenidos, onAbrir, onCrear }) {
  const [consulta, setConsulta] = useState('');
  const [eligiendo, setEligiendo] = useState(false);
  const [materiaId, setMateriaId] = useState('');
  const [limite, setLimite] = useState(POR_TANDA);
  const notas = useMemo(() => reunirNotas(semestres, proyectos, contenidos), [semestres, proyectos, contenidos]);
  const resultados = useMemo(() => buscarNotas(notas, consulta), [notas, consulta]);
  // Las materias más recientes primero.
  const materias = useMemo(() => [...semestres].reverse().flatMap(semestre => (semestre.asignaturas || []).map(asignatura => ({ ...asignatura, semestre: semestre.nombre }))), [semestres]);
  const materiaElegida = materias.some(materia => materia.id === materiaId) ? materiaId : materias[0]?.id;

  return <View style={{ width: '100%', maxWidth: 860, alignSelf: 'center', gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <View>
        <Text accessibilityRole="header" style={{ color: T.text, fontSize: 20, fontWeight: '900' }}>{tr('Apuntes')}</Text>
        <Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{notas.length === 1 ? tr('1 nota') : tr('{0} notas', notas.length)}{' ' + tr('de materias y proyectos')}</Text>
      </View>
      <Pressable onPress={() => setEligiendo(valor => !valor)} accessibilityRole="button" accessibilityState={{ expanded: eligiendo }} aria-expanded={eligiendo} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, borderRadius: curva(9), backgroundColor: T.accent }}>
        <Plus size={14} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Nueva nota')}</Text>
      </Pressable>
    </View>
    {eligiendo && <View style={{ gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderColor: T.line }}>
      <Text style={{ color: T.muted, fontSize: 12 }}>{materias.length ? tr('¿De qué materia es?') : tr('Agrega primero una materia en Universidad. Las notas de proyecto se crean desde cada proyecto.')}</Text>
      {materias.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ListaMaterias T={T} materias={materias} valor={materiaElegida} etiqueta={tr('¿De qué materia es?')} onChange={setMateriaId} style={{ width: 'auto', flex: 1, minWidth: 0 }} />
        <Pressable onPress={() => { setEligiendo(false); onCrear(materiaElegida); }} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 13, borderRadius: curva(9), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Crear nota')}</Text></Pressable>
      </View>}
    </View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Search size={15} color={T.muted} />
      <TextInput autoFocus dataSet={{ studyNotesSearch: true }} value={consulta} onChangeText={valor => { setConsulta(valor); setLimite(POR_TANDA); }} onSubmitEditing={() => resultados[0] && onAbrir(resultados[0])} accessibilityLabel={tr('Buscar en los apuntes')} placeholder={tr('Buscar por título, texto o materia')} placeholderTextColor={T.muted} style={{ flex: 1, minHeight: 38, paddingHorizontal: 11, borderRadius: curva(9), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2, color: T.text, fontSize: 13 }} />
      {consulta ? <Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12 }}>{resultados.length === 1 ? tr('1 resultado') : tr('{0} resultados', resultados.length)}</Text> : null}
    </View>
    <View>
      {resultados.slice(0, limite).map(nota => {
        const Icono = nota.tipo === 'proyecto' ? FolderOpen : BookOpen;
        const fecha = nota.fecha ? new Date(nota.fecha).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        return <Pressable key={`${nota.tipo}-${nota.asignaturaId || nota.proyectoId}-${nota.id}`} dataSet={{ studyListRow: true }} onPress={() => onAbrir(nota)} accessibilityRole="button" accessibilityLabel={`${nota.titulo}, ${nota.origen}`} style={{ flexDirection: 'row', gap: 11, paddingVertical: 11, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: T.line }}>
          <View style={{ paddingTop: 2 }}><Icono size={15} color={T.accent} /></View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text numberOfLines={1} style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{nota.titulo}</Text>
            <Text numberOfLines={2} style={{ color: T.muted, fontSize: 12, lineHeight: 17 }}>{nota.fragmento || tr('Nota vacía')}</Text>
            <Text numberOfLines={1} style={{ color: T.accentText, fontSize: 12 }}>{nota.origen}{fecha ? ` · ${fecha}` : ''}</Text>
          </View>
        </Pressable>;
      })}
      {resultados.length > limite && <Pressable onPress={() => setLimite(valor => valor + POR_TANDA)} accessibilityRole="button" style={{ alignSelf: 'center', padding: 11 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Ver más')}</Text></Pressable>}
      {!resultados.length && <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 14, textAlign: 'center' }}>{consulta ? tr('Ninguna nota coincide con la búsqueda.') : tr('Aún no tienes apuntes. Crea el primero con «Nueva nota».')}</Text>}
    </View>
  </View>;
}
