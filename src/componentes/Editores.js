import { tr } from '../i18n';
// Formularios para proyectos, eventos, tareas y bloques.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { GripVertical, Plus, Timer, Trash2, X } from 'lucide-react-native';
import { COLORES_PROYECTO, fechaValida } from '../datos/constantes';
import { CasillaVerificacion, estiloEtiqueta, Etiqueta } from './ElementosBase';
import { CampoFecha } from './CampoFecha';
import { validarBloqueProyecto, validarProyecto } from '../datos/validacionesProyectos';
import { COLORES_EVENTO, FRECUENCIAS_EVENTO, MAX_EVENTOS_REPETIDOS } from '../datos/eventosCalendario';

function SelectorAsignatura({ asignaturas = [], valor, T, onChange }) {
  if (!asignaturas.length) return null;
  const opciones = [{ id: '', nombre: tr('Sin asignatura') }, ...asignaturas];
  return <><Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>{tr('Asignatura')}</Text><View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  }}>{opciones.map(a => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={a.id || 'ninguna'} onPress={() => onChange(a.id || null)} style={{
      paddingHorizontal: 9,
      paddingVertical: 7,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: (valor || '') === a.id ? T.accent : T.line,
      backgroundColor: (valor || '') === a.id ? T.accent + '18' : T.panel2
    }}><Text style={{
        fontSize: 12,
        color: (valor || '') === a.id ? T.accentText : T.text,
        fontWeight: '700'
      }}>{a.nombre}</Text></Pressable>)}</View></>;
}

export function EditorProyecto({
  value,
  asignaturas,
  proyectos = [],
  T,
  C,
  onSave,
  onClose
}) {
  const [v, setV] = useState({
    ...value
  });
  const [error, setError] = useState('');
  const guardar = () => {
    const mensaje = validarProyecto({ proyecto: v, proyectos, asignaturas, idEditando: v.id });
    setError(mensaje);
    if (!mensaje) onSave({ ...v, nombre: v.nombre.trim(), descripcion: (v.descripcion || '').trim() });
  };
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={estiloEtiqueta(T)}>{tr('Nombre')}</Text><TextInput value={v.nombre || ''} maxLength={80} onChangeText={nombre => { setV({
      ...v,
      nombre
    }); setError(''); }} placeholder={tr('Ej. Biología')} placeholderTextColor={T.muted} style={C.input} /><Text style={{ color: T.muted, fontSize: 12, textAlign: 'right', marginTop: 3 }}>{(v.nombre || '').length}/80</Text><Text style={[estiloEtiqueta(T), {
      marginTop: 15
    }]}>{tr('Descripción')}</Text><TextInput value={v.descripcion || ''} maxLength={2000} onChangeText={descripcion => setV({
      ...v,
      descripcion
    })} placeholder={tr('¿Qué quieres conseguir?')} placeholderTextColor={T.muted} style={[C.input, {
      height: 85,
      textAlignVertical: 'top'
    }]} multiline /><Text style={{ color: T.muted, fontSize: 12, textAlign: 'right', marginTop: 3 }}>{(v.descripcion || '').length}/2000</Text><SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => { setV({ ...v, asignaturaId }); setError(''); }} /><Text style={[estiloEtiqueta(T), {
      marginTop: 15
    }]}>{tr('Color')}</Text><View style={{
      flexDirection: 'row',
      gap: 10
    }}>{COLORES_PROYECTO.map(k => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={k} onPress={() => setV({
        ...v,
        color: k
      })} style={{
        width: 34,
        height: 34,
        borderRadius: 12,
        backgroundColor: T[k],
        borderWidth: v.color === k ? 3 : 0,
        borderColor: T.text
      }} />)}</View>{error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginTop: 10 }}>{error}</Text> : null}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardar} style={[C.button, {
      marginTop: 22
    }]}><Text style={{
        color: T.onAccent,
        fontWeight: '700'
      }}>{tr('Guardar proyecto')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>{tr('Cancelar')}</Text></Pressable></ScrollView>;
}

export function EditorEventoSemana({
  value,
  asignaturas,
  T,
  C,
  onSave,
  onDelete,
  onClose
}) {
  const [v, setV] = useState({
    frecuenciaRepeticion: 'nunca', cantidadRepeticiones: 2, color: COLORES_EVENTO[0], ...value
  });
  const [confirmarEliminacionSerie, setConfirmarEliminacionSerie] = useState(false);
  const [confirmarEliminacionEvento, setConfirmarEliminacionEvento] = useState(false);
  const cambiar = (clave, valor) => setV(actual => ({ ...actual, [clave]: valor }));
  const cambiarFecha = fecha => setV(actual => ({ ...actual, fecha, ...(fechaValida(fecha) ? { fechaOriginalInvalida: undefined } : {}) }));
  const frecuencia = FRECUENCIAS_EVENTO.includes(v.frecuenciaRepeticion) ? v.frecuenciaRepeticion : 'nunca';
  const alcanceSerie = v.alcanceSerie || 'serie';
  const frecuencias = [['nunca', tr('No repetir')], ['diaria', tr('Diaria')], ['semanal', tr('Semanal')], ['mensual', tr('Mensual')]];
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 12 }}>
    <Text style={estiloEtiqueta(T)}>{tr('Nombre del evento')}</Text>
    <TextInput value={v.titulo || ''} maxLength={120} onChangeText={titulo => cambiar('titulo', titulo)} placeholder={tr('Ej. Estudiar cálculo')} placeholderTextColor={T.muted} style={C.input} />
    <Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>{tr('Fecha')}</Text>
    {v.fechaOriginalInvalida && <Text style={{ color: T.orangeText, fontSize: 12, marginBottom: 5 }}>{tr('La fecha original “')}{v.fechaOriginalInvalida}{tr('” era inválida. Corrígela para quitar el aviso.')}</Text>}
    <CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} />
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
      <View style={{ flex: 1 }}><Text style={estiloEtiqueta(T)}>{tr('Desde')}</Text><TextInput value={v.horaInicio || ''} onChangeText={horaInicio => cambiar('horaInicio', horaInicio)} placeholder="09:00" placeholderTextColor={T.muted} style={C.input} /></View>
      <View style={{ flex: 1 }}><Text style={estiloEtiqueta(T)}>{tr('Fin')}</Text><TextInput value={v.horaFin || ''} onChangeText={horaFin => cambiar('horaFin', horaFin)} placeholder="10:00" placeholderTextColor={T.muted} style={C.input} /></View>
    </View>
    <SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => cambiar('asignaturaId', asignaturaId)} />
    <Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>{tr('Color del evento')}</Text>
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
      {COLORES_EVENTO.map(color => <Pressable key={color} onPress={() => cambiar('color', color)} accessibilityRole="radio" accessibilityLabel={tr('Color {0}', color)} accessibilityState={{ selected: v.color === color }} aria-checked={v.color === color} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: color, borderWidth: v.color === color ? 3 : 0, borderColor: T.text }} />)}
    </View>
    {v.serieId && <View style={{ marginTop: 12 }}><Text style={estiloEtiqueta(T)}>{tr('Aplicar cambios')}</Text><View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
      {[['serie', tr('Toda la serie')], ['solo', tr('Solo este evento')]].map(([valor, titulo]) => <Pressable key={valor} onPress={() => cambiar('alcanceSerie', valor)} accessibilityRole="radio" accessibilityState={{ selected: alcanceSerie === valor }} aria-checked={alcanceSerie === valor} style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: alcanceSerie === valor ? T.accent + '25' : T.panel2 }}><Text style={{ color: alcanceSerie === valor ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}
    </View></View>}
    {(!v.serieId || alcanceSerie === 'serie') && <><Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>{tr('Repetir')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 5 }}>
        {frecuencias.map(([valor, titulo]) => <Pressable key={valor} onPress={() => cambiar('frecuenciaRepeticion', valor)} accessibilityRole="radio" accessibilityState={{ selected: frecuencia === valor }} aria-checked={frecuencia === valor} style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: frecuencia === valor ? T.accent + '25' : T.panel2 }}><Text style={{ color: frecuencia === valor ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}
      </View>
      {frecuencia !== 'nunca' && <View style={{ marginTop: 8 }}><Text style={{ color: T.muted, fontSize: 12, marginBottom: 4 }}>{tr('Número de eventos, incluido este (máximo') + ' '}{MAX_EVENTOS_REPETIDOS})</Text><TextInput value={String(v.cantidadRepeticiones ?? 2)} onChangeText={cantidadRepeticiones => cambiar('cantidadRepeticiones', cantidadRepeticiones)} keyboardType="number-pad" inputMode="numeric" maxLength={2} style={[C.input, { maxWidth: 100 }]} /></View>}
    </>}
    <Pressable onPress={() => onSave({ ...v, alcanceSerie })} accessibilityRole="button" style={[C.button, { marginTop: 20 }]}><Text style={{ color: T.onAccent, fontWeight: '700' }}>{tr('Guardar evento')}</Text></Pressable>
    {v.id && !confirmarEliminacionSerie && !confirmarEliminacionEvento && <Pressable onPress={() => v.serieId && alcanceSerie === 'serie' ? setConfirmarEliminacionSerie(true) : setConfirmarEliminacionEvento(true)} accessibilityRole="button" style={[C.button, { marginTop: 8, backgroundColor: T.danger + '22' }]}><Trash2 size={14} color={T.danger} /><Text style={{ color: T.dangerText, fontWeight: '700' }}>{v.serieId && alcanceSerie === 'serie' ? tr('Eliminar toda la serie') : tr('Eliminar evento')}</Text></Pressable>}
    {confirmarEliminacionEvento && <View style={{ marginTop: 9, padding: 10, borderRadius: 9, backgroundColor: T.danger + '12' }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('¿Eliminar solo este evento? Esta acción no se puede deshacer.')}</Text><View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}><Pressable onPress={() => setConfirmarEliminacionEvento(false)} accessibilityRole="button" style={{ padding: 8 }}><Text style={{ color: T.muted }}>{tr('Cancelar')}</Text></Pressable><Pressable onPress={() => onDelete('solo')} accessibilityRole="button" style={{ padding: 8, borderRadius: 7, backgroundColor: T.danger }}><Text style={{ color: T.onDanger, fontWeight: '700' }}>{tr('Eliminar evento')}</Text></Pressable></View></View>}
    {confirmarEliminacionSerie && <View style={{ marginTop: 9, padding: 10, borderRadius: 9, backgroundColor: T.danger + '12' }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Se eliminarán') + ' '}{v.cantidadRepeticiones}{' ' + tr('eventos de esta serie. Esta acción no se puede deshacer.')}</Text><View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}><Pressable onPress={() => setConfirmarEliminacionSerie(false)} accessibilityRole="button" style={{ padding: 8 }}><Text style={{ color: T.muted }}>{tr('Cancelar')}</Text></Pressable><Pressable onPress={() => onDelete('serie')} accessibilityRole="button" style={{ padding: 8, borderRadius: 7, backgroundColor: T.danger }}><Text style={{ color: T.onDanger, fontWeight: '700' }}>{tr('Eliminar serie')}</Text></Pressable></View></View>}
    <Pressable onPress={onClose} accessibilityRole="button" style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: T.muted }}>{tr('Cancelar')}</Text></Pressable>
  </ScrollView>;
}

export function EditorBloque({
  value,
  proyectos,
  T,
  C,
  onSave,
  onDelete,
  onClose
}) {
  const [v, setV] = useState({
    ...value
  });
  const [error, setError] = useState('');
  const cambiarFecha = fecha => setV(actual => ({ ...actual, fecha, ...(fechaValida(fecha) ? { fechaOriginalInvalida: undefined } : {}) }));
  const guardar = () => {
    const mensaje = validarBloqueProyecto({ bloque: v, proyectos });
    setError(mensaje);
    if (!mensaje) onSave({ ...v, dias: Number(v.dias), titulo: (v.titulo || '').trim() });
  };
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={estiloEtiqueta(T)}>{tr('Proyecto')}</Text><View style={{
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
      marginBottom: 15
    }}>{proyectos.map(p => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={p.id} onPress={() => setV({
        ...v,
        proyectoId: p.id
      })} style={{
        padding: 9,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: v.proyectoId === p.id ? T.accent : T.line
      }}><Text style={{
          color: v.proyectoId === p.id ? T.accentText : T.text,
          fontSize: 12,
          fontWeight: '700'
        }}>{p.nombre}</Text></Pressable>)}</View><Text style={estiloEtiqueta(T)}>{tr('Título')}</Text><TextInput value={v.titulo || ''} onChangeText={titulo => setV({
      ...v,
      titulo
    })} placeholder={tr('Ej. Repasar capítulo 2')} placeholderTextColor={T.muted} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>{tr('Día de inicio (AAAA-MM-DD)')}</Text>{v.fechaOriginalInvalida && <Text style={{ color: T.orangeText, fontSize: 12, marginBottom: 5 }}>{tr('La fecha original “')}{v.fechaOriginalInvalida}{tr('” era inválida. Corrígela para quitar el aviso.')}</Text>}<CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>{tr('Duración (días)')}</Text><TextInput value={String(v.dias || 1)} onChangeText={dias => setV({
      ...v,
      dias
    })} keyboardType="numeric" style={C.input} /><View style={{
      flexDirection: 'row',
      gap: 10,
      marginTop: 14
    }}><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>{tr('Hora de inicio')}</Text><TextInput value={v.horaInicio || ''} onChangeText={horaInicio => setV({
          ...v,
          horaInicio
        })} placeholder="09:00" placeholderTextColor={T.muted} style={C.input} /></View><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>{tr('Hora de fin')}</Text><TextInput value={v.horaFin || ''} onChangeText={horaFin => setV({
          ...v,
          horaFin
        })} placeholder="10:00" placeholderTextColor={T.muted} style={C.input} /></View></View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardar} style={[C.button, {
      marginTop: 20
    }]}><Text style={{
        color: T.onAccent,
        fontWeight: '700'
      }}>{tr('Guardar bloque')}</Text></Pressable>{error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginTop: 8 }}>{error}</Text> : null}{v.id && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onDelete} style={[C.button, {
      marginTop: 8,
      backgroundColor: T.danger + '22'
    }]}><Trash2 size={14} color={T.danger} /><Text style={{
        color: T.dangerText,
        fontWeight: '700'
      }}>{tr('Eliminar bloque')}</Text></Pressable>}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>{tr('Cancelar')}</Text></Pressable></ScrollView>;
}

export function EditorTarea({
  value,
  asignaturas,
  T,
  C,
  onSave,
  onClose
}) {
  const [v, setV] = useState({
    ...value
  });
  const cambiarFecha = fecha => setV(actual => ({ ...actual, fecha, ...(fechaValida(fecha) ? { fechaOriginalInvalida: undefined } : {}) }));
  return <View><Text style={estiloEtiqueta(T)}>{tr('Tarea')}</Text><TextInput value={v.texto || ''} onChangeText={texto => setV({
      ...v,
      texto
    })} placeholder={tr('¿Qué necesitas hacer?')} placeholderTextColor={T.muted} style={[C.input, {
      height: 80,
      textAlignVertical: 'top'
    }]} multiline /><Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>{tr('Fecha (AAAA-MM-DD)')}</Text>{v.fechaOriginalInvalida && <Text style={{ color: T.orangeText, fontSize: 12, marginBottom: 5 }}>{tr('La fecha original “')}{v.fechaOriginalInvalida}{tr('” era inválida. Corrígela para quitar el aviso.')}</Text>}<CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>{tr('Tiempo estimado (minutos)')}</Text><View style={{
      flexDirection: 'row',
      gap: 7,
      marginVertical: 8
    }}>{[15, 25, 45, 60].map(n => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={n} onPress={() => setV({
        ...v,
        minutos: n
      })} style={{
        flex: 1,
        padding: 9,
        borderRadius: 9,
        backgroundColor: v.minutos === n ? T.accent + '25' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          color: v.minutos === n ? T.accentText : T.text,
          fontSize: 12,
          fontWeight: '700'
        }}>{n}m</Text></Pressable>)}</View><TextInput value={String(v.minutos || 25)} onChangeText={minutos => setV({
      ...v,
      minutos
    })} keyboardType="numeric" style={C.input} /><SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => setV({ ...v, asignaturaId })} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onSave(v)} style={[C.button, {
      marginTop: 20
    }]}><Text style={{
        color: T.onAccent,
        fontWeight: '700'
      }}>{tr('Guardar tarea')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>{tr('Cancelar')}</Text></Pressable></View>;
}

export function DetalleBloque({
  bloque,
  T,
  C,
  onAddSubtask,
  onToggleSubtask,
  onTimeSubtask,
  onDeleteSubtask,
  onTimer,
  onOpenNotes,
  onEdit,
  onClose
}) {
  const [texto, setTexto] = useState('');
  return <ScrollView keyboardShouldPersistTaps="handled"><View style={{
      padding: 16,
      borderRadius: 14,
      backgroundColor: T.accent + '20'
    }}><Etiqueta c={T.accent}>{bloque.proyecto.nombre}</Etiqueta><Text style={{
        color: T.text,
        fontSize: 19,
        fontWeight: '800',
        marginTop: 10
      }}>{bloque.titulo || bloque.proyecto.nombre}</Text><Text style={{
        color: T.muted,
        fontSize: 12,
        marginTop: 5
      }}>{bloque.fecha} · {bloque.dias || 1}{' ' + tr('día(s)')}</Text></View><Text style={{
      color: T.text,
      fontSize: 14,
      fontWeight: '800',
      marginTop: 20,
      marginBottom: 8
    }}>{tr('Subtareas y temporizadores')}</Text>{onOpenNotes && <Pressable onPress={onOpenNotes} accessibilityRole="button" style={[C.button, { marginTop: 12, flexDirection: 'row', justifyContent: 'center', gap: 7 }]}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{tr('Abrir notas de este bloque')}</Text></Pressable>}{(bloque.subtareas || []).map(st => <View key={st.id} style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 11,
      borderTopWidth: 1,
      borderColor: T.line
    }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onToggleSubtask(st)}><CasillaVerificacion checked={st.hecha} T={T} /></Pressable><Text style={{
        flex: 1,
        color: T.text,
        fontSize: 12,
        textDecorationLine: st.hecha ? 'line-through' : 'none'
      }}>{st.texto}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onTimeSubtask(st)}><Text style={{
          color: T.accentText,
          fontSize: 12,
          fontWeight: '700'
        }}>{st.minutos}m</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onTimer(st)} style={{
        padding: 4
      }}><Timer size={15} color={T.accent} /></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => onDeleteSubtask(st)}><X size={14} color={T.muted} /></Pressable></View>)}<View style={{
      flexDirection: 'row',
      gap: 7,
      marginTop: 9
    }}><TextInput value={texto} onChangeText={setTexto} placeholder={tr('Añadir subtarea')} placeholderTextColor={T.muted} style={[C.input, {
        flex: 1
      }]} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => {
        if (texto.trim()) {
          onAddSubtask(texto.trim());
          setTexto('');
        }
      }} style={[C.button, {
        paddingHorizontal: 12
      }]}><Plus size={15} color={T.onAccent} /></Pressable></View><Text style={{
      fontSize: 12,
      color: T.muted,
      marginTop: 6
    }}>{tr('Pulsa el tiempo para elegir entre 15, 25, 45 y 60 minutos.')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onEdit} style={[C.button, {
      marginTop: 18
    }]}><Text style={{
        color: T.onAccent,
        fontWeight: '700'
      }}>{tr('Editar bloque')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>{tr('Cerrar')}</Text></Pressable></ScrollView>;
}
