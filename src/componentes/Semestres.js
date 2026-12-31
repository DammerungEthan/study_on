import { tr } from '../i18n';
// Columna de semestres y materias de Universidad, y diálogo de notas de cada materia.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BotonAccion } from './ElementosBase';
import { BotonDialogo, Dialogo, PieDialogo } from './Dialogo';
import { BookOpen, CheckCircle2, ChevronDown, LayoutDashboard, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { calcularPromedioMateria, calcularPromedioSemestre, leerNumero, validarCalificacion } from '../datos/calificaciones';
import { id } from '../datos/constantes';
import { curva } from '../datos/curva';

export function ColumnaMaterias({ T, C, semestres, pendientes, seleccionada, ancho, onResumen, onElegir, onCrearSemestre, onEliminarSemestre, onAgregarAsignatura, onRenombrarSemestre, onPlegarSemestre, onRenombrarAsignatura, onEliminarAsignatura }) {
  const [agregandoEn, setAgregandoEn] = useState(null);
  const [nuevaAsignatura, setNuevaAsignatura] = useState('');
  const [errorAsignatura, setErrorAsignatura] = useState('');
  // Nombre que se está cambiando: de un semestre o de una materia.
  const [editado, setEditado] = useState(null);
  const guardarNombre = () => {
    if (!editado) return;
    const nombre = editado.nombre.trim();
    const semestre = semestres.find(item => item.id === editado.semestreId);
    if (!nombre || !semestre) { setEditado(null); return; }
    if (!editado.materiaId) onRenombrarSemestre(semestre.id, nombre);
    else {
      const clave = nombre.toLocaleLowerCase('es');
      if ((semestre.asignaturas || []).some(item => item.id !== editado.materiaId && String(item.nombre || '').trim().toLocaleLowerCase('es') === clave)) {
        setEditado({ ...editado, error: tr('Ya hay una materia con ese nombre en este semestre.') });
        return;
      }
      onRenombrarAsignatura(semestre.id, editado.materiaId, nombre);
    }
    setEditado(null);
  };
  const campoNombre = etiqueta => <View style={{ gap: 3 }}>
    <TextInput autoFocus selectTextOnFocus accessibilityLabel={etiqueta} maxLength={120} value={editado.nombre} onChangeText={nombre => setEditado({ ...editado, nombre, error: '' })} onSubmitEditing={guardarNombre} onBlur={guardarNombre}
      onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setEditado(null); }} style={{ minWidth: 0, color: T.text, fontSize: 12, paddingHorizontal: 8, paddingVertical: 7, borderWidth: 1, borderColor: T.lineField, borderRadius: curva(8) }} />
    {editado.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, paddingHorizontal: 9 }}>{editado.error}</Text> : null}
  </View>;
  const acciones = hijos => <View dataSet={{ studyAcciones: true }} style={{ position: 'absolute', right: 2, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 2 }}>{hijos}</View>;
  const agregar = semestre => {
    const nombre = nuevaAsignatura.trim();
    if (!nombre) return;
    const clave = nombre.toLocaleLowerCase('es');
    if ((semestre.asignaturas || []).some(item => String(item.nombre || '').trim().toLocaleLowerCase('es') === clave)) {
      setErrorAsignatura(tr('Ya hay una materia con ese nombre en este semestre.'));
      return;
    }
    onAgregarAsignatura(semestre.id, nombre);
    setNuevaAsignatura('');
  };
  const fila = (clave, nombre, Icono, elegida, alPulsar, cantidad, completada) => <Pressable key={clave} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={alPulsar} accessibilityRole="button" aria-current={elegida ? 'true' : undefined} accessibilityLabel={cantidad ? `${nombre}, ${cantidad === 1 ? tr('1 pendiente') : tr('{0} pendientes', cantidad)}` : nombre} title={nombre} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, borderRadius: curva(8) }}>
    <Icono size={14} color={completada ? T.accent2 : elegida ? T.accent : T.muted} />
    <View dataSet={clave === 'resumen' ? undefined : { studyTitulo: '2' }} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text numberOfLines={1} style={{ flex: 1, color: elegida ? T.text : T.muted, fontSize: 12, fontWeight: elegida ? '800' : '600', textDecorationLine: completada ? 'line-through' : 'none' }}>{nombre}</Text>
    {cantidad ? <Text style={{ color: T.muted, fontSize: 11 }}>{cantidad}</Text> : null}</View>
  </Pressable>;

  return <View accessibilityLabel={tr('Semestres y materias')} style={{ width: ancho, flexShrink: 0, borderRightWidth: 1, borderColor: T.line }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 2 }} keyboardShouldPersistTaps="handled">
      {fila('resumen', tr('Resumen'), LayoutDashboard, !seleccionada, onResumen)}
      {[...semestres].reverse().map((semestre, orden) => {
        const nombre = semestre.nombre || tr('Semestre {0}', semestres.length - orden);
        const materias = semestre.asignaturas || [];
        const plegado = Boolean(semestre.plegado);
        const promedio = materias.some(item => item.evaluaciones?.length) ? calcularPromedioSemestre(materias).toFixed(2) : '';
        return <View key={semestre.id} style={{ gap: 2 }}>
          {editado && editado.semestreId === semestre.id && !editado.materiaId ? <View style={{ paddingTop: 8 }}>{campoNombre(tr('Nombre del semestre'))}</View>
            : <View dataSet={{ studyZona: true }} style={{ marginTop: 6 }}>
              <Pressable accessibilityRole="button" aria-expanded={!plegado} accessibilityLabel={nombre} dataSet={{ studyPlainButton: true }} onPress={() => onPlegarSemestre(semestre.id, !plegado)} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 4, paddingRight: 8 }}>
                <ChevronDown size={12} color={T.muted} style={{ transform: [{ rotate: plegado ? '-90deg' : '0deg' }] }} />
                <View dataSet={{ studyTitulo: '3' }} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{nombre}</Text>
                  {promedio ? <Text accessibilityLabel={tr('Promedio del semestre {0} sobre 5', promedio)} style={{ color: T.accent2Text, fontSize: 11, fontWeight: '800' }}>{promedio}</Text> : null}
                </View>
              </Pressable>
              {acciones(<>
                <BotonAccion T={T} etiqueta={`${tr('Agregar materia')}: ${nombre}`} Icono={Plus} onPress={() => { if (plegado) onPlegarSemestre(semestre.id, false); setAgregandoEn(agregandoEn === semestre.id ? null : semestre.id); setNuevaAsignatura(''); setErrorAsignatura(''); }} />
                <BotonAccion T={T} etiqueta={`${tr('Editar semestre')}: ${nombre}`} Icono={Pencil} onPress={() => setEditado({ semestreId: semestre.id, nombre, error: '' })} />
                <BotonAccion T={T} etiqueta={`${tr('Eliminar semestre')}: ${nombre}`} Icono={Trash2} onPress={() => onEliminarSemestre(semestre)} peligro />
              </>)}
            </View>}
          {!plegado && materias.map(materia => editado?.materiaId === materia.id ? <View key={materia.id}>{campoNombre(tr('Nombre de la materia'))}</View>
            : <View key={materia.id} dataSet={{ studyZona: true }}>
              {fila(materia.id, materia.nombre, materia.completada ? CheckCircle2 : BookOpen, seleccionada === materia.id, () => onElegir(semestre.id, materia.id), pendientes.get(materia.id), materia.completada)}
              {acciones(<>
                <BotonAccion T={T} etiqueta={tr('Editar {0}', materia.nombre)} Icono={Pencil} onPress={() => setEditado({ semestreId: semestre.id, materiaId: materia.id, nombre: materia.nombre, error: '' })} />
                <BotonAccion T={T} etiqueta={tr('Eliminar {0}', materia.nombre)} Icono={Trash2} onPress={() => onEliminarAsignatura(semestre.id, materia.id)} peligro />
              </>)}
            </View>)}
          {agregandoEn === semestre.id && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TextInput autoFocus accessibilityLabel={tr('Agregar materia')} maxLength={120} value={nuevaAsignatura} onChangeText={texto => { setNuevaAsignatura(texto); setErrorAsignatura(''); }} onSubmitEditing={() => agregar(semestre)} blurOnSubmit={false} placeholder={tr('Agregar materia')} placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 0, color: T.text, fontSize: 12, paddingHorizontal: 8, paddingVertical: 8, borderWidth: 1, borderColor: T.line, borderRadius: curva(9) }} />
            <BotonAccion T={T} etiqueta={tr('Agregar materia')} Icono={Plus} onPress={() => agregar(semestre)} />
          </View>}
          {agregandoEn === semestre.id && errorAsignatura ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, paddingHorizontal: 9 }}>{errorAsignatura}</Text> : null}
        </View>;
      })}
      <Pressable onPress={onCrearSemestre} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9, paddingVertical: 9, marginTop: 10 }}><Plus size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Nuevo semestre')}</Text></Pressable>
    </ScrollView>
  </View>;
}

export function DialogoCalificaciones({ T, C, semestre, asignaturaId, onCerrar, onAgregarCalificacion, onEditarCalificacion, onEliminarCalificacion }) {
  const [calificacionEditandoId, setCalificacionEditandoId] = useState(null);
  const [nombreEvaluacion, setNombreEvaluacion] = useState('');
  const [notaEvaluacion, setNotaEvaluacion] = useState('');
  const [porcentajeEvaluacion, setPorcentajeEvaluacion] = useState('');
  const [errorCalificacion, setErrorCalificacion] = useState('');
  const materia = semestre?.asignaturas?.find(item => item.id === asignaturaId);
  const calificacionAbierta = materia ? { asignaturaId: materia.id, nombre: materia.nombre } : null;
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

  const cerrar = () => { limpiarEditorCalificacion(); onCerrar(); };
  if (!calificacionAbierta) return null;
  return <Dialogo T={T} titulo={tr('Notas y porcentajes ·') + ' ' + calificacionAbierta.nombre} conservar={Boolean(nombreEvaluacion || notaEvaluacion || porcentajeEvaluacion)} onCerrar={cerrar}>
          {(() => { const asignatura = semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId); const lista = asignatura?.evaluaciones || []; const resumen = calcularPromedioMateria(lista); return <Text style={{ color: T.accent2Text, fontSize: 12, fontWeight: '700' }}>{tr('Aporte actual:') + ' '}{resumen.promedio.toFixed(2)}/5 · {resumen.porcentajeEvaluado}{tr('% evaluado')}</Text>; })()}
          <ScrollView style={{ maxHeight: 180 }} contentContainerStyle={{ gap: 6 }}>
            {(semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId)?.evaluaciones || []).map(evaluacion => <View key={evaluacion.id} dataSet={{ studyZona: true, studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: T.panel2, borderRadius: curva(8), padding: 8 }}>
              <View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{evaluacion.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{Number(evaluacion.nota).toFixed(2)}/5 · {evaluacion.porcentaje}{tr('% · aporta') + ' '}{(Number(evaluacion.nota) * Number(evaluacion.porcentaje) / 100).toFixed(2)}</Text></View>
              <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Editar {0}', evaluacion.nombre)} Icono={Pencil} onPress={() => empezarEdicionCalificacion(evaluacion)} hitSlop={5} />
              <BotonAccion T={T} etiqueta={tr('Borrar {0}', evaluacion.nombre)} Icono={Trash2} onPress={() => onEliminarCalificacion?.(semestre.id, calificacionAbierta.asignaturaId, evaluacion.id)} peligro hitSlop={5} /></View>
            </View>)}
            {!(semestre?.asignaturas?.find(item => item.id === calificacionAbierta?.asignaturaId)?.evaluaciones || []).length && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Aún no hay notas registradas para esta materia.')}</Text>}
          </ScrollView>
          <View style={{ height: 1, backgroundColor: T.line }} />
          <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{calificacionEditandoId ? tr('Editar nota') : tr('Agregar nota')}</Text>
          <TextInput value={nombreEvaluacion} onChangeText={setNombreEvaluacion} placeholder={tr('Evaluación (parcial, quiz…)')} placeholderTextColor={T.muted} accessibilityLabel={tr('Nombre de evaluación')} style={{ color: T.text, backgroundColor: T.panel2, borderRadius: curva(8), padding: 10 }} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={notaEvaluacion} onChangeText={setNotaEvaluacion} placeholder={tr('Nota (0 a 5)')} placeholderTextColor={T.muted} accessibilityLabel={tr('Nota de 0 a 5')} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, color: T.text, backgroundColor: T.panel2, borderRadius: curva(8), padding: 10 }} />
            <TextInput value={porcentajeEvaluacion} onChangeText={setPorcentajeEvaluacion} placeholder={tr('Porcentaje')} placeholderTextColor={T.muted} accessibilityLabel={tr('Porcentaje de la evaluación')} keyboardType="decimal-pad" style={{ flex: 1, minWidth: 0, color: T.text, backgroundColor: T.panel2, borderRadius: curva(8), padding: 10 }} />
          </View>
          <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Escala 0–5. La suma de porcentajes no puede superar 100%.')}</Text>
          {errorCalificacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorCalificacion}</Text> : null}
          <PieDialogo>
            {calificacionEditandoId ? <BotonDialogo T={T} texto={tr('Cancelar edición')} onPress={limpiarEditorCalificacion} /> : <BotonDialogo T={T} texto={tr('Cerrar')} onPress={cerrar} />}
            <BotonDialogo T={T} principal texto={calificacionEditandoId ? tr('Guardar cambios') : tr('Agregar')} onPress={guardarCalificacion} />
          </PieDialogo>
    </Dialogo>;
}
