import { tr } from '../i18n';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BotonNavegacion, ContenidoDeslizable } from './ElementosBase';
import { curva } from '../datos/curva';

export function MapaCalorEstudio({ T, C, dias = [], anio, onCambiarAnio, soloRepasos = false, compacto = false }) {
  const [anchoMapa, setAnchoMapa] = useState(0);
  const espacioCeldas = compacto ? 2 : 3;
  // Un año ocupa hasta 54 semanas: las celdas se ajustan para que quepa entero.
  const tamanoCelda = !compacto ? 12 : anchoMapa ? Math.max(6, Math.min(12, Math.floor(anchoMapa / 54) - espacioCeldas)) : 8;
  const diasEsperados = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0) ? 366 : 365;
  const leyenda = soloRepasos
    ? [{ etiqueta: '0', nivel: 0 }, { etiqueta: '1', nivel: 1 }, { etiqueta: '2–3', nivel: 2 }, { etiqueta: '4–6', nivel: 3 }, { etiqueta: '7+', nivel: 4 }]
    : [{ etiqueta: tr('0 min'), nivel: 0 }, { etiqueta: '<25 min', nivel: 1 }, { etiqueta: tr('25–59 min'), nivel: 2 }, { etiqueta: tr('60–119 min'), nivel: 3 }, { etiqueta: tr('120+ min'), nivel: 4 }];
  const colorNivel = nivel => T.heatmap?.[nivel] || (nivel === 0 ? T.panel2 : nivel === 1 ? T.accent + '66' : nivel === 2 ? T.accent + 'AA' : nivel === 3 ? T.accent : T.accent2);
  // Huecos iniciales para que cada fila sea un día de la semana (lunes arriba).
  const huecos = dias.length ? (new Date(anio, 0, 1).getDay() + 6) % 7 : 0;
  const anchoColumna = tamanoCelda + espacioCeldas;
  const meses = dias.flatMap((cell, indice) => cell.key.endsWith('-01') ? [{ clave: cell.key, izquierda: Math.floor((huecos + indice) / 7) * anchoColumna, nombre: [tr('ene'), tr('feb'), tr('mar'), tr('abr'), tr('may'), tr('jun'), tr('jul'), tr('ago'), tr('sep'), tr('oct'), tr('nov'), tr('dic')][Number(cell.key.slice(5, 7)) - 1] }] : []);
  return <View style={[C.panel, { backgroundColor: 'transparent', borderRadius: 0 }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><Text style={{ fontSize: 15, fontWeight: '700', color: T.text }}>{tr('Mapa de calor') + ' '}{soloRepasos ? tr('de tarjetas') : tr('general')} · {anio}</Text><Text style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>{soloRepasos ? tr('Cada celda cuenta repasos calificados; no representa tiempo de estudio.') : tr('Color = tiempo de estudio; marca secundaria = repasos de tarjetas, contados aparte.')}</Text></View>
      <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Año anterior')} onPress={() => onCambiarAnio(anio - 1)}><ChevronLeft size={16} color={T.text} /></BotonNavegacion>
        <Text style={{ color: T.text, fontSize: 12 }}>{anio}</Text>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Año siguiente')} onPress={() => onCambiarAnio(anio + 1)}><ChevronRight size={16} color={T.text} /></BotonNavegacion>
      </View>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={!compacto} onLayout={evento => setAnchoMapa(evento.nativeEvent.layout.width)} accessibilityLabel={tr('Mapa anual {0} {1}', soloRepasos ? tr('de tarjetas') : tr('de actividad'), anio)} style={{ width: '100%', marginTop: 13 }}>
      <ContenidoDeslizable clave={anio} sentido={1}><View style={{ height: 14 }}>{meses.map(mes => <Text key={mes.clave} style={{ position: 'absolute', left: mes.izquierda, color: T.muted, fontSize: 12 }}>{mes.nombre}</Text>)}</View><View style={{ height: 7 * tamanoCelda + 6 * espacioCeldas, flexDirection: 'column', flexWrap: 'wrap', alignContent: 'flex-start', gap: espacioCeldas }}>{Array.from({ length: huecos }, (_, i) => <View key={`hueco-${i}`} style={{ width: tamanoCelda, height: tamanoCelda }} />)}{dias.map(cell => {
        const mins = (cell.seconds || 0) / 60;
        const actividad = soloRepasos ? cell.reviews || 0 : mins;
        const nivel = actividad === 0 ? 0 : actividad < (soloRepasos ? 2 : 25) ? 1 : actividad < (soloRepasos ? 4 : 60) ? 2 : actividad < (soloRepasos ? 7 : 120) ? 3 : 4;
        const color = colorNivel(nivel);
        const etiqueta = soloRepasos ? tr('{0}: {1} repasos de tarjetas', cell.key, cell.reviews || 0) : tr('{0}: {1} minutos de estudio y {2} repasos de tarjetas', cell.key, Math.round(mins), cell.reviews || 0);
        return <View key={cell.key} accessibilityRole="text" accessibilityLabel={etiqueta} title={etiqueta} style={{ position: 'relative', width: tamanoCelda, height: tamanoCelda, borderRadius: curva(compacto ? 2 : 3), backgroundColor: color, borderWidth: nivel === 0 ? 1 : !soloRepasos && cell.reviews ? 1 : 0, borderColor: !soloRepasos && cell.reviews ? T.text : nivel === 0 ? T.line : 'transparent' }}>{!soloRepasos && cell.reviews > 0 ? <View style={{ position: 'absolute', right: -1, top: -1, width: compacto ? 5 : 6, height: compacto ? 5 : 6, borderRadius: curva(3), backgroundColor: T.text, borderWidth: 1, borderColor: T.panel }} /> : null}</View>;
      })}</View></ContenidoDeslizable>
    </ScrollView>
    <View accessibilityRole="summary" accessibilityLabel={soloRepasos ? tr('Leyenda: 0, 1, 2 a 3, 4 a 6 y 7 o más repasos') : tr('Leyenda de tiempo de estudio; el borde y punto secundarios indican repasos de tarjetas')} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 }}>
      {leyenda.map(item => <View key={item.etiqueta} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 11, height: 11, borderRadius: curva(3), backgroundColor: colorNivel(item.nivel), borderWidth: item.nivel === 0 ? 1 : !soloRepasos ? 1 : 0, borderColor: T.line }} /><Text style={{ color: T.muted, fontSize: 12 }}>{item.etiqueta}</Text></View>)}
      {!soloRepasos && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><View style={{ width: 8, height: 8, borderRadius: curva(2), backgroundColor: T.panel2, borderColor: T.text, borderWidth: 1 }} /><Text style={{ color: T.muted, fontSize: 12 }}>{tr('borde/punto = repasos')}</Text></View>}
    </View>
    {dias.length !== diasEsperados && <Text accessibilityRole="alert" style={{ color: T.orange || T.accent, fontSize: 12 }}>{tr('El mapa no contiene los') + ' '}{diasEsperados}{' ' + tr('días de este año. Actualiza la ventana para recargar la actividad.')}</Text>}
  </View>;
}
