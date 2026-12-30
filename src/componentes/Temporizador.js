import { tr } from '../i18n';
// Panel principal del cronómetro y selector del temporizador.
import React, { memo, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Pause, Play, RotateCcw, Timer, Hourglass } from 'lucide-react-native';
import { formatearSegundos } from '../datos/constantes';
import { milisegundosTranscurridos } from '../datos/estadisticas';
import { curva } from '../datos/curva';

export const PanelTemporizador = memo(function PanelTemporizador({
  T,
  C,
  timer,
  onStart,
  onPause,
  onResume,
  onStop,
  onComplete,
  contextoActual,
  notaReanudacion = '',
  onSaveNotaReanudacion
}) {
  const [modo, setModo] = useState('stopwatch');
  const [minutos, setMinutos] = useState(25);
  const [ahora, setAhora] = useState(Date.now);
  const [mostrarNotaReanudacion, setMostrarNotaReanudacion] = useState(Boolean(notaReanudacion));
  const [borradorReanudacion, setBorradorReanudacion] = useState(notaReanudacion);
  const finalizadoRef = useRef(false);
  const claveObjetivo = timer?.target?.subtareaId || timer?.target?.tareaId || timer?.target?.bloqueId || timer?.target?.proyectoId || timer?.target?.asignaturaId || 'personal';
  useEffect(() => {
    setAhora(Date.now());
    if (!timer?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [timer?.running, timer?.inicioTramo, timer?.tiempoAcumuladoMs]);
  useEffect(() => {
    setMostrarNotaReanudacion(Boolean(notaReanudacion));
    setBorradorReanudacion(notaReanudacion);
  }, [claveObjetivo, notaReanudacion]);
  useEffect(() => {
    if (!timer || borradorReanudacion === notaReanudacion) return undefined;
    const esperaGuardado = setTimeout(() => onSaveNotaReanudacion?.(borradorReanudacion), 500);
    return () => clearTimeout(esperaGuardado);
  }, [borradorReanudacion, notaReanudacion, claveObjetivo, timer, onSaveNotaReanudacion]);
  const transcurridoMs = milisegundosTranscurridos(timer, ahora);
  const restante = timer?.mode === 'countdown'
    ? Math.max(0, Math.ceil((timer.durationSec * 1000 - Math.min(transcurridoMs, timer.durationSec * 1000)) / 1000))
    : 0;
  const current = !timer ? 0 : timer.mode === 'countdown' ? restante : Math.floor(transcurridoMs / 1000);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.updateTimer) return;
    if (!timer || timer.mode !== 'countdown' || current > 0) { finalizadoRef.current = false; return; }
    if (timer.running && !finalizadoRef.current) {
      finalizadoRef.current = true;
      if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion);
      onComplete?.();
    }
  }, [timer?.mode, timer?.running, current, notaReanudacion, borradorReanudacion, onSaveNotaReanudacion, onComplete]);
  return <View style={[C.panel, {
    padding: 16,
    backgroundColor: T.accent + '14'
  }]}>
  <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '800',
          color: T.text
        }}>{tr('Temporizador')}</Text><Text style={{
          fontSize: 12,
          color: T.muted,
          marginTop: 3
        }}>{contextoActual || (timer?.target?.subtareaId ? tr('Temporizador de subtarea') : timer?.target?.tareaId ? tr('Temporizador de tarea') : tr('Enfoque personal'))}</Text></View><Timer size={18} color={T.accent} /></View>
  {!timer && <View style={{
      flexDirection: 'row',
      gap: 6,
      marginTop: 13
    }}>
   <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setModo('stopwatch')} style={{
        flex: 1,
        padding: 9,
        borderRadius: curva(9),
        backgroundColor: modo === 'stopwatch' ? T.accent + '25' : T.panel2,
        alignItems: 'center'
   }}><Text style={{
          fontSize: 12,
          color: modo === 'stopwatch' ? T.accentText : T.muted,
          fontWeight: '700'
        }}>{tr('Cronómetro')}</Text></Pressable>
   <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setModo('countdown')} style={{
        flex: 1,
        padding: 9,
        borderRadius: curva(9),
        backgroundColor: modo === 'countdown' ? T.accent + '25' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          fontSize: 12,
          color: modo === 'countdown' ? T.accentText : T.muted,
          fontWeight: '700'
        }}>{tr('Temporizador')}</Text></Pressable>
  </View>}
  <Text style={{
      fontSize: 30,
      fontWeight: '800',
      letterSpacing: 1.2,
      color: T.text,
      marginTop: 13,
      marginBottom: 12
    }}>{formatearSegundos(current)}</Text>
  {!timer && modo === 'countdown' && <View style={{
      flexDirection: 'row',
      gap: 7,
      marginBottom: 10
    }}>{[15, 25, 45, 60].map(n => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={n} onPress={() => setMinutos(n)} style={{
        flex: 1,
        padding: 8,
        borderRadius: curva(9),
        backgroundColor: minutos === n ? T.accent + '30' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          fontSize: 12,
          color: minutos === n ? T.accentText : T.text,
          fontWeight: '700'
        }}>{n}{' ' + tr('min')}</Text></Pressable>)}</View>}
  {!timer ? <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => modo === 'countdown' ? onStart(null, 'countdown', minutos) : onStart(null, 'stopwatch')} style={C.button}><Play size={14} color={T.onAccent} /><Text style={{
        color: T.onAccent,
        fontWeight: '700',
        fontSize: 12
      }}>{modo === 'countdown' ? tr('Iniciar temporizador') : tr('Iniciar cronómetro')}</Text></Pressable> : <View style={{
      flexDirection: 'row',
      gap: 7
    }}>{timer.running ? <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion); onPause(); }} style={[C.button, {
        flex: 1,
        backgroundColor: T.panel2
      }]}><Pause size={14} color={T.text} /><Text style={{
          color: T.text,
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Pausar')}</Text></Pressable> : <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onResume} style={[C.button, {
        flex: 1
      }]}><Play size={14} color={T.onAccent} /><Text style={{
          color: T.onAccent,
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Continuar')}</Text></Pressable>}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion); onStop(); }} style={[C.button, {
        backgroundColor: T.danger + '25'
      }]}><RotateCcw size={14} color={T.danger} /><Text style={{
          color: T.dangerText,
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Stop')}</Text></Pressable></View>}
  {timer && <View style={{ marginTop: 10, gap: 6 }}>
    {mostrarNotaReanudacion ? <TextInput
      value={borradorReanudacion}
      onChangeText={setBorradorReanudacion}
      onBlur={evento => onSaveNotaReanudacion?.(evento.nativeEvent.text)}
      placeholder={tr('¿Qué sigue cuando vuelvas?')}
      placeholderTextColor={T.muted}
      accessibilityLabel={tr('Nota para retomar esta sesión')}
      multiline
      maxLength={280}
      style={{ color: T.text, fontSize: 12, minHeight: 42, maxHeight: 76, textAlignVertical: 'top', backgroundColor: T.panel2, borderColor: T.line, borderWidth: 1, borderRadius: curva(9), padding: 8 }}
    /> : <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setMostrarNotaReanudacion(true)} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('＋ Nota para retomar')}</Text></Pressable>}
    {notaReanudacion && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Se conserva para la próxima sesión de esta misma actividad.')}</Text>}
  </View>}
 </View>;
});

// Controles compactos para mantener el cronómetro siempre disponible en el encabezado.
export function TemporizadorEncabezado({ T, C, timer, onStart, onPause, onResume, onStop, onComplete, onOpenSettings, contextoActual, minutosIniciales = 25, onCambiarMinutos = () => {}, sinBordes = false }) {
  const [modo, setModo] = useState('stopwatch');
  const [minutosTexto, setMinutosTexto] = useState('25');
  const [errorMinutos, setErrorMinutos] = useState('');
  const minutos = minutosIniciales;
  const [ahora, setAhora] = useState(Date.now);
  // En ventana estrecha los controles no caben con texto y se montaban unos sobre otros.
  const estrecho = useWindowDimensions().width < 820;
  const finalizadoRef = useRef(false);
  useEffect(() => setMinutosTexto(String(minutosIniciales)), [minutosIniciales]);
  useEffect(() => {
    setAhora(Date.now());
    if (!timer?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [timer?.running, timer?.inicioTramo, timer?.tiempoAcumuladoMs]);
  const transcurrido = milisegundosTranscurridos(timer, ahora);
  const restante = timer?.mode === 'countdown'
    ? Math.max(0, Math.ceil((timer.durationSec * 1000 - Math.min(transcurrido, timer.durationSec * 1000)) / 1000))
    : 0;
  const segundos = !timer ? 0 : timer.mode === 'countdown' ? restante : Math.floor(transcurrido / 1000);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI?.updateTimer) return;
    if (!timer || timer.mode !== 'countdown' || segundos > 0) { finalizadoRef.current = false; return; }
    if (timer.running && !finalizadoRef.current) { finalizadoRef.current = true; onComplete?.(); }
  }, [timer?.mode, timer?.running, segundos, onComplete]);
  const boton = activo => ({
    minHeight: 29,
    paddingHorizontal: 9,
    borderRadius: curva(8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: sinBordes ? 'transparent' : activo ? T.accent + '25' : T.panel2,
    borderWidth: sinBordes ? 0 : 1,
    borderColor: sinBordes ? 'transparent' : activo ? T.accent + '80' : T.line
  });
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 0, paddingVertical: 0, borderRadius: curva(11), backgroundColor: 'transparent', borderWidth: 0, borderColor: 'transparent' }}>
    {!timer ? <>
      {estrecho ? <Pressable dataSet={{ studyTimerMode: true }} onPress={() => setModo(modo === 'countdown' ? 'stopwatch' : 'countdown')} accessibilityRole="button" accessibilityLabel={tr('Cambiar entre cronómetro y temporizador')} title={tr('Cambiar entre cronómetro y temporizador')} style={boton(true)}>{modo === 'countdown' ? <Hourglass size={14} color={T.accent} /> : <Timer size={14} color={T.accent} />}</Pressable> : <>
      <Pressable dataSet={{ studyTimerMode: true }} onPress={() => setModo('stopwatch')} accessibilityRole="button" accessibilityState={{ selected: modo === 'stopwatch' }} aria-pressed={modo === 'stopwatch'} style={boton(modo === 'stopwatch')}><Text style={{ color: modo === 'stopwatch' ? T.accentText : T.muted, fontSize: 12, fontWeight: '800' }}>{tr('Cronómetro')}</Text></Pressable>
      <Pressable dataSet={{ studyTimerMode: true }} onPress={() => setModo('countdown')} accessibilityRole="button" accessibilityState={{ selected: modo === 'countdown' }} aria-pressed={modo === 'countdown'} style={boton(modo === 'countdown')}><Text style={{ color: modo === 'countdown' ? T.accentText : T.muted, fontSize: 12, fontWeight: '800' }}>{tr('Temporizador')}</Text></Pressable>
      </>}
      {modo === 'countdown' && !estrecho && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>{[15, 25, 45].map(valor => <Pressable key={valor} onPress={() => { onCambiarMinutos(valor); setMinutosTexto(String(valor)); setErrorMinutos(''); }} accessibilityRole="button" accessibilityState={{ selected: minutos === valor }} aria-pressed={minutos === valor} style={{ ...boton(minutos === valor), minHeight: 27, paddingHorizontal: 6 }}><Text style={{ color: minutos === valor ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{valor}m</Text></Pressable>)}<TextInput dataSet={sinBordes ? { studyWindowActionInput: true } : undefined} value={minutosTexto} onChangeText={valor => { setMinutosTexto(valor); const numero = Number(valor); if (/^\d{1,4}$/.test(valor) && numero >= 1 && numero <= 1440) { onCambiarMinutos(numero); setErrorMinutos(''); } else setErrorMinutos(tr('Usa de 1 a 1.440 minutos.')); }} keyboardType="number-pad" inputMode="numeric" maxLength={4} accessibilityLabel={tr('Duración personalizada en minutos')} placeholder="min" placeholderTextColor={T.muted} style={{ width: 48, minHeight: 27, paddingHorizontal: 5, borderRadius: curva(7), borderWidth: sinBordes ? 0 : 1, borderColor: errorMinutos ? T.danger : T.line, backgroundColor: T.panel2, color: T.text, fontSize: 12, textAlign: 'center' }} /></View>}
    </> : <Text numberOfLines={1} style={{ maxWidth: estrecho ? 60 : 120, color: T.muted, fontSize: 12, fontWeight: '700' }}>{contextoActual || (timer.mode === 'countdown' ? tr('Temporizador') : tr('Cronómetro'))}</Text>}
    <Text accessibilityLabel={tr('Tiempo del temporizador')} style={{ minWidth: 55, color: T.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center' }}>{formatearSegundos(segundos)}</Text>
    {!timer ? <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} disabled={modo === 'countdown' && (Boolean(errorMinutos) || !minutosTexto)} onPress={() => modo === 'countdown' ? onStart(null, 'countdown', minutos) : onStart(null, 'stopwatch')} accessibilityRole="button" accessibilityLabel={tr('Iniciar cronómetro o temporizador')} style={[C.button, { minHeight: 29, paddingHorizontal: 9, paddingVertical: 4, opacity: modo === 'countdown' && (Boolean(errorMinutos) || !minutosTexto) ? .5 : 1, ...(sinBordes ? { backgroundColor: 'transparent', borderWidth: 0, borderColor: 'transparent' } : {}) }]}><Play size={13} color={sinBordes ? T.accent : T.onAccent} />{!estrecho && <Text style={{ color: sinBordes ? T.accentText : 'white', fontSize: 12, fontWeight: '800' }}>{tr('Iniciar')}</Text>}</Pressable> : <>
      <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={timer.running ? onPause : onResume} accessibilityRole="button" accessibilityLabel={timer.running ? tr('Pausar temporizador') : tr('Continuar temporizador')} style={[boton(false), { flexDirection: 'row', gap: 4 }]}>{timer.running ? <Pause size={12} color={T.text} /> : <Play size={12} color={T.accent} />}{!estrecho && <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{timer.running ? tr('Pausa') : tr('Seguir')}</Text>}</Pressable>
      <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={onStop} accessibilityRole="button" accessibilityLabel={tr('Detener y guardar sesión')} style={[boton(false), { paddingHorizontal: 7 }]}><RotateCcw size={12} color={T.danger} /></Pressable>
    </>}
    {!timer && <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel={tr('Configurar temporizador')} title={tr('Configurar temporizador')} style={[boton(false), { minWidth: 29, paddingHorizontal: 6 }]}><Timer size={13} color={T.muted} /></Pressable>}
  </View>;
}

export function ConfigurarTemporizador({
  T,
  C,
  minutosIniciales = 25,
  onCambiarMinutos = () => {},
  onStart,
  onClose
}) {
  const [textoMinutos, setTextoMinutos] = useState(String(minutosIniciales));
  const numeroValido = /^\d{1,4}$/.test(textoMinutos) && Number(textoMinutos) >= 1 && Number(textoMinutos) <= 1440;
  const elegir = valor => { onCambiarMinutos(valor); setTextoMinutos(String(valor)); };
  return <View style={{ gap: 10 }}>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Elige una duración entre 1 y 1.440 minutos. Los atajos son opcionales.')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[15, 25, 45, 60].map(n => <Pressable onPress={() => elegir(n)} key={n} accessibilityRole="button" accessibilityState={{ selected: Number(textoMinutos) === n }} aria-pressed={Number(textoMinutos) === n} style={{ flex: 1, minWidth: 55, padding: 12, borderRadius: curva(11), backgroundColor: Number(textoMinutos) === n ? T.accent + '25' : T.panel2, alignItems: 'center' }}><Text style={{ color: Number(textoMinutos) === n ? T.accentText : T.text, fontWeight: '700' }}>{n}m</Text></Pressable>)}</View>
    <TextInput value={textoMinutos} onChangeText={valor => { setTextoMinutos(valor); if (/^\d{1,4}$/.test(valor) && Number(valor) >= 1 && Number(valor) <= 1440) onCambiarMinutos(Number(valor)); }} keyboardType="number-pad" inputMode="numeric" maxLength={4} accessibilityLabel={tr('Duración personalizada en minutos')} placeholder={tr('Minutos')} placeholderTextColor={T.muted} style={{ color: T.text, fontSize: 12, backgroundColor: T.panel2, borderWidth: 1, borderColor: numeroValido ? T.line : T.danger, borderRadius: curva(9), paddingHorizontal: 10, paddingVertical: 9 }} />
    {!numeroValido && <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{tr('Escribe un número entero entre 1 y 1.440.')}</Text>}
    <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={!numeroValido} onPress={() => onStart(Number(textoMinutos))} style={[C.button, { marginTop: 8, opacity: numeroValido ? 1 : .5 }]}><Play color={T.onAccent} size={15} /><Text style={{ color: T.onAccent, fontWeight: '700' }}>{tr('Iniciar temporizador')}</Text></Pressable>
    <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={onClose} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: T.muted }}>{tr('Cancelar')}</Text></Pressable>
  </View>;
}
