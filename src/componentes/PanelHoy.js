import { tr, locale } from '../i18n';
// Lo primero que se ve en Inicio: qué estudiar ahora, con un toque para ir allí.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

export function PanelHoy({ T, compacto, elementos, plan = [], alAbrirPlan }) {
  const fecha = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  return <View>
    <View style={{ paddingBottom: 16 }}>
      <Text accessibilityRole="header" style={{ color: T.text, fontSize: 22, fontWeight: '900' }}>{tr('Para hoy')}</Text>
      <Text style={{ color: T.muted, fontSize: 13, marginTop: 3 }}>{fecha.charAt(0).toLocaleUpperCase(locale) + fecha.slice(1)}</Text>
    </View>
    <View style={{ flexDirection: compacto ? 'column' : 'row', paddingBottom: compacto ? 6 : 16 }}>
      {elementos.map(({ titulo, valor, detalle, Icono, alPulsar }, indice) => <Pressable
        key={titulo}
        onPress={alPulsar}
        disabled={!alPulsar}
        accessibilityRole="button"
        accessibilityLabel={`${titulo}: ${valor}. ${detalle}`}
        dataSet={{ studyPlainButton: true }}
        style={[{ borderColor: T.line, borderRadius: 0 }, compacto
          ? { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 8, borderTopWidth: indice ? 1 : 0 }
          : { flex: 1, minWidth: 0, gap: 6, alignItems: 'stretch', justifyContent: 'flex-start', paddingVertical: 2, paddingRight: 14, paddingLeft: indice ? 16 : 0, borderLeftWidth: indice ? 1 : 0 }]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, width: compacto ? 150 : undefined }}><Icono size={14} color={T.accent} /><Text numberOfLines={1} style={{ flexShrink: 1, color: T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></View>
        <Text numberOfLines={compacto ? 1 : 2} style={{ flex: compacto ? 1 : undefined, color: T.text, fontSize: compacto ? 13 : 16, fontWeight: '800' }}>{valor}</Text>
        {compacto ? null : <Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{detalle}</Text>}
      </Pressable>)}
    </View>
    {plan.length ? <View style={{ paddingTop: 16, paddingBottom: 8, borderTopWidth: 1, borderColor: T.line }}>
      <Text accessibilityRole="header" style={{ color: T.text, fontSize: 14, fontWeight: '800', marginBottom: 4 }}>{tr('Qué estudiar hoy')}</Text>
      {plan.map((item, indice) => <View key={item.id} style={{ borderTopWidth: indice ? 1 : 0, borderColor: T.line }}><Pressable
        onPress={() => alAbrirPlan(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.titulo}. ${item.detalle}`}
        dataSet={{ studyPlainButton: true }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9 }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '700' }}>{item.titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{item.detalle}</Text></View>
        <ChevronRight size={14} color={T.muted} />
      </Pressable></View>)}
    </View> : null}
  </View>;
}
