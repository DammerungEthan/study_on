// Panel principal del cronómetro y selector del temporizador.
import React, { memo, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react-native';
import { formatearSegundos } from '../datos/constantes';
import { milisegundosTranscurridos } from '../datos/estadisticas';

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
  const claveObjetivo = timer?.target?.subtareaId || timer?.target?.tareaId || timer?.target?.bloqueId || timer?.target?.proyectoId || timer?.target?.asignaturaId || 'personal';
  const finalizadoRef = useRef(false);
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
    if (!timer || timer.mode !== 'countdown' || current > 0) {
      finalizadoRef.current = false;
      return;
    }
    if (timer.running && !finalizadoRef.current) {
      finalizadoRef.current = true;
      if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion);
      onComplete?.();
    }
  }, [timer?.mode, timer?.running, current, onComplete, notaReanudacion, borradorReanudacion, onSaveNotaReanudacion]);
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
        }}>Temporizador</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>{contextoActual || (timer?.target?.subtareaId ? 'Temporizador de subtarea' : timer?.target?.tareaId ? 'Temporizador de tarea' : 'Enfoque personal')}</Text></View><Timer size={18} color={T.accent} /></View>
  {!timer && <View style={{
      flexDirection: 'row',
      gap: 6,
      marginTop: 13
    }}>
   <Pressable onPress={() => setModo('stopwatch')} style={{
        flex: 1,
        padding: 9,
        borderRadius: 9,
        backgroundColor: modo === 'stopwatch' ? T.accent + '25' : T.panel2,
        alignItems: 'center'
   }}><Text style={{
          fontSize: 10,
          color: modo === 'stopwatch' ? T.accent : T.muted,
          fontWeight: '700'
        }}>Cronómetro</Text></Pressable>
   <Pressable onPress={() => setModo('countdown')} style={{
        flex: 1,
        padding: 9,
        borderRadius: 9,
        backgroundColor: modo === 'countdown' ? T.accent + '25' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          fontSize: 10,
          color: modo === 'countdown' ? T.accent : T.muted,
          fontWeight: '700'
        }}>Temporizador</Text></Pressable>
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
    }}>{[15, 25, 45, 60].map(n => <Pressable key={n} onPress={() => setMinutos(n)} style={{
        flex: 1,
        padding: 8,
        borderRadius: 9,
        backgroundColor: minutos === n ? T.accent + '30' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          fontSize: 10,
          color: minutos === n ? T.accent : T.text,
          fontWeight: '700'
        }}>{n} min</Text></Pressable>)}</View>}
  {!timer ? <Pressable onPress={() => modo === 'countdown' ? onStart(null, 'countdown', minutos) : onStart(null, 'stopwatch')} style={C.button}><Play size={14} color="white" /><Text style={{
        color: 'white',
        fontWeight: '700',
        fontSize: 11
      }}>{modo === 'countdown' ? 'Iniciar temporizador' : 'Iniciar cronómetro'}</Text></Pressable> : <View style={{
      flexDirection: 'row',
      gap: 7
    }}>{timer.running ? <Pressable onPress={() => { if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion); onPause(); }} style={[C.button, {
        flex: 1,
        backgroundColor: T.panel2
      }]}><Pause size={14} color={T.text} /><Text style={{
          color: T.text,
          fontSize: 11,
          fontWeight: '700'
        }}>Pausar</Text></Pressable> : <Pressable onPress={onResume} style={[C.button, {
        flex: 1
      }]}><Play size={14} color="white" /><Text style={{
          color: 'white',
          fontSize: 11,
          fontWeight: '700'
        }}>Continuar</Text></Pressable>}<Pressable onPress={() => { if (notaReanudacion !== borradorReanudacion) onSaveNotaReanudacion?.(borradorReanudacion); onStop(); }} style={[C.button, {
        backgroundColor: T.danger + '25'
      }]}><RotateCcw size={14} color={T.danger} /><Text style={{
          color: T.danger,
          fontSize: 11,
          fontWeight: '700'
        }}>Stop</Text></Pressable></View>}
  {timer && <View style={{ marginTop: 10, gap: 6 }}>
    {mostrarNotaReanudacion ? <TextInput
      value={borradorReanudacion}
      onChangeText={setBorradorReanudacion}
      onBlur={evento => onSaveNotaReanudacion?.(evento.nativeEvent.text)}
      placeholder="¿Qué sigue cuando vuelvas?"
      placeholderTextColor={T.muted}
      accessibilityLabel="Nota para retomar esta sesión"
      multiline
      maxLength={280}
      style={{ color: T.text, fontSize: 10, minHeight: 42, maxHeight: 76, textAlignVertical: 'top', backgroundColor: T.panel2, borderColor: T.line, borderWidth: 1, borderRadius: 9, padding: 8 }}
    /> : <Pressable onPress={() => setMostrarNotaReanudacion(true)} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}><Text style={{ color: T.accent, fontSize: 9, fontWeight: '700' }}>＋ Nota para retomar</Text></Pressable>}
    {notaReanudacion && <Text style={{ color: T.muted, fontSize: 8 }}>Se conserva para la próxima sesión de esta misma actividad.</Text>}
  </View>}
 </View>;
});

// Controles compactos para mantener el cronómetro siempre disponible en el encabezado.
export function TemporizadorEncabezado({ T, C, timer, onStart, onPause, onResume, onStop, onComplete, onOpenSettings, contextoActual }) {
  const [modo, setModo] = useState('stopwatch');
  const [minutos, setMinutos] = useState(25);
  const [ahora, setAhora] = useState(Date.now);
  const finalizadoRef = useRef(false);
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
    if (!timer || timer.mode !== 'countdown' || segundos > 0) {
      finalizadoRef.current = false;
      return;
    }
    if (timer.running && !finalizadoRef.current) {
      finalizadoRef.current = true;
      onComplete?.();
    }
  }, [timer?.mode, timer?.running, segundos, onComplete]);
  const boton = activo => ({
    minHeight: 29,
    paddingHorizontal: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: activo ? T.accent + '25' : T.panel2,
    borderWidth: 1,
    borderColor: activo ? T.accent + '80' : T.line
  });
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 11, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
    {!timer ? <>
      <Pressable onPress={() => setModo('stopwatch')} accessibilityRole="button" accessibilityState={{ selected: modo === 'stopwatch' }} style={boton(modo === 'stopwatch')}><Text style={{ color: modo === 'stopwatch' ? T.accent : T.muted, fontSize: 9, fontWeight: '800' }}>Cronómetro</Text></Pressable>
      <Pressable onPress={() => setModo('countdown')} accessibilityRole="button" accessibilityState={{ selected: modo === 'countdown' }} style={boton(modo === 'countdown')}><Text style={{ color: modo === 'countdown' ? T.accent : T.muted, fontSize: 9, fontWeight: '800' }}>Temporizador</Text></Pressable>
      {modo === 'countdown' && <View style={{ flexDirection: 'row', gap: 3 }}>{[15, 25, 45].map(valor => <Pressable key={valor} onPress={() => setMinutos(valor)} style={{ ...boton(minutos === valor), minHeight: 27, paddingHorizontal: 6 }}><Text style={{ color: minutos === valor ? T.accent : T.muted, fontSize: 8, fontWeight: '700' }}>{valor}m</Text></Pressable>)}</View>}
    </> : <Text numberOfLines={1} style={{ maxWidth: 120, color: T.muted, fontSize: 9, fontWeight: '700' }}>{contextoActual || (timer.mode === 'countdown' ? 'Temporizador' : 'Cronómetro')}</Text>}
    <Text accessibilityLabel="Tiempo del temporizador" style={{ minWidth: 55, color: T.text, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'center' }}>{formatearSegundos(segundos)}</Text>
    {!timer ? <Pressable onPress={() => modo === 'countdown' ? onStart(null, 'countdown', minutos) : onStart(null, 'stopwatch')} accessibilityRole="button" accessibilityLabel="Iniciar cronómetro o temporizador" style={[C.button, { minHeight: 29, paddingHorizontal: 9, paddingVertical: 4 }]}><Play size={13} color="white" /><Text style={{ color: 'white', fontSize: 9, fontWeight: '800' }}>Iniciar</Text></Pressable> : <>
      <Pressable onPress={timer.running ? onPause : onResume} accessibilityRole="button" accessibilityLabel={timer.running ? 'Pausar temporizador' : 'Continuar temporizador'} style={[boton(false), { flexDirection: 'row', gap: 4 }]}>{timer.running ? <Pause size={12} color={T.text} /> : <Play size={12} color={T.accent} />}<Text style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>{timer.running ? 'Pausa' : 'Seguir'}</Text></Pressable>
      <Pressable onPress={onStop} accessibilityRole="button" accessibilityLabel="Detener y guardar sesión" style={[boton(false), { paddingHorizontal: 7 }]}><RotateCcw size={12} color={T.danger} /></Pressable>
    </>}
    {!timer && <Pressable onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel="Configurar temporizador" title="Configurar temporizador" style={[boton(false), { minWidth: 29, paddingHorizontal: 6 }]}><Timer size={13} color={T.muted} /></Pressable>}
  </View>;
}

export function ConfigurarTemporizador({
  T,
  C,
  onStart,
  onClose
}) {
  const [m, setM] = useState(25);
  return <View><Text style={{
      color: T.muted,
      fontSize: 12,
      marginBottom: 14
    }}>Elige cuánto tiempo quieres estudiar.</Text><View style={{
      flexDirection: 'row',
      gap: 8
    }}>{[15, 25, 45, 60].map(n => <Pressable onPress={() => setM(n)} key={n} style={{
        flex: 1,
        padding: 12,
        borderRadius: 11,
        backgroundColor: m === n ? T.accent + '25' : T.panel2,
        alignItems: 'center'
      }}><Text style={{
          color: m === n ? T.accent : T.text,
          fontWeight: '700'
        }}>{n}m</Text></Pressable>)}</View><Pressable onPress={() => onStart(m)} style={[C.button, {
      marginTop: 20
    }]}><Play color="white" size={15} /><Text style={{
        color: 'white',
        fontWeight: '700'
      }}>Iniciar temporizador</Text></Pressable><Pressable onPress={onClose} style={{
      padding: 12,
      alignItems: 'center'
    }}><Text style={{
        color: T.muted
      }}>Cancelar</Text></Pressable></View>;
}
