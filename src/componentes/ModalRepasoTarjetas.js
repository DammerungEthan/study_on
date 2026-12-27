import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpenCheck, Check, Eye, Lightbulb, X } from 'lucide-react-native';
import { renderizarContenidoTarjeta } from '../datos/formulasTarjetas';
import { calificarPregunta } from '../datos/repasoEstudio';

const etiquetas = { otra_vez: 'No la recordé', dificil: 'Difícil', bien: 'Bien', facil: 'Fácil' };

export function ModalRepasoTarjetas({ visible, tarjeta, mazoNombre, posicion, total, completadas, calificando, error, T, alCalificar, alCerrar, completado = false }) {
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [mostrarPista, setMostrarPista] = useState(false);
  const progreso = total > 0 ? Math.max(0, Math.min(100, completadas / total * 100)) : 0;
  useEffect(() => {
    if (visible) { setMostrarRespuesta(false); setMostrarPista(false); }
  }, [visible, tarjeta?.id]);
  useEffect(() => {
    if (!visible || completado || !tarjeta || typeof window === 'undefined') return undefined;
    const alPulsar = evento => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (!mostrarRespuesta && evento.key === ' ') { evento.preventDefault(); evento.stopPropagation(); setMostrarRespuesta(true); return; }
      const clave = Object.keys(etiquetas)[Number(evento.key) - 1];
      if (mostrarRespuesta && clave && !calificando) { evento.preventDefault(); alCalificar(clave); }
    };
    // En captura: el botón enfocado (p. ej. «Cerrar») no debe recibir la barra espaciadora.
    window.addEventListener('keydown', alPulsar, true);
    return () => window.removeEventListener('keydown', alPulsar, true);
  }, [visible, completado, tarjeta, mostrarRespuesta, calificando, alCalificar]);
  const proximo = clave => clave === 'otra_vez' ? '10 min' : `${calificarPregunta(tarjeta, clave).intervaloDias} d`;

  return <Modal transparent animationType="fade" visible={visible} onRequestClose={alCerrar} statusBarTranslucent>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#050812dd' }}>
      <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar sesión de estudio" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 760, maxHeight: '92%', overflow: 'hidden', borderRadius: 22, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 28, elevation: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1, borderColor: T.line, backgroundColor: T.panel2 }}>
          <View style={{ width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '24' }}><BookOpenCheck size={19} color={T.accent} /></View>
          <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>{completado ? 'Sesión completada' : 'Estudio activo'}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{mazoNombre || 'Mazo actual'}{tarjeta?.tema ? ` · ${tarjeta.tema}` : ''}</Text></View>
          <Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{completado ? `${total} de ${total}` : `${posicion} de ${total}`}</Text>
          <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel="Cerrar sesión de estudio" hitSlop={8} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: T.panel }}><X size={17} color={T.muted} /></Pressable>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel="Progreso del repaso" accessibilityValue={{ min: 0, max: 100, now: Math.round(progreso) }} style={{ height: 4, backgroundColor: T.panel2 }}><View style={{ width: `${completado ? 100 : progreso}%`, height: '100%', backgroundColor: T.accent, borderRadius: 4 }} /></View>
        <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ padding: 22, gap: 16 }}>
          {completado ? <View style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
            <View style={{ width: 64, height: 64, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '24' }}><Check size={30} color={T.accent} /></View>
            <Text style={{ color: T.text, fontSize: 22, fontWeight: '900', textAlign: 'center' }}>¡Buen trabajo!</Text>
            <Text style={{ maxWidth: 420, color: T.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>Terminaste las {total} tarjetas de esta sesión. Tu progreso ya quedó guardado.</Text>
            <Pressable onPress={alCerrar} accessibilityRole="button" style={{ minHeight: 42, marginTop: 8, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>Volver al mazo</Text></Pressable>
            {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, textAlign: 'center' }}>{error}</Text> : null}
          </View> : tarjeta ? <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, backgroundColor: T.accent + '20' }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tarjeta.tipoEjercicio ? tarjeta.tipoEjercicio[0].toLocaleUpperCase() + tarjeta.tipoEjercicio.slice(1) : 'Recordar'}</Text></View><Text style={{ color: T.muted, fontSize: 12 }}>{tarjeta.asignaturaNombre || mazoNombre || ''}</Text></View>
            <View style={{ minHeight: 150, justifyContent: 'center', padding: 20, borderRadius: 18, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line }}>
              <div style={{ color: T.text, fontSize: 20, fontWeight: 700, lineHeight: 1.55, overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(tarjeta.pregunta) }} />
              {(tarjeta.imagenesPregunta || []).map((src, i) => <View key={`frente-${i}`} style={{ width: '100%', minHeight: 180, position: 'relative', marginTop: 12 }}><Image source={{ uri: src }} accessibilityLabel={`Imagen ${i + 1} de la pregunta`} style={{ width: '100%', height: 220, resizeMode: 'contain' }} />{!mostrarRespuesta && i === 0 && (tarjeta.oclusionesPregunta || []).filter(region => region.tipo !== 'text').map((region, j) => {
                const puntos = (region.points || []).map(p => `${Math.max(0, Math.min(100, ((p.x - region.left) / (region.width || 1)) * 100))}% ${Math.max(0, Math.min(100, ((p.y - region.top) / (region.height || 1)) * 100))}%`).join(', ');
                const estiloForma = region.tipo === 'polygon' && region.points?.length >= 3 ? { clipPath: `polygon(${puntos})` } : {};
                return <View key={`occlusion-${j}`} accessibilityLabel="Región oculta de tarjeta" style={{ position: 'absolute', top: `${region.top * 100}%`, left: `${region.left * 100}%`, width: `${Math.max(region.width * 100, 2)}%`, height: `${Math.max(region.height * 100, 2)}%`, backgroundColor: T.panel, borderWidth: 1, borderColor: T.accent, borderRadius: region.tipo === 'ellipse' ? '50%' : 2, transform: region.angle ? [{ rotate: `${region.angle}deg` }] : [], ...estiloForma }} />;
              })}</View>)}
              {!mostrarRespuesta && (tarjeta.oclusionesPregunta || []).filter(region => region.tipo === 'text' && region.texto).map((region, i) => <Text key={`occlusion-label-${i}`} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{region.texto}</Text>)}
            </View>
            {tarjeta.pista && !mostrarRespuesta && <View style={{ gap: 8 }}><Pressable onPress={() => setMostrarPista(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: mostrarPista }} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 11, backgroundColor: T.panel2 }}><Lightbulb size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{mostrarPista ? 'Ocultar pista' : 'Ver pista'}</Text></Pressable>{mostrarPista && <Text style={{ color: T.muted, fontSize: 12, lineHeight: 19 }}>{tarjeta.pista}</Text>}</View>}
            {mostrarRespuesta && <View style={{ gap: 10, padding: 17, borderRadius: 16, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '900', letterSpacing: 0.7 }}>RESPUESTA</Text><div style={{ color: T.text, fontSize: 16, lineHeight: 1.55, overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(tarjeta.respuesta) }} />{(tarjeta.imagenesRespuesta || []).map((src, i) => <Image key={`reverso-${i}`} source={{ uri: src }} accessibilityLabel={`Imagen ${i + 1} de la respuesta`} style={{ width: '100%', height: 220, resizeMode: 'contain' }} />)}</View>}
            {!mostrarRespuesta ? <Pressable onPress={() => setMostrarRespuesta(true)} accessibilityRole="button" style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, backgroundColor: T.accent }}><Eye size={16} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>Mostrar respuesta (espacio)</Text></Pressable>
              : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(etiquetas).map(([clave, etiqueta]) => <Pressable key={clave} onPress={() => alCalificar(clave)} disabled={calificando} accessibilityRole="button" style={{ flexGrow: 1, flexBasis: 130, minHeight: 43, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderRadius: 12, backgroundColor: clave === 'otra_vez' ? T.danger + '18' : T.panel2, borderWidth: 1, borderColor: clave === 'otra_vez' ? T.danger + '66' : T.line, opacity: calificando ? 0.55 : 1 }}><Text style={{ color: clave === 'otra_vez' ? T.dangerText : clave === 'facil' ? T.accent2Text : T.text, fontSize: 12, fontWeight: '800', textAlign: 'center' }}>{etiqueta}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{proximo(clave)} · tecla {Object.keys(etiquetas).indexOf(clave) + 1}</Text></Pressable>)}</View>}
            {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
          </> : <Text style={{ color: T.muted, padding: 20, textAlign: 'center' }}>Esta tarjeta ya no está disponible. Vuelve al mazo para continuar.</Text>}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
