import { tr } from '../i18n';
import React from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { normalizarDimensionesTabla } from '../datos/tablasNotas';
export function DialogoTabla(props) {
  const {
    visible,
    T,
    compacto,
    filas,
    alCambiarFilas,
    columnas,
    alCambiarColumnas,
    alInsertar,
    alCerrar
  } = props;
  if (!visible) return null;
  return <Modal transparent animationType="fade" visible={visible} onRequestClose={() => alCerrar()}><Pressable onPress={() => alCerrar()} style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0009',
      padding: 18
    }}><Pressable onPress={evento => evento.stopPropagation()} style={{
        width: compacto ? '100%' : 370,
        maxWidth: 370,
        padding: 18,
        borderRadius: 14,
        backgroundColor: T.panel,
        borderWidth: 1,
        borderColor: T.line,
        gap: 13
      }}><View><Text style={{
            color: T.text,
            fontSize: 16,
            fontWeight: '800'
          }}>{tr('Insertar tabla')}</Text><Text style={{
            color: T.muted,
            fontSize: 12,
            marginTop: 3
          }}>{tr('Elige la cantidad de filas y columnas.')}</Text></View><View style={{
          flexDirection: 'row',
          gap: 10
        }}><View style={{
            flex: 1,
            gap: 5
          }}><Text style={{
              color: T.text,
              fontSize: 12,
              fontWeight: '700'
            }}>{tr('Filas')}</Text><TextInput value={filas} onChangeText={alCambiarFilas} keyboardType="number-pad" selectTextOnFocus accessibilityLabel={tr('Cantidad de filas')} style={{
              color: T.text,
              backgroundColor: 'transparent',
              borderWidth: 0,
              borderBottomWidth: 1,
              borderColor: T.line,
              borderRadius: 0,
              paddingHorizontal: 2,
              paddingVertical: 9,
              fontSize: 12
            }} /></View><View style={{
            flex: 1,
            gap: 5
          }}><Text style={{
              color: T.text,
              fontSize: 12,
              fontWeight: '700'
            }}>{tr('Columnas')}</Text><TextInput value={columnas} onChangeText={alCambiarColumnas} keyboardType="number-pad" selectTextOnFocus accessibilityLabel={tr('Cantidad de columnas')} style={{
              color: T.text,
              backgroundColor: 'transparent',
              borderWidth: 0,
              borderBottomWidth: 1,
              borderColor: T.line,
              borderRadius: 0,
              paddingHorizontal: 2,
              paddingVertical: 9,
              fontSize: 12
            }} /></View></View><Text style={{
          color: T.muted,
          fontSize: 12,
          textAlign: 'center'
        }}>{(() => { const medida = normalizarDimensionesTabla(filas, columnas); return tr('{0} filas × {1} columnas ({2} celdas; máximo 120)', medida.filas, medida.columnas, medida.celdas); })()}</Text><View style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          gap: 8
        }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => alCerrar()} style={{
            paddingHorizontal: 12,
            paddingVertical: 9
          }}><Text style={{
              color: T.muted,
              fontSize: 12,
              fontWeight: '700'
            }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alInsertar} style={{
            paddingHorizontal: 13,
            paddingVertical: 9,
            backgroundColor: T.accent
          }}><Text style={{
              color: 'white',
              fontSize: 12,
              fontWeight: '800'
            }}>{tr('Insertar tabla')}</Text></Pressable></View></Pressable></Pressable></Modal>;
}
export function DialogoEnlace(props) {
  const {
    visible,
    T,
    url,
    alCambiarUrl,
    texto,
    alCambiarTexto,
    alInsertar,
    alCerrar
  } = props;
  if (!visible) return null;
  return <Modal transparent animationType="fade" visible={visible} onRequestClose={() => alCerrar()}><Pressable onPress={() => alCerrar()} style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0009',
      padding: 18
    }}><Pressable onPress={evento => evento.stopPropagation()} style={{
        width: 380,
        maxWidth: '100%',
        padding: 18,
        borderRadius: 14,
        backgroundColor: T.panel,
        borderWidth: 1,
        borderColor: T.line,
        gap: 12
      }}><Text style={{
          color: T.text,
          fontSize: 16,
          fontWeight: '800'
        }}>{tr('Insertar enlace')}</Text><TextInput value={url} onChangeText={alCambiarUrl} placeholder="https://ejemplo.com" placeholderTextColor={T.muted} autoFocus style={{
          color: T.text,
          backgroundColor: 'transparent',
          borderWidth: 0,
          borderBottomWidth: 1,
          borderColor: T.line,
          borderRadius: 0,
          paddingHorizontal: 2,
          paddingVertical: 9,
          fontSize: 12
        }} /><TextInput value={texto} onChangeText={alCambiarTexto} placeholder={tr('Texto del enlace (opcional)')} placeholderTextColor={T.muted} style={{
          color: T.text,
          backgroundColor: 'transparent',
          borderWidth: 0,
          borderBottomWidth: 1,
          borderColor: T.line,
          borderRadius: 0,
          paddingHorizontal: 2,
          paddingVertical: 9,
          fontSize: 12
        }} /><View style={{
          flexDirection: 'row',
          justifyContent: 'flex-end',
          gap: 8
        }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => alCerrar()} style={{
            paddingHorizontal: 12,
            paddingVertical: 9
          }}><Text style={{
              color: T.muted,
              fontSize: 12
            }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alInsertar} style={{
            paddingHorizontal: 13,
            paddingVertical: 9,
            backgroundColor: T.accent
          }}><Text style={{
              color: 'white',
              fontSize: 12,
              fontWeight: '800'
            }}>{tr('Insertar')}</Text></Pressable></View></Pressable></Pressable></Modal>;
}
export function DialogoExportar(props) {
  const {
    visible,
    T,
    alExportar,
    alCerrar
  } = props;
  if (!visible) return null;
  return <Modal transparent animationType="fade" visible={visible} onRequestClose={() => alCerrar()}><Pressable onPress={() => alCerrar()} style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0009',
      padding: 18
    }}><Pressable onPress={evento => evento.stopPropagation()} style={{
        width: 320,
        maxWidth: '100%',
        padding: 18,
        borderRadius: 14,
        backgroundColor: T.panel,
        borderWidth: 1,
        borderColor: T.line,
        gap: 9
      }}><Text style={{
          color: T.text,
          fontSize: 16,
          fontWeight: '800'
        }}>{tr('Exportar nota')}</Text><Text style={{
          color: T.muted,
          fontSize: 12,
          marginBottom: 3
        }}>{tr('Elige el formato y luego la ruta donde guardar.')}</Text>{[[tr('Markdown (.md)'), 'md'], [tr('Documento PDF'), 'pdf'], [tr('Texto plano (.txt)'), 'txt']].map(([etiqueta, formato]) => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={formato} onPress={() => alExportar(formato)} style={({
          hovered,
          pressed
        }) => ({
          paddingHorizontal: 12,
          paddingVertical: 11,
          borderBottomWidth: 1,
          borderColor: hovered || pressed ? T.accent : T.line,
          backgroundColor: hovered || pressed ? T.accent + '18' : 'transparent'
        })}><Text style={{
            color: T.text,
            fontSize: 12,
            fontWeight: '700'
          }}>{etiqueta}</Text></Pressable>)}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => alCerrar()} style={{
          alignSelf: 'flex-end',
          marginTop: 3,
          paddingHorizontal: 12,
          paddingVertical: 8
        }}><Text style={{
            color: T.muted,
            fontSize: 12
          }}>{tr('Cancelar')}</Text></Pressable></Pressable></Pressable></Modal>;
}
