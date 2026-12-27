// Lo primero que se ve en Inicio: qué estudiar ahora, con un toque para ir allí.
import React from 'react';
import { Pressable, Text, View } from 'react-native';

export function PanelHoy({ T, compacto, elementos }) {
  return <View style={{ gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderColor: T.line }}>
    <Text accessibilityRole="header" style={{ color: T.text, fontSize: 18, fontWeight: '800' }}>Para hoy</Text>
    <View style={{ flexDirection: compacto ? 'column' : 'row' }}>
      {elementos.map(({ titulo, valor, detalle, Icono, alPulsar }, indice) => <Pressable
        key={titulo}
        onPress={alPulsar}
        disabled={!alPulsar}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}: ${valor}. ${detalle}`}
        dataSet={{ studyPlainButton: true }}
        style={compacto
          ? { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, borderTopWidth: indice ? 1 : 0, borderColor: T.line }
          : { flex: 1, minWidth: 0, gap: 4, paddingVertical: 4, paddingHorizontal: 12, borderLeftWidth: indice ? 1 : 0, borderColor: T.line }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, width: compacto ? 150 : undefined }}><Icono size={14} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></View>
        <Text numberOfLines={compacto ? 1 : 2} style={{ flex: compacto ? 1 : undefined, color: T.text, fontSize: compacto ? 13 : 15, fontWeight: '800' }}>{valor}</Text>
        {compacto ? null : <Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{detalle}</Text>}
      </Pressable>)}
    </View>
  </View>;
}
