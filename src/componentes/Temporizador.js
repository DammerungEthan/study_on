// Panel principal del cronómetro y selector del temporizador.
import React, { memo, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react-native';
import { formatearSegundos } from '../datos/constantes';

export const RelojEnVivo = memo(function RelojEnVivo({ temporizador, onTick, children }) {
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!temporizador?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [temporizador?.running]);
  useEffect(() => { onTick?.(ahora); }, [ahora, onTick]);
  return children;
});

export function PanelTemporizador({
  T,
  C,
  timer,
  onStart,
  onPause,
  onResume,
  onStop
}) {
  const [modo, setModo] = useState('stopwatch');
  const [minutos, setMinutos] = useState(25);
  const current = timer ? timer.mode === 'countdown' ? timer.remainingSec : timer.elapsedSec : 0;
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
        }}>{timer?.target?.subtareaId ? 'Temporizador de subtarea' : timer?.target?.tareaId ? 'Temporizador de tarea' : 'Enfoque personal'}</Text></View><Timer size={18} color={T.accent} /></View>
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
    }}>{timer.running ? <Pressable onPress={onPause} style={[C.button, {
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
        }}>Continuar</Text></Pressable>}<Pressable onPress={onStop} style={[C.button, {
        backgroundColor: T.danger + '25'
      }]}><RotateCcw size={14} color={T.danger} /><Text style={{
          color: T.danger,
          fontSize: 11,
          fontWeight: '700'
        }}>Stop</Text></Pressable></View>}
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
