import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BotonNavegacion, ContenidoDeslizable } from './ElementosBase';

export function MapaCalorEstudio({ T, C, dias = [], anio, onCambiarAnio, soloRepasos = false, compacto = false }) {
  const tamanoCelda = compacto ? 8 : 12;
  const espacioCeldas = compacto ? 2 : 3;
  const diasEsperados = anio % 4 === 0 && (anio % 100 !== 0 || anio % 400 === 0) ? 366 : 365;
  const leyenda = soloRepasos
    ? [{ etiqueta: '0', nivel: 0 }, { etiqueta: '1', nivel: 1 }, { etiqueta: '2–3', nivel: 2 }, { etiqueta: '4–6', nivel: 3 }, { etiqueta: '7+', nivel: 4 }]
    : [{ etiqueta: '0 min', nivel: 0 }, { etiqueta: '<25 min', nivel: 1 }, { etiqueta: '25–59 min', nivel: 2 }, { etiqueta: '60–119 min', nivel: 3 }, { etiqueta: '120+ min', nivel: 4 }];
  const colorNivel = nivel => T.heatmap?.[nivel] || (nivel === 0 ? T.panel2 : nivel === 1 ? T.accent + '66' : nivel === 2 ? T.accent + 'AA' : nivel === 3 ? T.accent : T.accent2);
  // Huecos iniciales para que cada fila sea un día de la semana (lunes arriba).
  const huecos = dias.length ? (new Date(anio, 0, 1).getDay() + 6) % 7 : 0;
  const anchoColumna = tamanoCelda + espacioCeldas;
  const meses = dias.flatMap((cell, indice) => cell.key.endsWith('-01') ? [{ clave: cell.key, izquierda: Math.floor((huecos + indice) / 7) * anchoColumna, nombre: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(cell.key.slice(5, 7)) - 1] }] : []);
  return <View style={[C.panel, { backgroundColor: 'transparent', borderRadius: 0, paddingVertical: 12, paddingHorizontal: compacto ? 4 : 8 }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}><Text style={{ fontSize: 15, fontWeight: '700', color: T.text }}>Mapa de calor {soloRepasos ? 'de tarjetas' : 'general'} · {anio}</Text><Text style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>{soloRepasos ? 'Cada celda cuenta repasos calificados; no representa tiempo de estudio.' : 'Color = tiempo de estudio; marca secundaria = repasos de tarjetas, contados aparte.'}</Text></View>
      <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel="Año anterior" onPress={() => onCambiarAnio(anio - 1)}><ChevronLeft size={16} color={T.text} /></BotonNavegacion>
        <Text style={{ color: T.text, fontSize: 12 }}>{anio}</Text>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel="Año siguiente" onPress={() => onCambiarAnio(anio + 1)}><ChevronRight size={16} color={T.text} /></BotonNavegacion>
      </View>
    </View>
    <ScrollView horizontal={!compacto} showsHorizontalScrollIndicator={!compacto} accessibilityLabel={`Mapa anual ${soloRepasos ? 'de tarjetas' : 'de actividad'} ${anio}`} style={{ width: '100%', marginTop: 13 }}>
      <ContenidoDeslizable clave={anio} sentido={1}><View style={{ height: 14 }}>{meses.map(mes => <Text key={mes.clave} style={{ position: 'absolute', left: mes.izquierda, color: T.muted, fontSize: 12 }}>{mes.nombre}</Text>)}</View><View style={{ height: 7 * tamanoCelda + 6 * espacioCeldas, flexDirection: 'column', flexWrap: 'wrap', alignContent: 'flex-start', gap: espacioCeldas }}>{Array.from({ length: huecos }, (_, i) => <View key={`hueco-${i}`} style={{ width: tamanoCelda, height: tamanoCelda }} />)}{dias.map(cell => {
        const mins = (cell.seconds || 0) / 60;
        const actividad = soloRepasos ? cell.reviews || 0 : mins;
        const nivel = actividad === 0 ? 0 : actividad < (soloRepasos ? 2 : 25) ? 1 : actividad < (soloRepasos ? 4 : 60) ? 2 : actividad < (soloRepasos ? 7 : 120) ? 3 : 4;
        const color = colorNivel(nivel);
        const etiqueta = soloRepasos ? `${cell.key}: ${cell.reviews || 0} repasos de tarjetas` : `${cell.key}: ${Math.round(mins)} minutos de estudio y ${cell.reviews || 0} repasos de tarjetas`;
        return <View key={cell.key} accessibilityRole="text" accessibilityLabel={etiqueta} title={etiqueta} style={{ position: 'relative', width: tamanoCelda, height: tamanoCelda, borderRadius: compacto ? 2 : 3, backgroundColor: color, borderWidth: nivel === 0 ? 1 : !soloRepasos && cell.reviews ? 1 : 0, borderColor: !soloRepasos && cell.reviews ? T.text : nivel === 0 ? T.line : 'transparent' }}>{!soloRepasos && cell.reviews > 0 ? <View style={{ position: 'absolute', right: -1, top: -1, width: compacto ? 5 : 6, height: compacto ? 5 : 6, borderRadius: 3, backgroundColor: T.text, borderWidth: 1, borderColor: T.panel }} /> : null}</View>;
      })}</View></ContenidoDeslizable>
    </ScrollView>
    <View accessibilityRole="summary" accessibilityLabel={soloRepasos ? 'Leyenda: 0, 1, 2 a 3, 4 a 6 y 7 o más repasos' : 'Leyenda de tiempo de estudio; el borde y punto secundarios indican repasos de tarjetas'} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8 }}>
      {leyenda.map(item => <View key={item.etiqueta} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: colorNivel(item.nivel), borderWidth: item.nivel === 0 ? 1 : !soloRepasos ? 1 : 0, borderColor: T.line }} /><Text style={{ color: T.muted, fontSize: 12 }}>{item.etiqueta}</Text></View>)}
      {!soloRepasos && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: T.panel2, borderColor: T.text, borderWidth: 1 }} /><Text style={{ color: T.muted, fontSize: 12 }}>borde/punto = repasos</Text></View>}
    </View>
    {dias.length !== diasEsperados && <Text accessibilityRole="alert" style={{ color: T.orange || T.accent, fontSize: 12 }}>El mapa no contiene los {diasEsperados} días de este año. Actualiza la ventana para recargar la actividad.</Text>}
  </View>;
}
