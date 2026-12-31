import { tr } from '../i18n';
// Piezas visuales pequeñas y reutilizables.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View, Platform } from 'react-native';
import { Check } from 'lucide-react-native';
import { curva } from '../datos/curva';

const prefiereMovimientoReducido = () => (typeof document !== 'undefined' && document.documentElement.dataset.studyReduceMotion === 'true')
  || (typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));

// En la web no hay animador nativo y React Native avisa si se le pide.
const nativo = Platform.OS !== 'web';

export function ContenidoDeslizable({ children, clave, sentido = 1, style }) {
  const desplazamiento = useRef(new Animated.Value(0)).current;
  const opacidad = useRef(new Animated.Value(1)).current;

  useLayoutEffect(() => {
    desplazamiento.stopAnimation();
    opacidad.stopAnimation();
    if (prefiereMovimientoReducido()) {
      desplazamiento.setValue(0);
      opacidad.setValue(1);
      return undefined;
    }
    desplazamiento.setValue(sentido * 12);
    opacidad.setValue(0.94);
    const transicion = Animated.parallel([
      Animated.timing(desplazamiento, {
        toValue: 0,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativo
      }),
      Animated.timing(opacidad, {
        toValue: 1,
        duration: 330,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativo
      })
    ]);
    transicion.start();
    return () => transicion.stop();
  }, [clave, desplazamiento, opacidad, sentido]);

  return <Animated.View style={[style, {
    opacity: opacidad,
    transform: [{ translateX: desplazamiento }]
  }]}>{children}</Animated.View>;
}

// Botón de las cabeceras. El principal lleva un fondo suave del tema; los demás no tienen caja hasta pasar el ratón.
export function BotonCabecera({ T, texto, Icono, principal, etiqueta, style, ...resto }) {
  const [activo, setActivo] = useState(false);
  const tinta = principal ? T.accentText : activo ? T.text : T.muted;
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta || texto} dataSet={{ studyPlainButton: true }} {...resto}
    onHoverIn={() => setActivo(true)} onHoverOut={() => setActivo(false)} onFocus={() => setActivo(true)} onBlur={() => setActivo(false)}
    style={[{ minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10, borderRadius: curva(8), backgroundColor: principal ? T.accent + (activo ? '30' : '1C') : activo ? T.panel2 : 'transparent' }, style]}>
    {Icono ? <Icono size={14} color={principal ? T.accent : tinta} /> : null}
    <Text numberOfLines={1} style={{ color: tinta, fontSize: 12, fontWeight: principal ? '800' : '700' }}>{texto}</Text>
  </Pressable>;
}

export function BotonNavegacion({
  children,
  onPress,
  sentido,
  T,
  accessibilityLabel,
  style
}) {
  const escala = useRef(new Animated.Value(1)).current;
  const desplazamiento = useRef(new Animated.Value(0)).current;
  const animar = pulsado => {
    if (prefiereMovimientoReducido()) {
      escala.setValue(1);
      desplazamiento.setValue(0);
      return;
    }
    Animated.parallel([
    Animated.spring(escala, {
      toValue: pulsado ? 0.95 : 1,
      speed: 16,
      bounciness: 2,
      useNativeDriver: nativo
    }),
    Animated.spring(desplazamiento, {
      toValue: pulsado ? sentido * 2 : 0,
      speed: 16,
      bounciness: 2,
      useNativeDriver: nativo
    })
    ]).start();
  };

  return <Animated.View style={{ transform: [{ scale: escala }] }}><Pressable
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    onPress={onPress}
    onPressIn={() => animar(true)}
    onPressOut={() => animar(false)}
    style={[{
      width: 36,
      height: 36,
      borderRadius: curva(12),
      backgroundColor: T.panel2,
      alignItems: 'center',
      justifyContent: 'center'
    }, style]}
  ><Animated.View style={{ transform: [{ translateX: desplazamiento }] }}>{children}</Animated.View></Pressable></Animated.View>;
}

export function BotonIcono({
  children,
  onPress,
  etiqueta,
  style
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} dataSet={{ studyPlainButton: true }} onPress={onPress} style={[{
    width: 38,
    height: 38,
    borderRadius: curva(13),
    alignItems: 'center',
    justifyContent: 'center'
  }, style]}>{children}</Pressable>;
}

// Acción de una fila o de una sección: gris en reposo y con color al apuntarla.
// El menú de clic derecho lee de aquí qué hace cada botón de una fila.
export const ACCIONES_DE_FILA = new WeakMap();

export function BotonAccion({ T, etiqueta, Icono, peligro, style, ...resto }) {
  const [activo, setActivo] = useState(false);
  const color = peligro ? T.danger : T.accent;
  return <Pressable ref={nodo => { if (nodo) ACCIONES_DE_FILA.set(nodo, { etiqueta, Icono, peligro }); }} accessibilityRole="button" accessibilityLabel={etiqueta} dataSet={{ studyPlainButton: true }} {...resto}
    onHoverIn={() => setActivo(true)} onHoverOut={() => setActivo(false)} onFocus={() => setActivo(true)} onBlur={() => setActivo(false)}
    style={[{ width: 26, height: 26, borderRadius: curva(8), alignItems: 'center', justifyContent: 'center' }, style]}>
    <Icono size={14} color={activo ? color : T.muted} />
  </Pressable>;
}

export function Etiqueta({
  children,
  c
}) {
  return <View style={{
    alignSelf: 'flex-start',
    borderRadius: curva(20),
    backgroundColor: c + '22',
    paddingHorizontal: 10,
    paddingVertical: 5
  }}><Text style={{
      fontSize: 12,
      color: c,
      fontWeight: '700'
    }}>{children}</Text></View>;
}

export function estiloEtiqueta(T) {
  return {
    fontSize: 12,
    fontWeight: '700',
    color: T.text,
    marginBottom: 8
  };
}

export function CasillaVerificacion({
  checked,
  T
}) {
  return <View style={{
    width: 20,
    height: 20,
    borderRadius: curva(6),
    borderWidth: 1.5,
    borderColor: checked ? T.accent : T.line,
    backgroundColor: checked ? T.accent : 'transparent',
    alignItems: 'center',
    justifyContent: 'center'
  }}>{checked && <Check size={13} color={T.onAccent} />}</View>;
}

// Pestañas subrayadas: el mismo aspecto en todas las ventanas.
export const estiloPestana = (T, activa) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  minHeight: 36,
  paddingHorizontal: 8,
  borderBottomWidth: 2,
  borderBottomColor: activa ? T.accent : 'transparent'
});
