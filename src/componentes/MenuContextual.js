// Menú de clic derecho. Va en un Modal para quedar junto al puntero sin que lo recorte su contenedor.
import React, { useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { curva } from '../datos/curva';

const ANCHO = 260;

// `iconos` es la fila de formato de arriba: solo dibujo, con su nombre accesible.
export function MenuContextual({ T, x, y, etiqueta, iconos = [], opciones, onCerrar }) {
  const caja = useRef(null);
  const activas = () => [...(caja.current?.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])') || [])];
  useEffect(() => {
    const temporizador = setTimeout(() => activas()[0]?.focus(), 0);
    const mover = evento => {
      const paso = ['ArrowDown', 'ArrowRight'].includes(evento.key) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(evento.key) ? -1 : 0;
      if (!paso) return;
      evento.preventDefault();
      const lista = activas();
      lista[(lista.indexOf(document.activeElement) + paso + lista.length) % lista.length]?.focus();
    };
    document.addEventListener('keydown', mover);
    return () => { clearTimeout(temporizador); document.removeEventListener('keydown', mover); };
  }, []);
  const alto = Math.min(window.innerHeight - 16, opciones.length * 32 + opciones.filter(opcion => opcion.separada).length * 5 + (iconos.length ? 40 : 0) + 12);
  const izquierda = Math.max(8, Math.min(x, window.innerWidth - ANCHO - 8));
  const arriba = Math.max(8, Math.min(y, window.innerHeight - alto - 8));
  return <Modal transparent visible animationType="none" onRequestClose={onCerrar}>
    <Pressable accessibilityRole="button" tabIndex={-1} accessibilityLabel={etiqueta} onPress={onCerrar} onContextMenu={evento => { evento.preventDefault(); onCerrar(); }} style={{ flex: 1, cursor: 'default' }}>
      <View ref={caja} accessibilityRole="menu" accessibilityLabel={etiqueta} style={{ position: 'absolute', left: izquierda, top: arriba, width: ANCHO, maxHeight: alto, padding: 5, borderRadius: curva(10), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel, boxShadow: '0 6px 20px rgba(0,0,0,0.2)' }}>
        {iconos.length > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 5, marginBottom: 3, borderBottomWidth: 1, borderColor: T.line }}>
          {iconos.map(({ etiqueta: nombre, Icono, onPress, desactivada }) => <Pressable key={nombre} accessibilityRole="menuitem" accessibilityLabel={nombre} title={nombre} aria-disabled={desactivada || undefined} disabled={desactivada} dataSet={{ studyPlainButton: true }} onPress={() => { onCerrar(); onPress(); }}
            style={({ hovered, focused }) => ({ width: 36, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: curva(7), opacity: desactivada ? 0.4 : 1, backgroundColor: !desactivada && (hovered || focused) ? T.accent + '20' : 'transparent' })}><Icono size={15} color={T.text} /></Pressable>)}
        </View>}
        <ScrollView style={{ flexShrink: 1 }}>
        {opciones.map(({ texto, Icono, onPress, desactivada, separada, atajo, peligro }) => <Pressable key={texto} accessibilityRole="menuitem" aria-disabled={desactivada || undefined} disabled={desactivada} dataSet={{ studyPlainButton: true }} onPress={() => { onCerrar(); onPress(); }}
          style={({ hovered, focused }) => ({ flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(7), marginTop: separada ? 5 : 0, opacity: desactivada ? 0.45 : 1, backgroundColor: !desactivada && (hovered || focused) ? T.accent + '20' : 'transparent' })}>
          <Icono size={14} color={peligro ? T.danger : T.muted} />
          <Text numberOfLines={1} style={{ flex: 1, color: peligro ? T.dangerText : T.text, fontSize: 12 }}>{texto}</Text>
          {atajo ? <Text style={{ color: T.muted, fontSize: 11 }}>{atajo}</Text> : null}
        </Pressable>)}
        </ScrollView>
      </View>
    </Pressable>
  </Modal>;
}
