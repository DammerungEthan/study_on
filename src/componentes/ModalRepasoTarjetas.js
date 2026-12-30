import { tr } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { CalendarClock, Check, Eye, Lightbulb, Undo2, X } from 'lucide-react-native';
import { renderizarContenidoTarjeta } from '../datos/formulasTarjetas';
import { calificarPregunta } from '../datos/repasoEstudio';
import { curva } from '../datos/curva';

const etiquetas = { otra_vez: tr('No la recordé'), dificil: tr('Difícil'), bien: tr('Bien'), facil: tr('Fácil') };

export function ModalRepasoTarjetas({ visible, tarjeta, mazoNombre, posicion, total, completadas, calificando, error, T, alCalificar, alCerrar, completado = false, vuelta = 0, restantes = null, tipoActual = null, alDeshacer = null, alPosponer = null, alAbrirNota = null }) {
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [mostrarPista, setMostrarPista] = useState(false);
  const progreso = total > 0 ? Math.max(0, Math.min(100, completadas / total * 100)) : 0;
  // Cada tarjeta empieza arriba, aunque la anterior se hubiera desplazado.
  const cuerpoRef = useRef(null);
  useEffect(() => { cuerpoRef.current?.scrollTo?.({ y: 0, animated: false }); }, [tarjeta?.id, vuelta]);
  // Con imágenes la respuesta puede quedar fuera de la vista.
  const respuestaRef = useRef(null);
  useEffect(() => {
    if (mostrarRespuesta) respuestaRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [mostrarRespuesta]);
  useEffect(() => {
    if (!visible || !alDeshacer || typeof window === 'undefined') return undefined;
    const alPulsar = evento => {
      if (evento.repeat || !(evento.ctrlKey || evento.metaKey) || evento.shiftKey || evento.key.toLowerCase() !== 'z') return;
      evento.preventDefault();
      if (!calificando) alDeshacer();
    };
    window.addEventListener('keydown', alPulsar, true);
    return () => window.removeEventListener('keydown', alPulsar, true);
  }, [visible, alDeshacer, calificando]);
  // Si se navega con Tab, Enter y espacio pertenecen al botón enfocado.
  const usaTabulador = useRef(false);
  useEffect(() => {
    usaTabulador.current = false;
    if (visible) { setMostrarRespuesta(false); setMostrarPista(false); }
  }, [visible, tarjeta?.id, vuelta]);
  useEffect(() => {
    if (!visible || completado || !tarjeta || typeof window === 'undefined') return undefined;
    const alPulsar = evento => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (evento.key === 'Tab') { usaTabulador.current = true; return; }
      const avanzar = evento.key === ' ' || evento.key === 'Enter';
      if (avanzar && usaTabulador.current && evento.target?.closest?.('button,[role="button"]')) return;
      if (!mostrarRespuesta && avanzar) { evento.preventDefault(); evento.stopPropagation(); setMostrarRespuesta(true); return; }
      // Como en Anki: con la respuesta a la vista, espacio o Enter califican «Bien».
      if (avanzar) evento.preventDefault();
      const clave = avanzar ? 'bien' : Object.keys(etiquetas)[Number(evento.key) - 1];
      if (mostrarRespuesta && clave && !calificando) { evento.preventDefault(); alCalificar(clave); }
    };
    // En captura: el botón enfocado (p. ej. «Cerrar») no debe recibir la barra espaciadora.
    window.addEventListener('keydown', alPulsar, true);
    return () => window.removeEventListener('keydown', alPulsar, true);
  }, [visible, completado, tarjeta, mostrarRespuesta, calificando, alCalificar]);
  const proximo = clave => {
    if (clave === 'otra_vez') return tr('al final');
    const dias = calificarPregunta(tarjeta, clave).intervaloDias;
    return dias === 1 ? tr('1 día') : tr('{0} días', dias);
  };
  const pendientes = restantes && [['nueva', tr('Nuevas'), T.accentText], ['aprender', tr('Aprender'), T.orangeText], ['repaso', tr('Repaso'), T.accent2Text]];

  return <Modal transparent animationType="fade" visible={visible} onRequestClose={alCerrar} statusBarTranslucent>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#0009' }}>
      <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel={tr('Cerrar sesión de estudio')} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
      <View accessibilityViewIsModal dataSet={{ studyDialog: true }} style={{ width: '100%', maxWidth: 760, maxHeight: '92%', overflow: 'hidden', borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 14 }}>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text style={{ color: T.text, fontSize: 18, fontWeight: '800' }}>{completado ? tr('Sesión completada') : tr('Sesión de repaso')}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{mazoNombre || tr('Mazo actual')}{tarjeta?.tema ? ` · ${tarjeta.tema}` : ''}</Text></View>
          {alPosponer && !completado && tarjeta ? <Pressable onPress={alPosponer} disabled={calificando} accessibilityRole="button" accessibilityLabel={tr('Posponer hasta mañana')} title={tr('Posponer hasta mañana')} dataSet={{ studyPlainButton: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, opacity: calificando ? 0.55 : 1 }}><CalendarClock size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Posponer')}</Text></Pressable> : null}
          {alDeshacer ? <Pressable onPress={alDeshacer} disabled={calificando} accessibilityRole="button" accessibilityLabel={tr('Deshacer la última calificación (Ctrl+Z)')} title={tr('Deshacer la última calificación (Ctrl+Z)')} dataSet={{ studyPlainButton: true }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, opacity: calificando ? 0.55 : 1 }}><Undo2 size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Deshacer')}</Text></Pressable> : null}
          <Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{completado ? `${total} ${tr('de')} ${total}` : `${posicion} ${tr('de')} ${total}`}</Text>
          <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel={tr('Cerrar sesión de estudio')} dataSet={{ studyPlainButton: true }} hitSlop={8} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={T.muted} /></Pressable>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel={tr('Progreso del repaso')} accessibilityValue={{ min: 0, max: 100, now: Math.round(progreso) }} style={{ height: 2, backgroundColor: T.line }}><View style={{ width: `${completado ? 100 : progreso}%`, height: '100%', backgroundColor: T.accent }} /></View>
        {pendientes && !completado && tarjeta ? <View accessibilityRole="text" accessibilityLabel={tr('Quedan: {0}', pendientes.map(([clave, nombre]) => `${nombre} ${restantes[clave]}`).join(', '))} style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 10 }}>{pendientes.map(([clave, nombre, color]) => <Text key={clave} style={{ color: restantes[clave] ? color : T.muted, fontSize: 12, fontWeight: '800', textDecorationLine: clave === tipoActual ? 'underline' : 'none', fontVariant: ['tabular-nums'] }}>{nombre} {restantes[clave]}</Text>)}</View> : null}
        <ScrollView ref={cuerpoRef} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ padding: 22, gap: 16 }}>
          {completado ? <View style={{ alignItems: 'center', gap: 12, paddingVertical: 28 }}>
            <Check size={28} color={T.accent} />
            <Text style={{ color: T.text, fontSize: 18, fontWeight: '800', textAlign: 'center' }}>{tr('¡Buen trabajo!')}</Text>
            <Text style={{ maxWidth: 420, color: T.muted, fontSize: 13, lineHeight: 20, textAlign: 'center' }}>{total === 1 ? tr('Terminaste la tarjeta') : tr('Terminaste las {0} tarjetas', total)}{' ' + tr('de esta sesión. Tu progreso ya quedó guardado.')}</Text>
            <Pressable onPress={alCerrar} accessibilityRole="button" style={{ minHeight: 38, marginTop: 8, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', borderRadius: curva(9), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Volver al mazo')}</Text></Pressable>
            {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, textAlign: 'center' }}>{error}</Text> : null}
          </View> : tarjeta ? <>
            <Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tarjeta.tipoEjercicio ? tr(tarjeta.tipoEjercicio[0].toLocaleUpperCase() + tarjeta.tipoEjercicio.slice(1)) : tr('Recordar')}</Text>
            <View style={{ minHeight: 120, justifyContent: 'center', paddingVertical: 8 }}>
              <div style={{ color: T.text, fontSize: 22, fontWeight: 700, lineHeight: 1.55, textAlign: 'center', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(tarjeta.pregunta) }} />
              {(tarjeta.imagenesPregunta || []).map((src, i) => <View key={`frente-${i}`} style={{ width: '100%', minHeight: 180, position: 'relative', marginTop: 12 }}><Image source={{ uri: src }} accessibilityLabel={tr('Imagen {0} de la pregunta', i + 1)} style={{ width: '100%', height: 220, resizeMode: 'contain' }} />{!mostrarRespuesta && i === 0 && (tarjeta.oclusionesPregunta || []).filter(region => region.tipo !== 'text').map((region, j) => {
                const puntos = (region.points || []).map(p => `${Math.max(0, Math.min(100, ((p.x - region.left) / (region.width || 1)) * 100))}% ${Math.max(0, Math.min(100, ((p.y - region.top) / (region.height || 1)) * 100))}%`).join(', ');
                const estiloForma = region.tipo === 'polygon' && region.points?.length >= 3 ? { clipPath: `polygon(${puntos})` } : {};
                return <View key={`occlusion-${j}`} accessibilityLabel={tr('Región oculta de tarjeta')} style={{ position: 'absolute', top: `${region.top * 100}%`, left: `${region.left * 100}%`, width: `${Math.max(region.width * 100, 2)}%`, height: `${Math.max(region.height * 100, 2)}%`, backgroundColor: T.panel, borderWidth: 1, borderColor: T.accent, borderRadius: region.tipo === 'ellipse' ? '50%' : 2, transform: region.angle ? [{ rotate: `${region.angle}deg` }] : [], ...estiloForma }} />;
              })}</View>)}
              {!mostrarRespuesta && (tarjeta.oclusionesPregunta || []).filter(region => region.tipo === 'text' && region.texto).map((region, i) => <Text key={`occlusion-label-${i}`} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{region.texto}</Text>)}
            </View>
            {tarjeta.pista && !mostrarRespuesta && <View style={{ gap: 8 }}><Pressable onPress={() => setMostrarPista(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: mostrarPista }} aria-expanded={mostrarPista} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}><Lightbulb size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{mostrarPista ? tr('Ocultar pista') : tr('Ver pista')}</Text></Pressable>{mostrarPista && <Text style={{ color: T.muted, fontSize: 12, lineHeight: 19 }}>{tarjeta.pista}</Text>}</View>}
            {mostrarRespuesta && <View ref={respuestaRef} accessibilityLiveRegion="polite" style={{ gap: 10, paddingTop: 16, borderTopWidth: 1, borderColor: T.line }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('RESPUESTA')}</Text>{alAbrirNota && tarjeta?.notaId ? <Pressable onPress={() => alAbrirNota(tarjeta.notaId)} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: curva(8), borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Abrir apunte')}</Text></Pressable> : null}<div style={{ color: T.text, fontSize: 20, lineHeight: 1.55, textAlign: 'center', overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(tarjeta.respuesta) }} />{(tarjeta.imagenesRespuesta || []).map((src, i) => <Image key={`reverso-${i}`} source={{ uri: src }} accessibilityLabel={tr('Imagen {0} de la respuesta', i + 1)} style={{ width: '100%', height: 220, resizeMode: 'contain' }} />)}</View>}
            {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
          </> : <Text style={{ color: T.muted, padding: 20, textAlign: 'center' }}>{tr('Esta tarjeta ya no está disponible. Vuelve al mazo para continuar.')}</Text>}
        </ScrollView>
        {!completado && tarjeta ? <View style={{ paddingHorizontal: 22, paddingTop: 12, paddingBottom: 18, borderTopWidth: 1, borderColor: T.line }}>
          {!mostrarRespuesta ? <Pressable onPress={() => setMostrarRespuesta(true)} accessibilityRole="button" style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: curva(9), backgroundColor: T.accent }}><Eye size={16} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Mostrar respuesta (espacio o Enter)')}</Text></Pressable>
            : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{Object.entries(etiquetas).map(([clave, etiqueta]) => <Pressable key={clave} onPress={() => alCalificar(clave)} disabled={calificando} accessibilityRole="button" accessibilityLabel={tr('{0}. Próxima: {1}. Tecla {2}', etiqueta, proximo(clave), Object.keys(etiquetas).indexOf(clave) + 1)} style={{ flexGrow: 1, flexBasis: 130, minHeight: 43, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9, borderRadius: curva(9), backgroundColor: clave === 'otra_vez' ? T.danger + '18' : T.panel2, borderWidth: 1, borderColor: clave === 'otra_vez' ? T.danger + '66' : T.line, opacity: calificando ? 0.55 : 1 }}><Text style={{ color: clave === 'otra_vez' ? T.dangerText : clave === 'facil' ? T.accent2Text : T.text, fontSize: 12, fontWeight: '800', textAlign: 'center' }}>{etiqueta}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{proximo(clave)}{' ' + tr('· tecla') + ' '}{Object.keys(etiquetas).indexOf(clave) + 1}{clave === 'bien' ? ` · ${tr('espacio')}` : ''}</Text></Pressable>)}</View>}
        </View> : null}
      </View>
    </View>
  </Modal>;
}
