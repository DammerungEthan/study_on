import { tr } from '../i18n';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Maximize2, Minus, Minimize2, X } from 'lucide-react-native';

export function BarraTituloVentana({ T, titulo = 'Study On', children, acciones }) {
  const [maximizada, setMaximizada] = useState(false);
  const { width } = useWindowDimensions();
  const electron = typeof window !== 'undefined' ? window.electronAPI : null;
  useEffect(() => {
    if (Platform.OS !== 'web' || !electron?.getWindowState) return undefined;
    let vigente = true;
    electron.getWindowState().then(estado => { if (vigente) setMaximizada(estado?.maximizada === true); }).catch(() => {});
    const quitarEscucha = electron.onWindowStateChanged?.(estado => setMaximizada(estado?.maximizada === true));
    return () => { vigente = false; quitarEscucha?.(); };
  }, [electron]);
  if (Platform.OS !== 'web' || !electron?.controlWindow) return null;
  const controlar = accion => electron.controlWindow(accion).then(estado => {
    if (typeof estado?.maximizada === 'boolean') setMaximizada(estado.maximizada);
  }).catch(error => console.error('No se pudo controlar la ventana.', error?.name || 'Error'));
  const boton = (accion, etiqueta, Icono, ancho = 42, color = T.muted) => <Pressable key={accion} dataSet={{ studyWindowControl: true }} onPress={() => controlar(accion)} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} style={{ width: ancho, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 0, WebkitAppRegion: 'no-drag' }}><Icono size={accion === 'minimizar' ? 14 : 13} color={color} /></Pressable>;
  const compacto = width < 900;
  const conTitulo = width >= (children ? 1050 : 520);
  return <View dataSet={{ studyWindowChrome: true }} onDoubleClick={evento => { if (evento.target === evento.currentTarget) controlar('maximizar'); }} style={{ height: 40, flexDirection: 'row', alignItems: 'center', gap: compacto ? 4 : 8, paddingHorizontal: compacto ? 6 : 10, backgroundColor: T.panel, borderBottomWidth: 1, borderColor: T.line, WebkitAppRegion: 'drag' }}>
    {children ? <View style={{ minWidth: 0, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: compacto ? 4 : 8, WebkitAppRegion: 'no-drag' }}>{children}</View> : <View style={{ width: 8 }} />}
    {conTitulo && <Text pointerEvents="none" numberOfLines={1} style={{ flex: 1, minWidth: 60, textAlign: 'center', color: T.text, fontSize: 12, fontWeight: '800' }}>{titulo}</Text>}
    {!conTitulo && <View pointerEvents="none" style={{ flex: 1 }} />}
    {acciones ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, WebkitAppRegion: 'no-drag' }}>{acciones}</View> : null}
    <View dataSet={{ studyWindowControls: true }} style={{ height: 40, flexDirection: 'row', alignItems: 'stretch', WebkitAppRegion: 'no-drag' }}>
      {boton('minimizar', tr('Minimizar ventana'), Minus)}
      {boton('maximizar', maximizada ? tr('Restaurar ventana') : tr('Maximizar ventana'), maximizada ? Minimize2 : Maximize2)}
      {boton('cerrar', tr('Cerrar ventana'), X, 46, T.text)}
    </View>
  </View>;
}
