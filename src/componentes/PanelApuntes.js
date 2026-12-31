import { tr, locale } from '../i18n';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BookOpen, Folder, FolderOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react-native';
import { ListaMaterias } from './ListaMaterias';
import { buscarNotas, reunirNotas } from '../datos/busquedaNotas';
import { curva } from '../datos/curva';
import { BotonAccion, BotonCabecera } from './ElementosBase';
import { Opcion } from './PantallaApuntes';

const POR_TANDA = 50;

export function PanelApuntes({ T, semestres, proyectos, contenidos, onAbrir, onCrear, accionesDeNota }) {
  const [consulta, setConsulta] = useState('');
  const [eligiendo, setEligiendo] = useState(false);
  const [materiaId, setMateriaId] = useState('');
  const [renombrando, setRenombrando] = useState(null);
  const [moviendo, setMoviendo] = useState(null);
  const [error, setError] = useState('');
  const [limite, setLimite] = useState(POR_TANDA);
  const notas = useMemo(() => reunirNotas(semestres, proyectos, contenidos), [semestres, proyectos, contenidos]);
  const resultados = useMemo(() => buscarNotas(notas, consulta), [notas, consulta]);
  // Las materias más recientes primero.
  const materias = useMemo(() => [...semestres].reverse().flatMap(semestre => (semestre.asignaturas || []).map(asignatura => ({ ...asignatura, semestre: semestre.nombre }))), [semestres]);
  const materiaElegida = materias.some(materia => materia.id === materiaId) ? materiaId : materias[0]?.id;

  const guardarNombre = nota => {
    const titulo = renombrando?.titulo.trim();
    const fallo = titulo && titulo !== nota.titulo ? accionesDeNota(nota)?.onTitulo(nota.id, titulo) || '' : '';
    setError(fallo);
    if (!fallo) setRenombrando(null);
  };

  return <View style={{ width: '100%', maxWidth: 860, alignSelf: 'center', gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <View>
        <Text accessibilityRole="header" style={{ color: T.text, fontSize: 20, fontWeight: '900' }}>{tr('Apuntes')}</Text>
        <Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{notas.length === 1 ? tr('1 nota') : tr('{0} notas', notas.length)}{' ' + tr('de materias y proyectos')}</Text>
      </View>
      <BotonCabecera T={T} principal Icono={Plus} texto={tr('Nueva nota')} accessibilityState={{ expanded: eligiendo }} aria-expanded={eligiendo} onPress={() => setEligiendo(valor => !valor)} />
    </View>
    {eligiendo && <View style={{ gap: 6, paddingBottom: 10, borderBottomWidth: 1, borderColor: T.line }}>
      <Text style={{ color: T.muted, fontSize: 12 }}>{materias.length ? tr('¿De qué materia es?') : tr('Agrega primero una materia en Universidad. Las notas de proyecto se crean desde cada proyecto.')}</Text>
      {materias.length > 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ListaMaterias T={T} materias={materias} valor={materiaElegida} etiqueta={tr('¿De qué materia es?')} onChange={setMateriaId} style={{ width: 'auto', flex: 1, minWidth: 0 }} />
        <BotonCabecera T={T} principal texto={tr('Crear nota')} onPress={() => { setEligiendo(false); onCrear(materiaElegida); }} />
      </View>}
    </View>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View dataSet={{ studyCajaBusqueda: true }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 11, borderRadius: curva(9), backgroundColor: T.input }}>
      <Search size={15} color={T.muted} />
      <TextInput autoFocus dataSet={{ studyNotesSearch: true }} value={consulta} onChangeText={valor => { setConsulta(valor); setLimite(POR_TANDA); }} onSubmitEditing={() => resultados[0] && onAbrir(resultados[0])} accessibilityLabel={tr('Buscar en los apuntes')} placeholder={tr('Buscar por título, texto o materia')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 0, minHeight: 38, color: T.text, fontSize: 13, backgroundColor: 'transparent', borderWidth: 0 }} />
      </View>
      {consulta ? <Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12 }}>{resultados.length === 1 ? tr('1 resultado') : tr('{0} resultados', resultados.length)}</Text> : null}
    </View>
    <View>
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, paddingVertical: 6 }}>{error}</Text> : null}
      {resultados.slice(0, limite).map(nota => {
        const Icono = nota.tipo === 'proyecto' ? FolderOpen : BookOpen;
        const fecha = nota.fecha ? new Date(nota.fecha).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        const clave = `${nota.tipo}-${nota.asignaturaId || nota.proyectoId}-${nota.id}`;
        const acciones = accionesDeNota(nota);
        // Mover es entre carpetas (y bloques) de la misma materia o proyecto.
        const destinos = acciones?.grupos.length ? [{ id: null, nombre: nota.tipo === 'proyecto' ? tr('General') : tr('Sin carpeta') }, ...acciones.grupos] : [];
        const actual = acciones?.notas.find(item => item.id === nota.id);
        return <View key={clave} dataSet={{ studyZona: true }} style={{ borderBottomWidth: 1, borderColor: T.line }}>
          {renombrando?.clave === clave ? <TextInput autoFocus selectTextOnFocus value={renombrando.titulo} maxLength={80} onChangeText={titulo => setRenombrando({ clave, titulo })} onSubmitEditing={() => guardarNombre(nota)} onBlur={() => guardarNombre(nota)}
            onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') { setError(''); setRenombrando(null); } }} accessibilityLabel={tr('Título de la nota')} style={{ minHeight: 36, marginVertical: 8, paddingHorizontal: 10, borderRadius: curva(8), borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 13 }} />
          : <View>
            <Pressable dataSet={{ studyListRow: true }} onPress={() => onAbrir(nota)} accessibilityRole="button" accessibilityLabel={`${nota.titulo}, ${nota.origen}`} style={{ flexDirection: 'row', gap: 11, paddingVertical: 11, paddingLeft: 8, paddingRight: 100 }}>
              <View style={{ paddingTop: 2 }}><Icono size={15} color={T.accent} /></View>
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text numberOfLines={1} style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{nota.titulo}</Text>
                <Text numberOfLines={2} style={{ color: T.muted, fontSize: 12, lineHeight: 17 }}>{nota.fragmento || tr('Nota vacía')}</Text>
                <Text numberOfLines={1} style={{ color: T.accentText, fontSize: 12 }}>{nota.origen}{fecha ? ` · ${fecha}` : ''}</Text>
              </View>
            </Pressable>
            <View dataSet={{ studyAcciones: true }} style={{ position: 'absolute', right: 4, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <BotonAccion T={T} etiqueta={tr('Editar nombre de {0}', nota.titulo)} Icono={Pencil} onPress={() => { setError(''); setRenombrando({ clave, titulo: nota.titulo }); }} />
              {destinos.length > 0 && <BotonAccion T={T} etiqueta={tr('Mover {0}', nota.titulo)} Icono={Folder} onPress={() => setMoviendo(valor => valor === clave ? null : clave)} />}
              <BotonAccion T={T} etiqueta={tr('Mover {0} a papelera', nota.titulo)} Icono={Trash2} onPress={() => acciones?.onPapelera(actual || nota)} peligro />
            </View>
          </View>}
          {moviendo === clave && actual && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, paddingBottom: 8, paddingHorizontal: 8 }}>{destinos.map(destino => <Opcion key={destino.id || 'general'} T={T} texto={destino.nombre} activa={acciones.grupoDe(actual) === destino.id} onPress={() => { const fallo = acciones.onMover(nota.id, destino.id, null) || ''; setError(fallo); if (!fallo) setMoviendo(null); }} />)}</View>}
        </View>;
      })}
      {resultados.length > limite && <Pressable onPress={() => setLimite(valor => valor + POR_TANDA)} accessibilityRole="button" style={{ alignSelf: 'center', padding: 11 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Ver más')}</Text></Pressable>}
      {!resultados.length && <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 14, textAlign: 'center' }}>{consulta ? tr('Ninguna nota coincide con la búsqueda.') : tr('Aún no tienes apuntes. Crea el primero con «Nueva nota».')}</Text>}
    </View>
  </View>;
}
