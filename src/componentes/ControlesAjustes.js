// Piezas de la ventana de Configuración: secciones, filas y controles.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { curva } from '../datos/curva';

export function Seccion({ T, titulo, detalle, children }) {
  return <View style={{ marginTop: 30 }}>
    <View style={{ paddingBottom: 10, borderBottomWidth: 1, borderColor: T.line }}>
      <Text accessibilityRole="header" aria-level={3} style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{titulo}</Text>
      {detalle ? <Text style={{ color: T.muted, fontSize: 12, lineHeight: 17, marginTop: 4 }}>{detalle}</Text> : null}
    </View>
    {children}
  </View>;
}

const Rotulo = ({ T, titulo, detalle }) => <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 220, gap: 3 }}>
  <Text style={{ color: T.text, fontSize: 13, fontWeight: '700' }}>{titulo}</Text>
  {detalle ? <Text style={{ color: T.muted, fontSize: 12, lineHeight: 17 }}>{detalle}</Text> : null}
</View>;

// Título y explicación a la izquierda, control a la derecha; en ventanas estrechas el control baja.
export function Fila({ T, titulo, detalle, children }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 24, rowGap: 9, paddingVertical: 14 }}>
    <Rotulo T={T} titulo={titulo} detalle={detalle} />
    {children}
  </View>;
}

// Toda la fila es el interruptor, así el objetivo es grande y el lector anuncia su nombre.
export function FilaInterruptor({ T, titulo, detalle, valor, alCambiar }) {
  return <Pressable onPress={() => alCambiar(!valor)} accessibilityRole="switch" accessibilityState={{ checked: valor }} aria-checked={valor} accessibilityLabel={titulo} style={{ flexDirection: 'row', alignItems: 'center', gap: 24, paddingVertical: 14, borderRadius: curva(6) }}>
    <Rotulo T={T} titulo={titulo} detalle={detalle} />
    <Interruptor T={T} valor={valor} />
  </Pressable>;
}

export function Interruptor({ T, valor }) {
  return <View style={{ width: 36, height: 20, borderRadius: curva(10), padding: 2, justifyContent: 'center', backgroundColor: valor ? T.accent : T.lineField }}>
    <View style={{ width: 16, height: 16, borderRadius: curva(8), backgroundColor: valor ? T.onAccent : T.panel, transform: [{ translateX: valor ? 16 : 0 }] }} />
  </View>;
}

export function Segmentado({ T, etiqueta, opciones, valor, alCambiar }) {
  return <View accessibilityRole="radiogroup" accessibilityLabel={etiqueta} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2, padding: 3, borderRadius: curva(9), backgroundColor: T.panel2 }}>
    {opciones.map(([id, texto]) => {
      const elegida = valor === id;
      return <Pressable key={id} onPress={() => alCambiar(id)} accessibilityRole="radio" accessibilityState={{ checked: elegida }} aria-checked={elegida} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: curva(7), backgroundColor: elegida ? T.accent : 'transparent' }}>
        <Text style={{ color: elegida ? T.onAccent : T.text, fontSize: 12, fontWeight: elegida ? '800' : '600' }}>{texto}</Text>
      </Pressable>;
    })}
  </View>;
}

export function Boton({ T, texto, Icono, alPulsar, desactivado = false, tono = 'normal', etiqueta }) {
  const fondo = tono === 'principal' ? T.accent : tono === 'peligro' ? T.danger : T.panel2;
  const color = tono === 'principal' ? T.onAccent : tono === 'peligro' ? T.onDanger : T.text;
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} dataSet={{ studyPlainButton: true }} disabled={desactivado} onPress={alPulsar} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 13, paddingVertical: 9, borderRadius: curva(8), backgroundColor: fondo, opacity: desactivado ? 0.5 : 1 }}>
    {Icono ? <Icono size={14} color={tono === 'normal' ? T.accent : color} /> : null}
    <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
  </Pressable>;
}
