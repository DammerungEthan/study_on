import { tr } from '../i18n';
import React, { useEffect } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { fechaValida, id } from '../datos/constantes';
import { BotonIcono, CasillaVerificacion } from './ElementosBase';
import { DetalleBloque, EditorBloque, EditorEventoSemana, EditorProyecto, EditorTarea } from './Editores';
import { ConfigurarTemporizador } from './Temporizador';
import { curva } from '../datos/curva';
export function ModalesInicio(props) {
  const {
    C,
    T,
    actualizarBloque,
    actualizarDato,
    agregarTarea,
    editarTarea,
    asignaturas,
    aviso,
    c,
    compacto,
    confirmacion,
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
    setConfirmacion,
    setEdicion,
    setModal,
    setSeleccion,
  } = props;
  // Con un formulario abierto el aviso va dentro de él: el de abajo quedaba tapado.
  useEffect(() => { if (modal) setAviso(''); }, [modal]);
  const cerrar = () => { setAviso(''); setModal(''); };
  return <>
<Modal transparent animationType="fade" visible={!!modal} onRequestClose={cerrar}><Pressable onPress={cerrar} style={{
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
              }}>{modal === 'detalle' ? tr('Detalle del bloque') : modal === 'proyecto' ? edicion?.id ? tr('Editar proyecto') : tr('Nuevo proyecto') : modal === 'tarea' ? tr('Nueva tarea') : modal === 'editarTarea' ? tr('Editar tarea') : modal === 'temporizador' ? tr('Temporizador') : modal === 'eventoSemana' ? edicion?.id ? tr('Editar evento semanal') : tr('Nuevo evento semanal') : tr('Bloque del timeline')}</Text></View><BotonIcono etiqueta={tr('Cerrar')} onPress={cerrar} style={C.subtle}><X color={T.muted} size={17} /></BotonIcono></View>
 {aviso ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginBottom: 10 }}>{aviso}</Text> : null}
 {modal === 'proyecto' && <EditorProyecto value={edicion || {}} asignaturas={[...(datos?.semestres || [])].reverse().flatMap(semestre => (semestre.asignaturas || []).map(asignatura => ({ ...asignatura, semestre: semestre.nombre })))} proyectos={datos?.proyectos || proyectos} T={T} C={C} onSave={guardarProyecto} onClose={cerrar} />}
 {modal === 'bloque' && <EditorBloque value={edicion || {}} proyectos={proyectos} T={T} C={C} onSave={guardarBloque} onDelete={eliminarBloque} onClose={cerrar} />}
 {modal === 'eventoSemana' && <EditorEventoSemana value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={guardarEventoSemanal} onDelete={eliminarEventoSemanal} onClose={cerrar} />}
 {(modal === 'tarea' || modal === 'editarTarea') && <EditorTarea value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={modal === 'editarTarea' ? editarTarea : agregarTarea} onClose={cerrar} />}
 {modal === 'temporizador' && <ConfigurarTemporizador T={T} C={C} minutosIniciales={minutosTemporizador} onCambiarMinutos={setMinutosTemporizador} onClose={cerrar} onStart={m => {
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
          }} onDeleteSubtask={st => setConfirmacion({ titulo: tr('Eliminar'), mensaje: tr('¿Eliminar la subtarea «{0}»? Esta acción no se puede deshacer.', st.texto), accion: () => {
            const updated = (seleccion.subtareas || []).filter(x => x.id !== st.id);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          } })} onTimer={st => iniciarTemporizador({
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
          }} onClose={cerrar} />}
 </Pressable></Pressable></Modal>
 {confirmacion && <Modal transparent animationType="fade" visible onRequestClose={() => setConfirmacion(null)}><Pressable onPress={() => setConfirmacion(null)} style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0009',
        padding: 18
      }}><Pressable onPress={e => e.stopPropagation()} dataSet={{ studyDialog: true }} style={{
          width: 360,
          maxWidth: '100%',
          padding: 18,
          borderRadius: curva(14),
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
          }}>{confirmacion.mensaje}</Text>{confirmacion.doble && <View style={{ gap: 10 }}>
            {[[confirmacion.sePierde, tr('Se pierde para siempre'), T.dangerText], [confirmacion.seConserva, tr('Se conserva'), T.muted]].map(([filas, rotulo, color]) => {
              const visibles = (filas || []).filter(([, cantidad]) => cantidad > 0);
              return visibles.length ? <View key={rotulo} style={{ gap: 3 }}><Text style={{ color, fontSize: 12, fontWeight: '800' }}>{rotulo}</Text>
                {visibles.map(([nombre, cantidad]) => <View key={nombre} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Text style={{ flex: 1, color: T.text, fontSize: 12 }}>{nombre}</Text><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{cantidad}</Text></View>)}
              </View> : null;
            })}
            {confirmacion.paso === 2 ? <Pressable accessibilityRole="checkbox" aria-checked={Boolean(confirmacion.entendido)} accessibilityLabel={tr('Entiendo que no podré recuperarlo')} dataSet={{ studyPlainButton: true }} onPress={() => setConfirmacion({ ...confirmacion, entendido: !confirmacion.entendido })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 9, borderRadius: curva(8), backgroundColor: T.danger + '14' }}>
              <CasillaVerificacion checked={Boolean(confirmacion.entendido)} T={T} /><Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Entiendo que no podré recuperarlo')}</Text>
            </Pressable> : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Si tienes dudas, exporta antes un respaldo desde Configuración.')}</Text>}
          </View>}<View style={{
            flexDirection: 'row',
            justifyContent: 'flex-end',
            gap: 8
          }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setConfirmacion(null)} style={{
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: curva(8),
              backgroundColor: T.panel2
            }}><Text style={{
                color: T.text,
                fontSize: 12
              }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => {
              // Primer paso de un borrado importante: solo avanza.
              if (confirmacion.doble && confirmacion.paso !== 2) return setConfirmacion({ ...confirmacion, paso: 2 });
              const accion = confirmacion.accion;
              setConfirmacion(null);
              accion();
            }} disabled={confirmacion.paso === 2 && !confirmacion.entendido} aria-disabled={confirmacion.paso === 2 && !confirmacion.entendido} style={{
              opacity: confirmacion.paso === 2 && !confirmacion.entendido ? 0.45 : 1,
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: curva(8),
              backgroundColor: confirmacion.etiqueta ? T.accent : T.danger
            }}><Text style={{
                color: confirmacion.etiqueta ? T.onAccent : T.onDanger,
                fontSize: 12,
                fontWeight: '800'
              }}>{confirmacion.doble && confirmacion.paso !== 2 ? tr('Continuar') : confirmacion.paso === 2 ? tr('Eliminar definitivamente') : confirmacion.etiqueta || tr('Eliminar')}</Text></Pressable></View></Pressable></Pressable></Modal>}
 {aviso && !modal ? <Pressable onPress={() => setAviso('')} accessibilityRole="alert" accessibilityLabel={tr('Aviso: {0}. Toca para cerrar.', aviso)} style={{
      position: 'absolute',
      left: 16,
      right: 16,
      bottom: 16,
      zIndex: 11000,
      padding: 12,
      borderRadius: curva(10),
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
