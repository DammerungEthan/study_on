import { tr } from '../i18n';
// Gestión de semestres y materias de la sección Universidad.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, Layers3, Pencil, Plus, Trash2, X } from 'lucide-react-native';
import { BotonNavegacion, ContenidoDeslizable } from './ElementosBase';
import { calcularPromedioMateria, calcularPromedioSemestre, leerNumero, validarCalificacion } from '../datos/calificaciones';
import { id } from '../datos/constantes';

export function PanelSemestres({
  semestres, activoId, ancho, T, C, onSeleccionar, onCrear, onEliminarSemestre,
  onAgregarAsignatura, onRenombrarAsignatura, onEliminarAsignatura, onAbrirEstudioActivo,
  onAlternarAsignatura, onAbrirAsignatura, onAgregarCalificacion, onEditarCalificacion, onEliminarCalificacion,
  mazosEstudio = []
}) {
  const [nuevaAsignatura, setNuevaAsignatura] = useState('');
  const [errorAsignatura, setErrorAsignatura] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [calificacionAbierta, setCalificacionAbierta] = useState(null);
  const [calificacionEditandoId, setCalificacionEditandoId] = useState(null);
  const [nombreEvaluacion, setNombreEvaluacion] = useState('');
  const [notaEvaluacion, setNotaEvaluacion] = useState('');
  const [porcentajeEvaluacion, setPorcentajeEvaluacion] = useState('');
  const [errorCalificacion, setErrorCalificacion] = useState('');
  const [sentido, setSentido] = useState(1);
  const indice = Math.max(0, semestres.findIndex(semestre => semestre.id === activoId));
  const semestre = semestres[indice];
  useEffect(() => { setNuevaAsignatura(''); setErrorAsignatura(''); }, [semestre?.id]);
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
    const clave = nombre.toLocaleLowerCase('es');
    if ((semestre.asignaturas || []).some(item => String(item.nombre || '').trim().toLocaleLowerCase('es') === clave)) {
      setErrorAsignatura(tr('Ya hay una materia con ese nombre en este semestre.'));
      return;
    }
    onAgregarAsignatura(semestre.id, nombre);
    setNuevaAsignatura('');
  };
  const guardarCalificacion = () => {
    if (!calificacionAbierta) return;
    const asignatura = semestre?.asignaturas?.find(item => item.id === calificacionAbierta.asignaturaId);
    const evaluaciones = asignatura?.evaluaciones || [];
    const evaluacion = { id: calificacionEditandoId || id(), nombre: nombreEvaluacion.trim(), nota: leerNumero(notaEvaluacion), porcentaje: leerNumero(porcentajeEvaluacion) };
    const error = validarCalificacion({ evaluacion, evaluaciones, idEditando: calificacionEditandoId });
    if (error) { setErrorCalificacion(error); return; }
    if (calificacionEditandoId) onEditarCalificacion?.(semestre.id, calificacionAbierta.asignaturaId, evaluacion);
    else onAgregarCalificacion?.(semestre.id, calificacionAbierta.asignaturaId, evaluacion);
    setCalificacionEditandoId(null); setNombreEvaluacion(''); setNotaEvaluacion(''); setPorcentajeEvaluacion(''); setErrorCalificacion('');
  };
  const empezarEdicionCalificacion = evaluacion => {
    setCalificacionEditandoId(evaluacion.id);
    setNombreEvaluacion(evaluacion.nombre || '');
    setNotaEvaluacion(String(evaluacion.nota ?? ''));
    setPorcentajeEvaluacion(String(evaluacion.porcentaje ?? ''));
    setErrorCalificacion('');
  };
  const limpiarEditorCalificacion = () => {
    setCalificacionEditandoId(null); setNombreEvaluacion(''); setNotaEvaluacion(''); setPorcentajeEvaluacion(''); setErrorCalificacion('');
  };

  return <View style={[C.panel, { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, boxShadow: 'none', elevation: 0, width: ancho || 252, minHeight: 236, padding: 14 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Semestres y materias')}</Text>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarSemestre?.(semestre)} disabled={!semestre} accessibilityLabel={tr('Eliminar semestre')} title={tr('Eliminar semestre')} style={{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: semestre ? T.danger + '18' : 'transparent' }}><Trash2 size={13} color={semestre ? T.danger : T.muted} /></Pressable>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onCrear} accessibilityLabel={tr('Crear semestre')} style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '22' }}><Plus size={16} color={T.accent} /></Pressable>
      </View>
    </View>
    {!semestre ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9 }}>
      <Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Crea un semestre para agregar tus materias.')}</Text>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onCrear} style={C.button}><Plus size={14} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Nuevo semestre')}</Text></Pressable>
    </View> : <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Semestre anterior')} onPress={() => mover(-1)} style={{ width: 30, height: 30 }}><ChevronLeft size={15} color={T.text} /></BotonNavegacion>
        <ContenidoDeslizable clave={semestre.id} sentido={sentido} style={{ flex: 1 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 5 }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{semestre.nombre || tr('Semestre {0}', indice + 1)}</Text>{(semestre.asignaturas || []).some(item => item.evaluaciones?.length) ? <Text accessibilityLabel={tr('Promedio del semestre {0} sobre 5', calcularPromedioSemestre(semestre.asignaturas).toFixed(2))} style={{ color: T.accent2Text, fontSize: 12, fontWeight: '800' }}>{calcularPromedioSemestre(semestre.asignaturas).toFixed(2)}/5</Text> : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin notas')}</Text>}</View></ContenidoDeslizable>
        <Text style={{ color: T.muted, fontSize: 12 }}>{indice + 1}/{semestres.length}</Text>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Semestre siguiente')} onPress={() => mover(1)} style={{ width: 30, height: 30 }}><ChevronRight size={15} color={T.text} /></BotonNavegacion>
      </View>
      <View style={{ height: 1, backgroundColor: T.line, marginVertical: 9 }} />
      <ContenidoDeslizable clave={semestre.id} sentido={sentido}>
        <ScrollView style={{ maxHeight: 260 }} contentContainerStyle={{ gap: 5 }} keyboardShouldPersistTaps="handled">
          {(semestre.asignaturas || []).map((asignatura, indiceMateria) => { const cantidadMazos = mazosEstudio.filter(mazo => mazo.vinculoTipo === 'asignatura' && mazo.vinculoId === asignatura.id).length; return <View key={asignatura.id} dataSet={{ studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 5, borderBottomWidth: indiceMateria === semestre.asignaturas.length - 1 ? 0 : 1, borderColor: T.line }}>
            <Pressable onPress={() => onAlternarAsignatura?.(semestre.id, asignatura.id)} accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(asignatura.completada) }} aria-checked={Boolean(asignatura.completada)} accessibilityLabel={`${asignatura.completada ? tr('Marcar pendiente') : tr('Marcar completada')}: ${asignatura.nombre}`} style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: asignatura.completada ? T.accent2 : T.line, backgroundColor: asignatura.completada ? T.accent2 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{asignatura.completada && <Check size={12} color={T.onAccent2} />}</Pressable>
            {editandoId === asignatura.id ? <TextInput autoFocus value={asignatura.nombre} onChangeText={nombre => onRenombrarAsignatura(semestre.id, asignatura.id, nombre)} onBlur={() => setEditandoId(null)} placeholder={tr('Materia')} placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 12, paddingVertical: 8 }} /> : <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onAbrirAsignatura(asignatura.id)} style={{ flex: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '700', textDecorationLine: asignatura.completada ? 'line-through' : 'none' }}>{asignatura.nombre}</Text><BookOpen size={14} color={T.accent} /></Pressable>}
            {(() => { const resumen = calcularPromedioMateria(asignatura.evaluaciones); const conNotas = Boolean(asignatura.evaluaciones?.length); return <Pressable onPress={() => { setCalificacionAbierta({ asignaturaId: asignatura.id, nombre: asignatura.nombre }); limpiarEditorCalificacion(); }} accessibilityRole="button" accessibilityLabel={tr('Ver notas de {0}. {1}', asignatura.nombre, conNotas ? tr('Promedio {0} sobre 5', resumen.promedio.toFixed(2)) : tr('Sin calificaciones'))} title={tr('Notas: {0}% evaluado', resumen.porcentajeEvaluado)} style={{ minWidth: 48, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, paddingVertical: 5, borderRadius: 7, backgroundColor: T.accent + '25' }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{conNotas ? `${resumen.promedio.toFixed(2)}/5` : '—/5'}</Text></Pressable>; })()}
            <Pressable onPress={() => onAbrirEstudioActivo?.(asignatura.id)} accessibilityRole="button" accessibilityLabel={cantidadMazos ? (cantidadMazos === 1 ? tr('1 mazo disponible para {0}', asignatura.nombre) : tr('{0} mazos disponibles para {1}', cantidadMazos, asignatura.nombre)) : tr('Crear mazo para {0}', asignatura.nombre)} title={cantidadMazos ? ((cantidadMazos) === 1 ? tr('1 mazo disponible') : tr('{0} mazos disponibles', cantidadMazos)) : tr('Crear mazo')} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 4 }}><Layers3 size={14} color={cantidadMazos ? T.accent2 : T.muted} />{cantidadMazos > 0 && <Text style={{ color: T.accent2Text, fontSize: 11, fontWeight: '800' }}>{cantidadMazos}</Text>}</Pressable>
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setEditandoId(editandoId === asignatura.id ? null : asignatura.id)} accessibilityLabel={tr('Editar nombre de {0}', asignatura.nombre)} hitSlop={6}><Pencil size={12} color={T.muted} /></Pressable>
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarAsignatura(semestre.id, asignatura.id)} accessibilityLabel={tr('Eliminar {0}', asignatura.nombre)} hitSlop={6}><X size={13} color={T.muted} /></Pressable>
          </View>; })}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TextInput value={nuevaAsignatura} onChangeText={texto => { setNuevaAsignatura(texto); setErrorAsignatura(''); }} onSubmitEditing={agregar} placeholder={tr('Agregar materia')} placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 12, paddingHorizontal: 8, paddingVertical: 8, borderWidth: 1, borderColor: T.line, borderRadius: 9 }} />
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={agregar} accessibilityLabel={tr('Agregar materia')} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, borderRadius: 9 }}><Plus size={15} color={T.onAccent} /></Pressable>
          </View>
          {errorAsignatura ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorAsignatura}</Text> : null}
        </ScrollView>
      </ContenidoDeslizable>
    </>}
    <Modal transparent animationType="fade" visible={Boolean(calificacionAbierta)} onRequestClose={() => { setCalificacionAbierta(null); limpiarEditorCalificacion(); }}>
      <View style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'center', padding: 24 }}>
        <View dataSet={{ studyDialog: true }} style={{ alignSelf: 'center', width: '100%', maxWidth: 430, maxHeight: '90%', padding: 18, borderRadius: 14, backgroundColor: T.panel, gap: 10 }}>
          <Text style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{tr('Notas y porcentajes ·') + ' '}{calificacionAbierta?.nombre}</Text>
          {(() => { const asignatura = semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId); const lista = asignatura?.evaluaciones || []; const resumen = calcularPromedioMateria(lista); return <Text style={{ color: T.accent2Text, fontSize: 12, fontWeight: '700' }}>{tr('Aporte actual:') + ' '}{resumen.promedio.toFixed(2)}/5 · {resumen.porcentajeEvaluado}{tr('% evaluado')}</Text>; })()}
          <ScrollView style={{ maxHeight: 180 }} contentContainerStyle={{ gap: 6 }}>
            {(semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId)?.evaluaciones || []).map(evaluacion => <View key={evaluacion.id} dataSet={{ studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: T.panel2, borderRadius: 8, padding: 8 }}>
              <View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{evaluacion.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{Number(evaluacion.nota).toFixed(2)}/5 · {evaluacion.porcentaje}{tr('% · aporta') + ' '}{(Number(evaluacion.nota) * Number(evaluacion.porcentaje) / 100).toFixed(2)}</Text></View>
              <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => empezarEdicionCalificacion(evaluacion)} accessibilityLabel={tr('Editar {0}', evaluacion.nombre)} hitSlop={5}><Pencil size={13} color={T.accent} /></Pressable>
              <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onEliminarCalificacion?.(semestre.id, calificacionAbierta.asignaturaId, evaluacion.id)} accessibilityLabel={tr('Borrar {0}', evaluacion.nombre)} hitSlop={5}><Trash2 size={13} color={T.danger} /></Pressable>
            </View>)}
            {!(semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId)?.evaluaciones || []).length && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Aún no hay notas registradas para esta materia.')}</Text>}
          </ScrollView>
          <View style={{ height: 1, backgroundColor: T.line }} />
          <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{calificacionEditandoId ? tr('Editar nota') : tr('Agregar nota')}</Text>
          <TextInput value={nombreEvaluacion} onChangeText={setNombreEvaluacion} placeholder={tr('Evaluación (parcial, quiz…)')} placeholderTextColor={T.muted} accessibilityLabel={tr('Nombre de evaluación')} style={{ color: T.text, backgroundColor: T.panel2, borderRadius: 8, padding: 10 }} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={notaEvaluacion} onChangeText={setNotaEvaluacion} placeholder={tr('Nota (0 a 5)')} placeholderTextColor={T.muted} accessibilityLabel={tr('Nota de 0 a 5')} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, color: T.text, backgroundColor: T.panel2, borderRadius: 8, padding: 10 }} />
            <TextInput value={porcentajeEvaluacion} onChangeText={setPorcentajeEvaluacion} placeholder={tr('Porcentaje')} placeholderTextColor={T.muted} accessibilityLabel={tr('Porcentaje de la evaluación')} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, color: T.text, backgroundColor: T.panel2, borderRadius: 8, padding: 10 }} />
          </View>
          <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Escala 0–5. La suma de porcentajes no puede superar 100%.')}</Text>
          {errorCalificacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorCalificacion}</Text> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
            {calificacionEditandoId && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={limpiarEditorCalificacion} style={[C.button, { backgroundColor: T.panel2 }]}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Cancelar edición')}</Text></Pressable>}
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardarCalificacion} style={C.button}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{calificacionEditandoId ? tr('Guardar cambios') : tr('Agregar')}</Text></Pressable>
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setCalificacionAbierta(null); limpiarEditorCalificacion(); }} style={[C.button, { backgroundColor: T.panel2 }]}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Cerrar')}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  </View>;
}
