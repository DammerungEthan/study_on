// Lo primero que se ve en Inicio: qué estudiar ahora, con un toque para ir allí.
import React from 'react';
import { Pressable, Text, View } from 'react-native';

export function PanelHoy({ T, compacto, elementos }) {
  return <View style={{ gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderColor: T.line }}>
    <Text accessibilityRole="header" style={{ color: T.text, fontSize: 18, fontWeight: '800' }}>Para hoy</Text>
    <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 8 }}>
      {elementos.map(({ titulo, valor, detalle, Icono, alPulsar }) => <Pressable
        key={titulo}
        onPress={alPulsar}
        disabled={!alPulsar}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}: ${valor}. ${detalle}`}
        dataSet={{ studyPlainButton: true }}
        style={{ flex: compacto ? undefined : 1, minWidth: 0, minHeight: 82, justifyContent: 'center', gap: 5, padding: 12, borderRadius: 12, backgroundColor: T.accent + '18' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icono size={14} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></View>
        <Text numberOfLines={2} style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>{valor}</Text>
        <Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{detalle}</Text>
      </Pressable>)}
    </View>
  </View>;
}
