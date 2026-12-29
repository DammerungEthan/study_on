import { tr } from '../i18n';
import { estiloPestana } from './ElementosBase';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { BookOpen, ChevronDown, ChevronLeft, Folder, FolderPlus, GripVertical, Plus, Trash2, X } from 'lucide-react-native';
import { EditorNotas } from './EditorNotas';
import { esNotaHtml } from '../datos/formatoNotas';
import { plegar } from '../datos/busquedaNotas';
export function PantallaApuntes(props) {
  const {
    C,
    T,
    abrirFormularioNota,
    actualizarContenidoNota,
    actualizarNotaActiva,
    ancho,
    asignaturaAbierta,
    asignaturaEnVista,
    carpetasAbiertas,
    carpetasAsignatura,
    carpetasOrdenadas,
    claseFilaArbol,
    compacto,
    crearCarpetaAsignatura,
    destinoArbol,
    eliminarCarpetaAsignatura,
    eliminarNotaActiva,
    guardarOrdenArbol,
    iniciarArrastre,
    manejarClicDespuesDeArrastre,
    notaActiva,
    notasAsignatura,
    notasOrdenadas,
    ordenArbol,
    propsDestinoArrastre,
    setAsignaturaAbierta,
    setCarpetasAbiertas
  } = props;
  const [filtro, setFiltro] = useState('');
  const buscado = plegar(filtro.trim());
  const notasEnArbol = buscado ? notasOrdenadas.filter(n => plegar(n.titulo).includes(buscado)) : notasOrdenadas;
  return <View style={{
    flex: 1,
    paddingHorizontal: compacto ? 7 : 12,
    paddingTop: 0,
    paddingBottom: compacto ? 7 : 12
  }}><View style={[{
      flex: 1,
      paddingHorizontal: compacto ? 9 : 12,
      paddingTop: compacto ? 6 : 8,
      paddingBottom: compacto ? 9 : 12,
      gap: 5
    }]}>
    <View style={{
        flex: 1,
        minHeight: 320,
        flexDirection: compacto ? 'column' : 'row',
        gap: 8
      }}>
      <View style={{
          width: compacto ? '100%' : 230,
          borderRightWidth: compacto ? 0 : 1,
          borderColor: T.line,
          paddingRight: compacto ? 0 : 8,
          minHeight: compacto ? 0 : 320,
          gap: 6
        }}>
        <Pressable onPress={() => setAsignaturaAbierta(null)} accessibilityRole="button" dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}><ChevronLeft size={14} color={T.accent} /><Text style={{
              color: T.accentText,
              fontWeight: '700',
              fontSize: 12
            }}>{tr('Atrás')}</Text></Pressable>
        <View><Text style={{
              color: T.text,
              fontSize: 17,
              fontWeight: '800'
            }}>{asignaturaEnVista.nombre}</Text><Text style={{
              color: T.muted,
              fontSize: 12,
              marginTop: 2
            }}>{asignaturaEnVista.semestre.nombre}{' ' + tr('· Apuntes')}</Text></View>
      <View style={{
            flex: 1,
            minHeight: 120,
            maxHeight: compacto ? 150 : undefined,
            borderTopWidth: 1,
            borderColor: T.line,
            paddingTop: 8,
            paddingRight: compacto ? 0 : 6,
            gap: 5
          }}>
        <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}><Text style={{
                color: T.text,
                fontSize: 12,
                fontWeight: '800'
              }}>{asignaturaAbierta?.carpetaId ? carpetasAsignatura.find(c => c.id === asignaturaAbierta.carpetaId)?.nombre || tr('Carpeta') : tr('Apuntes')}</Text><View style={{
                flexDirection: 'row',
                gap: 5
              }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={crearCarpetaAsignatura} accessibilityLabel={tr('Crear carpeta')} style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'transparent'
                }}><FolderPlus size={14} color={T.accent} /></Pressable><Pressable onPress={() => abrirFormularioNota()} accessibilityRole="button" accessibilityLabel={tr('Crear nota')} style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: T.accent
                }}><Plus size={14} color={T.onAccent} /></Pressable></View></View>
        <View style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 4
              }}>{[['manual', tr('Manual')], ['recientes', tr('Recientes')], ['antiguas', tr('Antiguas')], ['az', 'A–Z']].map(([valor, texto]) => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={valor} onPress={() => guardarOrdenArbol(valor)} style={[estiloPestana(T, ordenArbol === valor), { paddingHorizontal: 2 }]}><Text style={{
                    color: ordenArbol === valor ? T.text : T.muted,
                    fontSize: 12,
                    fontWeight: '700'
                  }}>{texto}</Text></Pressable>)}</View>
        {notasAsignatura.length > 5 && <TextInput value={filtro} onChangeText={setFiltro} accessibilityLabel={tr('Filtrar notas por título')} placeholder={tr('Filtrar por título')} placeholderTextColor={T.muted} style={{ minHeight: 30, paddingHorizontal: 9, borderRadius: 8, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2, color: T.text, fontSize: 12 }} />}
        <ScrollView style={{
              flex: 1
            }} contentContainerStyle={{
              gap: 3
            }} showsVerticalScrollIndicator>
          {notasEnArbol.filter(n => !n.carpetaId || !carpetasAsignatura.some(c => c.id === n.carpetaId)).map(n => <Pressable key={n.id} dataSet={claseFilaArbol('nota', n)} {...propsDestinoArrastre('nota', n, null)} onPress={() => manejarClicDespuesDeArrastre(() => setAsignaturaAbierta(actual => ({
                ...actual,
                carpetaId: null,
                notaId: n.id
              })))} style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 7,
                paddingHorizontal: 8,
                paddingVertical: 7,
                borderRadius: 8,
                backgroundColor: notaActiva?.id === n.id ? T.accent + '25' : 'transparent',
                borderWidth: 1,
                borderColor: destinoArbol?.id === n.id ? T.accent : 'transparent'
              }}><View onMouseDown={iniciarArrastre('nota', n, null)} style={{
                  paddingVertical: 4,
                  cursor: 'grab'
                }}><GripVertical size={12} color={T.muted} /></View><BookOpen size={12} color={T.muted} /><Text numberOfLines={2} style={{
                  flex: 1,
                  color: T.text,
                  fontSize: 12,
                  fontWeight: notaActiva?.id === n.id ? '800' : '600'
                }}>{n.titulo || tr('Sin título')}</Text></Pressable>)}
          {carpetasOrdenadas.map(carpeta => {
                const abierta = Boolean(buscado) || carpetasAbiertas[carpeta.id] !== false;
                const notasCarpeta = notasEnArbol.filter(n => n.carpetaId === carpeta.id);
                return <View key={carpeta.id} style={{
                  gap: 3
                }}>
              <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderRadius: 8,
                    backgroundColor: 'transparent'
                  }}>
                <Pressable dataSet={claseFilaArbol('carpeta', carpeta)} {...propsDestinoArrastre('carpeta', carpeta)} onPress={() => manejarClicDespuesDeArrastre(() => {
                      setCarpetasAbiertas(actual => ({
                        ...actual,
                        [carpeta.id]: !abierta
                      }));
                      setAsignaturaAbierta(actual => ({
                        ...actual,
                        carpetaId: carpeta.id
                      }));
                    })} style={{
                      flex: 1,
                      minWidth: 0,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 7,
                      paddingVertical: 7,
                      cursor: 'default',
                      backgroundColor: destinoArbol?.id === carpeta.id ? T.accent + '20' : 'transparent'
                    }}><View onMouseDown={iniciarArrastre('carpeta', carpeta)} style={{
                        paddingVertical: 4,
                        cursor: 'grab'
                      }}><GripVertical size={12} color={T.muted} /></View><ChevronDown size={12} color={T.muted} style={{
                        transform: [{
                          rotate: abierta ? '0deg' : '-90deg'
                        }]
                      }} /><Folder size={13} color={T.accent} /><Text numberOfLines={1} style={{
                        flex: 1,
                        color: T.text,
                        fontSize: 12,
                        fontWeight: '700'
                      }}>{carpeta.nombre}</Text><Text style={{
                        color: T.muted,
                        fontSize: 12
                      }}>{notasCarpeta.length}</Text></Pressable>
                <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => abrirFormularioNota(carpeta.id)} accessibilityLabel={tr('Crear nota en carpeta')} style={{
                      padding: 6
                    }}><Plus size={12} color={T.accent} /></Pressable>
                <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => eliminarCarpetaAsignatura(carpeta.id)} accessibilityLabel={tr('Eliminar carpeta')} style={{
                      paddingHorizontal: 6,
                      paddingVertical: 6
                    }}><X size={11} color={T.muted} /></Pressable>
              </View>
              {abierta && notasCarpeta.map(n => <Pressable key={n.id} dataSet={claseFilaArbol('nota', n)} {...propsDestinoArrastre('nota', n, carpeta.id)} onPress={() => manejarClicDespuesDeArrastre(() => setAsignaturaAbierta(actual => ({
                    ...actual,
                    carpetaId: carpeta.id,
                    notaId: n.id
                  })))} style={{
                    marginLeft: 20,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderRadius: 7,
                    backgroundColor: notaActiva?.id === n.id ? T.accent + '30' : 'transparent',
                    borderWidth: 1,
                    borderColor: destinoArbol?.id === n.id ? T.accent : notaActiva?.id === n.id ? T.accent : 'transparent'
                  }}><View onMouseDown={iniciarArrastre('nota', n, carpeta.id)} style={{
                      paddingVertical: 3,
                      cursor: 'grab'
                    }}><GripVertical size={11} color={T.muted} /></View><BookOpen size={11} color={T.muted} /><Text numberOfLines={2} style={{
                      flex: 1,
                      color: T.text,
                      fontSize: 12,
                      fontWeight: notaActiva?.id === n.id ? '800' : '500'
                    }}>{n.titulo || tr('Sin título')}</Text></Pressable>)}
            </View>;
              })}
          {!notasAsignatura.length && !carpetasAsignatura.length && <Text style={{
                color: T.muted,
                fontSize: 12,
                padding: 5
              }}>{tr('Crea una nota o carpeta para empezar.')}</Text>}
        </ScrollView>

      </View>
      </View>
      {notaActiva ? <View style={{
          flex: 1,
          minWidth: 0,
          minHeight: compacto ? 520 : 420,
          gap: 7
        }}><View style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8
          }}><TextInput value={notaActiva.titulo} onChangeText={titulo => actualizarNotaActiva({
              titulo
            })} accessibilityLabel={tr('Título de la nota')} placeholder={tr('Título de la nota')} placeholderTextColor={T.muted} style={{
              flex: 1,
              color: T.text,
              fontSize: 18,
              fontWeight: '800',
              backgroundColor: 'transparent',
              paddingHorizontal: 2,
              paddingVertical: 6
            }} /><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={eliminarNotaActiva} accessibilityLabel={tr('Eliminar nota')} style={{
              padding: 7
            }}><Trash2 size={15} color={T.danger} /></Pressable></View><EditorNotas notaId={notaActiva.id} titulo={notaActiva.titulo} valor={notaActiva.contenido || ''} esHtml={esNotaHtml(notaActiva)} onChange={actualizarContenidoNota} colorHoja={notaActiva.colorHoja || 'blanco'} onColorHojaChange={colorHoja => actualizarNotaActiva({
            colorHoja
          })} colorTexto={notaActiva.colorTexto || '#202838'} onColorTextoChange={colorTexto => actualizarNotaActiva({
            colorTexto
          })} T={T} ancho={ancho - (compacto ? 20 : 300)} compacto={compacto} /></View> : <View style={{
          flex: 1,
          minHeight: 200,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8
        }}><BookOpen size={20} color={T.accent} /><Text style={{
            color: T.muted,
            fontSize: 12
          }}>{tr('Selecciona una nota o crea una nueva.')}</Text></View>}
    </View>
  </View></View>;
}
