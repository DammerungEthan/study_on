// Formularios para proyectos, eventos, tareas y bloques.
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { GripVertical, Plus, Timer, Trash2, X } from 'lucide-react-native';
import { COLORES_PROYECTO, fechaValida } from '../datos/constantes';
import { CasillaVerificacion, estiloEtiqueta, Etiqueta } from './ElementosBase';
import { CampoFecha } from './CampoFecha';
import { validarBloqueProyecto, validarProyecto } from '../datos/validacionesProyectos';

function SelectorAsignatura({ asignaturas = [], valor, T, onChange }) {
  if (!asignaturas.length) return null;
  const opciones = [{ id: '', nombre: 'Sin asignatura' }, ...asignaturas];
  return <><Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>Asignatura</Text><View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  }}>{opciones.map(a => <Pressable key={a.id || 'ninguna'} onPress={() => onChange(a.id || null)} style={{
      paddingHorizontal: 9,
      paddingVertical: 7,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: (valor || '') === a.id ? T.accent : T.line,
      backgroundColor: (valor || '') === a.id ? T.accent + '18' : T.panel2
    }}><Text style={{
        fontSize: 10,
        color: (valor || '') === a.id ? T.accent : T.text,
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
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={estiloEtiqueta(T)}>Nombre</Text><TextInput value={v.nombre || ''} maxLength={80} onChangeText={nombre => { setV({
      ...v,
      nombre
    }); setError(''); }} placeholder="Ej. Biología" placeholderTextColor={T.muted} style={C.input} /><Text style={{ color: T.muted, fontSize: 9, textAlign: 'right', marginTop: 3 }}>{(v.nombre || '').length}/80</Text><Text style={[estiloEtiqueta(T), {
      marginTop: 15
    }]}>Descripción</Text><TextInput value={v.descripcion || ''} maxLength={2000} onChangeText={descripcion => setV({
      ...v,
      descripcion
    })} placeholder="¿Qué quieres conseguir?" placeholderTextColor={T.muted} style={[C.input, {
      height: 85,
      textAlignVertical: 'top'
    }]} multiline /><Text style={{ color: T.muted, fontSize: 9, textAlign: 'right', marginTop: 3 }}>{(v.descripcion || '').length}/2000</Text><SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => { setV({ ...v, asignaturaId }); setError(''); }} /><Text style={[estiloEtiqueta(T), {
      marginTop: 15
    }]}>Color</Text><View style={{
      flexDirection: 'row',
      gap: 10
    }}>{COLORES_PROYECTO.map(k => <Pressable key={k} onPress={() => setV({
        ...v,
        color: k
      })} style={{
        width: 34,
        height: 34,
        borderRadius: 12,
        backgroundColor: T[k],
        borderWidth: v.color === k ? 3 : 0,
        borderColor: T.text
      }} />)}</View>{error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10, marginTop: 10 }}>{error}</Text> : null}<Pressable onPress={guardar} style={[C.button, {
      marginTop: 22
    }]}><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Guardar proyecto</Text></Pressable><Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cancelar</Text></Pressable></ScrollView>;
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
    ...value
  });
  const cambiarFecha = fecha => setV(actual => ({ ...actual, fecha, ...(fechaValida(fecha) ? { fechaOriginalInvalida: undefined } : {}) }));
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={estiloEtiqueta(T)}>Nombre del evento</Text><TextInput value={v.titulo || ''} onChangeText={titulo => setV({
      ...v,
      titulo
    })} placeholder="Ej. Estudiar cálculo" placeholderTextColor={T.muted} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>Fecha (AAAA-MM-DD)</Text>{v.fechaOriginalInvalida && <Text style={{ color: T.orange, fontSize: 10, marginBottom: 5 }}>La fecha original “{v.fechaOriginalInvalida}” era inválida. Corrígela para quitar el aviso.</Text>}<CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} /><View style={{
      flexDirection: 'row',
      gap: 10,
      marginTop: 14
    }}><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>Inicio</Text><TextInput value={v.horaInicio || ''} onChangeText={horaInicio => setV({
          ...v,
          horaInicio
        })} placeholder="09:00" placeholderTextColor={T.muted} style={C.input} /></View><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>Fin</Text><TextInput value={v.horaFin || ''} onChangeText={horaFin => setV({
          ...v,
          horaFin
        })} placeholder="10:00" placeholderTextColor={T.muted} style={C.input} /></View></View><SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => setV({ ...v, asignaturaId })} /><Pressable onPress={() => onSave(v)} style={[C.button, {
      marginTop: 20
    }]}><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Guardar evento</Text></Pressable>{v.id && <Pressable onPress={onDelete} style={[C.button, {
      marginTop: 8,
      backgroundColor: T.danger + '22'
    }]}><Trash2 size={14} color={T.danger} /><Text style={{
        color: T.danger,
        fontWeight: '700'
      }}>Eliminar evento</Text></Pressable>}<Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cancelar</Text></Pressable></ScrollView>;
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
  return <ScrollView keyboardShouldPersistTaps="handled"><Text style={estiloEtiqueta(T)}>Proyecto</Text><View style={{
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 7,
      marginBottom: 15
    }}>{proyectos.map(p => <Pressable key={p.id} onPress={() => setV({
        ...v,
        proyectoId: p.id
      })} style={{
        padding: 9,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: v.proyectoId === p.id ? T.accent : T.line
      }}><Text style={{
          color: v.proyectoId === p.id ? T.accent : T.text,
          fontSize: 11,
          fontWeight: '700'
        }}>{p.nombre}</Text></Pressable>)}</View><Text style={estiloEtiqueta(T)}>Título</Text><TextInput value={v.titulo || ''} onChangeText={titulo => setV({
      ...v,
      titulo
    })} placeholder="Ej. Repasar capítulo 2" placeholderTextColor={T.muted} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>Día de inicio (AAAA-MM-DD)</Text>{v.fechaOriginalInvalida && <Text style={{ color: T.orange, fontSize: 10, marginBottom: 5 }}>La fecha original “{v.fechaOriginalInvalida}” era inválida. Corrígela para quitar el aviso.</Text>}<CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>Duración (días)</Text><TextInput value={String(v.dias || 1)} onChangeText={dias => setV({
      ...v,
      dias
    })} keyboardType="numeric" style={C.input} /><View style={{
      flexDirection: 'row',
      gap: 10,
      marginTop: 14
    }}><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>Hora de inicio</Text><TextInput value={v.horaInicio || ''} onChangeText={horaInicio => setV({
          ...v,
          horaInicio
        })} placeholder="09:00" placeholderTextColor={T.muted} style={C.input} /></View><View style={{
        flex: 1
      }}><Text style={estiloEtiqueta(T)}>Hora de fin</Text><TextInput value={v.horaFin || ''} onChangeText={horaFin => setV({
          ...v,
          horaFin
        })} placeholder="10:00" placeholderTextColor={T.muted} style={C.input} /></View></View><Pressable onPress={guardar} style={[C.button, {
      marginTop: 20
    }]}><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Guardar bloque</Text></Pressable>{error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10, marginTop: 8 }}>{error}</Text> : null}{v.id && <Pressable onPress={onDelete} style={[C.button, {
      marginTop: 8,
      backgroundColor: T.danger + '22'
    }]}><Trash2 size={14} color={T.danger} /><Text style={{
        color: T.danger,
        fontWeight: '700'
      }}>Eliminar bloque</Text></Pressable>}<Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cancelar</Text></Pressable></ScrollView>;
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
  return <View><Text style={estiloEtiqueta(T)}>Tarea</Text><TextInput value={v.texto || ''} onChangeText={texto => setV({
      ...v,
      texto
    })} placeholder="¿Qué necesitas hacer?" placeholderTextColor={T.muted} style={[C.input, {
      height: 80,
      textAlignVertical: 'top'
    }]} multiline /><Text style={[estiloEtiqueta(T), { marginTop: 14 }]}>Fecha (AAAA-MM-DD)</Text>{v.fechaOriginalInvalida && <Text style={{ color: T.orange, fontSize: 10, marginBottom: 5 }}>La fecha original “{v.fechaOriginalInvalida}” era inválida. Corrígela para quitar el aviso.</Text>}<CampoFecha value={v.fecha || ''} onChange={cambiarFecha} T={T} style={C.input} /><Text style={[estiloEtiqueta(T), {
      marginTop: 14
    }]}>Tiempo estimado (minutos)</Text><View style={{
      flexDirection: 'row',
      gap: 7,
      marginVertical: 8
    }}>{[15, 25, 45, 60].map(n => <Pressable key={n} onPress={() => setV({
        ...v,
        minutos: n
      })} style={{
        flex: 1,
        padding: 9,
        borderRadius: 9,
        backgroundColor: v.minutos === n ? T.accent + '25' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          color: v.minutos === n ? T.accent : T.text,
          fontSize: 11,
          fontWeight: '700'
        }}>{n}m</Text></Pressable>)}</View><TextInput value={String(v.minutos || 25)} onChangeText={minutos => setV({
      ...v,
      minutos
    })} keyboardType="numeric" style={C.input} /><SelectorAsignatura asignaturas={asignaturas} valor={v.asignaturaId} T={T} onChange={asignaturaId => setV({ ...v, asignaturaId })} /><Pressable onPress={() => onSave(v)} style={[C.button, {
      marginTop: 20
    }]}><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Guardar tarea</Text></Pressable><Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cancelar</Text></Pressable></View>;
}

export function DetalleBloque({
  bloque,
  T,
  C,
  enabled,
  onToggleDrag,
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
      borderRadius: 16,
      backgroundColor: T.accent + '20'
    }}><Etiqueta c={T.accent}>{bloque.proyecto.nombre}</Etiqueta><Text style={{
        color: T.text,
        fontSize: 19,
        fontWeight: '800',
        marginTop: 10
      }}>{bloque.titulo || bloque.proyecto.nombre}</Text><Text style={{
        color: T.muted,
        fontSize: 11,
        marginTop: 5
      }}>{bloque.fecha} · {bloque.dias || 1} día(s)</Text></View><Pressable onPress={onToggleDrag} style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderColor: T.line
    }}><CasillaVerificacion checked={enabled} T={T} /><Text style={{
        flex: 1,
        color: T.text,
        fontSize: 12,
        fontWeight: '700'
      }}>Permitir arrastrar bloques</Text><GripVertical size={16} color={T.muted} /></Pressable><Text style={{
      color: T.text,
      fontSize: 14,
      fontWeight: '800',
      marginTop: 20,
      marginBottom: 8
    }}>Subtareas y temporizadores</Text>{onOpenNotes && <Pressable onPress={onOpenNotes} accessibilityRole="button" style={[C.button, { marginTop: 12, flexDirection: 'row', justifyContent: 'center', gap: 7 }]}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Abrir notas de este bloque</Text></Pressable>}{(bloque.subtareas || []).map(st => <View key={st.id} style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 11,
      borderTopWidth: 1,
      borderColor: T.line
    }}><Pressable onPress={() => onToggleSubtask(st)}><CasillaVerificacion checked={st.hecha} T={T} /></Pressable><Text style={{
        flex: 1,
        color: T.text,
        fontSize: 11,
        textDecorationLine: st.hecha ? 'line-through' : 'none'
      }}>{st.texto}</Text><Pressable onPress={() => onTimeSubtask(st)}><Text style={{
          color: T.accent,
          fontSize: 10,
          fontWeight: '700'
        }}>{st.minutos}m</Text></Pressable><Pressable onPress={() => onTimer(st)} style={{
        padding: 4
      }}><Timer size={15} color={T.accent} /></Pressable><Pressable onPress={() => onDeleteSubtask(st)}><X size={14} color={T.muted} /></Pressable></View>)}<View style={{
      flexDirection: 'row',
      gap: 7,
      marginTop: 9
    }}><TextInput value={texto} onChangeText={setTexto} placeholder="Añadir subtarea" placeholderTextColor={T.muted} style={[C.input, {
        flex: 1
      }]} /><Pressable onPress={() => {
        if (texto.trim()) {
          onAddSubtask(texto.trim());
          setTexto('');
        }
      }} style={[C.button, {
        paddingHorizontal: 12
      }]}><Plus size={15} color="white" /></Pressable></View><Text style={{
      fontSize: 9,
      color: T.muted,
      marginTop: 6
    }}>Pulsa el tiempo para elegir entre 15, 25, 45 y 60 minutos.</Text><Pressable onPress={onEdit} style={[C.button, {
      marginTop: 18
    }]}><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Editar bloque</Text></Pressable><Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cerrar</Text></Pressable></ScrollView>;
}
