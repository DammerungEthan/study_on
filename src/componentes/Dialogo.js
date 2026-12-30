import { tr } from '../i18n';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { curva } from '../datos/curva';

// Marco común de los diálogos: las esquinas las pone `[data-study-dialog]` según
// el estilo de controles elegido en Configuración.
export function Dialogo({ T, titulo, ancho = 440, conservar, cabecera, onCerrar, children }) {
  return <Modal transparent animationType="fade" visible onRequestClose={onCerrar}>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009', padding: 18 }}>
      <Pressable accessible={false} tabIndex={-1} onPress={conservar ? undefined : onCerrar} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      <View dataSet={{ studyDialog: true }} style={{ width: ancho, maxWidth: '100%', maxHeight: '94%', padding: 18, borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 12 }}>
          <Text accessibilityRole="header" style={{ flex: 1, color: T.text, fontSize: 15, fontWeight: '800' }}>{titulo}</Text>
          {cabecera}
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Cerrar')} dataSet={{ studyPlainButton: true }} onPress={onCerrar} style={{ padding: 5 }}><X size={15} color={T.muted} /></Pressable>
        </View>
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 10, padding: 3 }}>{children}</ScrollView>
      </View>
    </View>
  </Modal>;
}

export function BotonDialogo({ T, texto, principal, peligro, desactivado, onPress, style }) {
  return <Pressable accessibilityRole="button" disabled={desactivado} onPress={onPress} style={[{ justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: curva(8), backgroundColor: principal ? T.accent : peligro ? 'transparent' : T.panel2, opacity: desactivado ? 0.55 : 1 }, style]}>
    <Text style={{ color: principal ? T.onAccent : peligro ? T.dangerText : T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
  </Pressable>;
}
export const PieDialogo = ({ children }) => <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>{children}</View>;
export const estiloCampo = T => ({ paddingHorizontal: 10, paddingVertical: 8, borderRadius: curva(8), borderWidth: 1, borderColor: T.lineField, backgroundColor: T.input, color: T.text, fontSize: 13 });
export const estiloEtiqueta = T => ({ color: T.muted, fontSize: 12, fontWeight: '700' });

// Confirmación de una sola pregunta. Los borrados importantes usan `pedirConfirmacion` de Inicio.
export function Confirmacion({ T, titulo, mensaje, accion, onCerrar, onAceptar }) {
  return <Dialogo T={T} titulo={titulo} ancho={380} onCerrar={onCerrar}>
    <Text style={{ color: T.muted, fontSize: 12 }}>{mensaje}</Text>
    <PieDialogo>
      <BotonDialogo T={T} texto={tr('Cancelar')} onPress={onCerrar} />
      <BotonDialogo T={T} principal texto={accion} onPress={() => { onCerrar(); onAceptar(); }} />
    </PieDialogo>
  </Dialogo>;
}
