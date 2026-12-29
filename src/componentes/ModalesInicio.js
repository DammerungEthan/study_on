import { tr } from '../i18n';
import React from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { BookOpen, Folder, GripVertical, X } from 'lucide-react-native';
import { fechaValida, id } from '../datos/constantes';
import { COLORES_HOJA } from './EditorNotas';
import { BotonIcono } from './ElementosBase';
import { DetalleBloque, EditorBloque, EditorEventoSemana, EditorProyecto, EditorTarea } from './Editores';
import { ConfigurarTemporizador } from './Temporizador';
export function ModalesInicio(props) {
  const {
    C,
    T,
    actualizarBloque,
    actualizarDato,
    agregarTarea,
    ancho,
    asignaturas,
    aviso,
    borradorNota,
    c,
    carpetasAsignatura,
    compacto,
    confirmacion,
    crearNotaAsignatura,
    datos,
    edicion,
    eliminarBloque,
    eliminarEventoSemanal,
    guardarBloque,
    guardarEventoSemanal,
    guardarProyecto,
    iniciarTemporizador,
    minutosTemporizador,
    setMinutosTemporizador,
    onOpenBlockNotes,
    modal,
    proyectos,
    seleccion,
    setAviso,
    setBorradorNota,
    setConfirmacion,
    setEdicion,
    setModal,
    setSeleccion,
    vistaArrastre
  } = props;
  return <>
 {vistaArrastre && <View pointerEvents="none" style={{
      position: 'absolute',
      left: Math.max(8, Math.min(ancho - 236, vistaArrastre.x + 14)),
      top: Math.max(8, vistaArrastre.y + 14),
      zIndex: 10000,
      width: 222,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 13,
      backgroundColor: T.panel2,
      borderWidth: 1,
      borderColor: T.accent,
      shadowColor: T.accent,
      shadowOpacity: 0.28,
      shadowRadius: 18,
      shadowOffset: {
        width: 0,
        height: 8
      },
      elevation: 12
    }}><View style={{
        width: 30,
        height: 30,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: T.accent + '28'
      }}>{vistaArrastre.tipo === 'carpeta' ? <Folder size={15} color={T.accent} /> : <BookOpen size={15} color={T.accent} />}</View><View style={{
        flex: 1,
        minWidth: 0
      }}><Text numberOfLines={1} style={{
          color: T.text,
          fontSize: 12,
          fontWeight: '800'
        }}>{vistaArrastre.nombre}</Text><Text style={{
          color: T.accentText,
          fontSize: 12,
          fontWeight: '700',
          marginTop: 2
        }}>{tr('Suelta sobre otra fila')}</Text></View><GripVertical size={14} color={T.accent} /></View>}
 <Modal transparent animationType="fade" visible={modal === 'nuevaNota'} onRequestClose={() => setModal('')}><Pressable onPress={() => setModal('')} style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0009',
        padding: 18
      }}><Pressable onPress={evento => evento.stopPropagation()} style={{
          width: compacto ? '100%' : 420,
          maxWidth: 420,
          padding: 20,
          borderRadius: 14,
          backgroundColor: T.panel,
          borderWidth: 1,
          borderColor: T.line,
          gap: 13
        }}><View><Text style={{
              color: T.text,
              fontSize: 17,
              fontWeight: '800'
            }}>{tr('Crear nota')}</Text><Text style={{
              color: T.muted,
              fontSize: 12,
              marginTop: 4
            }}>{borradorNota.carpetaId ? tr('Se guardará en {0}', carpetasAsignatura.find(c => c.id === borradorNota.carpetaId)?.nombre || tr('la carpeta')) : tr('Define el nombre y el color de la hoja antes de crearla.')}</Text></View><View style={{
            gap: 6
          }}><Text style={{
              color: T.text,
              fontSize: 12,
              fontWeight: '700'
            }}>{tr('Nombre')}</Text><TextInput autoFocus value={borradorNota.titulo} onChangeText={titulo => setBorradorNota(actual => ({
              ...actual,
              titulo
            }))} onSubmitEditing={crearNotaAsignatura} placeholder={tr('Nombre de la nota')} placeholderTextColor={T.muted} style={{
              color: T.text,
              fontSize: 12,
              backgroundColor: T.panel2,
              borderWidth: 1,
              borderColor: T.line,
              borderRadius: 9,
              paddingHorizontal: 10,
              paddingVertical: 9
            }} /></View><View style={{
            gap: 8
          }}><Text style={{
              color: T.text,
              fontSize: 12,
              fontWeight: '700'
            }}>{tr('Color de la hoja')}</Text><View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 7
            }}>{COLORES_HOJA.map(color => <Pressable key={color.id} onPress={() => setBorradorNota(actual => ({
                ...actual,
                colorHoja: color.id
              }))} accessibilityRole="button" accessibilityLabel={tr('Usar hoja {0}', color.nombre)} title={color.nombre} style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 8,
                paddingVertical: 6,
                borderRadius: 9,
                backgroundColor: borradorNota.colorHoja === color.id ? T.accent + '24' : T.panel2,
                borderWidth: 1,
                borderColor: borradorNota.colorHoja === color.id ? T.accent : T.line
              }}><View style={{
                  width: 17,
                  height: 17,
                  borderRadius: 5,
                  backgroundColor: color.fondo,
                  borderWidth: 1,
                  borderColor: color.borde
                }} /><Text style={{
                  color: T.text,
                  fontSize: 12,
                  fontWeight: borradorNota.colorHoja === color.id ? '800' : '600'
                }}>{color.nombre}</Text></Pressable>)}</View></View><View style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: 8,
            marginTop: 2
          }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setModal('')} style={{
              paddingHorizontal: 13,
              paddingVertical: 9,
              borderRadius: 9,
              backgroundColor: T.panel2
            }}><Text style={{
                color: T.muted,
                fontSize: 12,
                fontWeight: '700'
              }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={!borradorNota.titulo.trim()} onPress={crearNotaAsignatura} style={{
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 9,
              backgroundColor: borradorNota.titulo.trim() ? T.accent : T.accent + '66'
            }}><Text style={{
                color: 'white',
                fontSize: 12,
                fontWeight: '800'
              }}>{tr('Crear nota')}</Text></Pressable></View></Pressable></Pressable></Modal>
 <Modal transparent animationType="fade" visible={!!modal && modal !== 'nuevaNota'} onRequestClose={() => setModal('')}><Pressable onPress={() => setModal('')} style={{
        flex: 1,
        backgroundColor: '#0009',
        justifyContent: 'center',
        alignItems: compacto ? 'center' : 'flex-end',
        padding: compacto ? 12 : 0
      }}><Pressable onPress={e => e.stopPropagation()} style={{
          width: compacto ? '100%' : 410,
          maxWidth: 500,
          height: compacto ? '90%' : '100%',
          backgroundColor: T.panel,
          borderLeftWidth: 1,
          borderColor: T.line,
          borderRadius: compacto ? 22 : 0,
          padding: 20
        }}><View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 17
          }}><View><Text style={{
                color: T.text,
                fontWeight: '800',
                fontSize: 17
              }}>{modal === 'detalle' ? tr('Detalle del bloque') : modal === 'proyecto' ? edicion?.id ? tr('Editar proyecto') : tr('Nuevo proyecto') : modal === 'tarea' ? tr('Nueva tarea') : modal === 'editarTarea' ? tr('Editar tarea') : modal === 'temporizador' ? tr('Temporizador') : modal === 'eventoSemana' ? edicion?.id ? tr('Editar evento semanal') : tr('Nuevo evento semanal') : tr('Bloque del timeline')}</Text><Text style={{
                color: T.muted,
                fontSize: 12,
                marginTop: 4
              }}>{tr('Se sincroniza con tus estadísticas')}</Text></View><BotonIcono onPress={() => setModal('')} style={C.subtle}><X color={T.muted} size={17} /></BotonIcono></View>
 {modal === 'proyecto' && <EditorProyecto value={edicion || {}} asignaturas={(datos?.semestres || []).flatMap(semestre => semestre.asignaturas || [])} proyectos={datos?.proyectos || proyectos} T={T} C={C} onSave={guardarProyecto} onClose={() => setModal('')} />}
 {modal === 'bloque' && <EditorBloque value={edicion || {}} proyectos={proyectos} T={T} C={C} onSave={guardarBloque} onDelete={eliminarBloque} onClose={() => setModal('')} />}
 {modal === 'eventoSemana' && <EditorEventoSemana value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={guardarEventoSemanal} onDelete={eliminarEventoSemanal} onClose={() => setModal('')} />}
 {(modal === 'tarea' || modal === 'editarTarea') && <EditorTarea value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={modal === 'editarTarea' ? v => {
            if (!fechaValida(v.fecha)) {
              setAviso(tr('La tarea necesita una fecha válida (AAAA-MM-DD).'));
              return;
            }
            actualizarDato('tareas', datos.tareas.map(t => t.id === edicion.id ? {
              ...t,
              ...v
            } : t));
            setModal('');
          } : agregarTarea} onClose={() => setModal('')} />}
 {modal === 'temporizador' && <ConfigurarTemporizador T={T} C={C} minutosIniciales={minutosTemporizador} onCambiarMinutos={setMinutosTemporizador} onClose={() => setModal('')} onStart={m => {
            setModal('');
            iniciarTemporizador(null, 'countdown', m);
          }} />}
 {modal === 'detalle' && seleccion && <DetalleBloque bloque={seleccion} T={T} C={C} onOpenNotes={() => onOpenBlockNotes?.(seleccion.proyecto, seleccion.id)} onAddSubtask={text => {
            const st = {
              id: id(),
              texto: text,
              minutos: 25,
              hecha: false
            };
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: [...(b.subtareas || []), st]
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: [...(s.subtareas || []), st]
            }));
          }} onToggleSubtask={st => {
            const updated = (seleccion.subtareas || []).map(x => x.id === st.id ? {
              ...x,
              hecha: !x.hecha
            } : x);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onTimeSubtask={st => {
            const updated = (seleccion.subtareas || []).map(x => x.id === st.id ? {
              ...x,
              minutos: [15, 25, 45, 60][([15, 25, 45, 60].indexOf(x.minutos) + 1) % 4]
            } : x);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onDeleteSubtask={st => {
            if (!window.confirm(tr('¿Eliminar la subtarea «{0}»? Esta acción no se puede deshacer.', st.texto))) return;
            const updated = (seleccion.subtareas || []).filter(x => x.id !== st.id);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onTimer={st => iniciarTemporizador({
            proyectoId: seleccion.proyecto.id,
            bloqueId: seleccion.id,
            subtareaId: st.id,
            asignaturaId: seleccion.proyecto.asignaturaId
          }, 'countdown', st.minutos)} onEdit={() => {
            setEdicion({
              ...seleccion,
              proyectoId: seleccion.proyecto.id
            });
            setModal('bloque');
          }} onClose={() => setModal('')} />}
 </Pressable></Pressable></Modal>
 {confirmacion && <Modal transparent animationType="fade" visible onRequestClose={() => setConfirmacion(null)}><Pressable onPress={() => setConfirmacion(null)} style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0009',
        padding: 18
      }}><Pressable onPress={e => e.stopPropagation()} style={{
          width: 360,
          maxWidth: '100%',
          padding: 18,
          borderRadius: 14,
          backgroundColor: T.panel,
          borderWidth: 1,
          borderColor: T.line,
          gap: 12
        }}><Text style={{
            color: T.text,
            fontSize: 15,
            fontWeight: '800'
          }}>{confirmacion.titulo}</Text><Text style={{
            color: T.muted,
            fontSize: 12
          }}>{confirmacion.mensaje}</Text><View style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: 8
          }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setConfirmacion(null)} style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 8,
              backgroundColor: T.panel2
            }}><Text style={{
                color: T.text,
                fontSize: 12
              }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => {
              const accion = confirmacion.accion;
              setConfirmacion(null);
              accion();
            }} style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 8,
              backgroundColor: confirmacion.etiqueta ? T.accent : T.danger
            }}><Text style={{
                color: confirmacion.etiqueta ? T.onAccent : T.onDanger,
                fontSize: 12,
                fontWeight: '800'
              }}>{confirmacion.etiqueta || tr('Eliminar')}</Text></Pressable></View></Pressable></Pressable></Modal>}
 {aviso ? <Pressable onPress={() => setAviso('')} accessibilityRole="alert" accessibilityLabel={tr('Aviso: {0}. Toca para cerrar.', aviso)} style={{
      position: 'absolute',
      left: 16,
      right: 16,
      bottom: 16,
      zIndex: 11000,
      padding: 12,
      borderRadius: 10,
      backgroundColor: T.panel,
      borderWidth: 1,
      borderColor: T.accent,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12
    }}><Text style={{
        flex: 1,
        color: T.text,
        fontSize: 12
      }}>{aviso}</Text><X size={16} color={T.muted} /></Pressable> : null}
 </>;
}
