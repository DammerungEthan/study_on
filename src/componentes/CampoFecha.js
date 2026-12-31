import { tr, INICIALES_DIAS } from '../i18n';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { fechaKey, parseFecha, tituloMes } from '../datos/constantes';
import { CuadriculaCalendario } from './Calendario';
import { curva } from '../datos/curva';

export function CampoFecha({ value, onChange, T, style, compact = false }) {
  const [abierto, setAbierto] = useState(false);
  const fecha = parseFecha(value) || new Date();
  const [mes, setMes] = useState(new Date(fecha.getFullYear(), fecha.getMonth(), 1));
  useEffect(() => {
    const nuevaFecha = parseFecha(value);
    if (nuevaFecha) setMes(new Date(nuevaFecha.getFullYear(), nuevaFecha.getMonth(), 1));
  }, [value]);
  const moverMes = delta => setMes(actual => new Date(actual.getFullYear(), actual.getMonth() + delta, 1));
  return <View style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <TextInput accessibilityLabel={tr('Fecha (AAAA-MM-DD)')} value={value || ''} onChangeText={onChange} placeholder="AAAA-MM-DD" placeholderTextColor={T.muted} style={[style, { flex: 1, minWidth: 0 }]} />
      <Pressable onPress={() => setAbierto(actual => !actual)} accessibilityRole="button" accessibilityLabel={abierto ? tr('Cerrar calendario') : tr('Elegir fecha en calendario')} style={{ padding: 9, borderRadius: curva(8), backgroundColor: T.panel2 }}><CalendarDays size={16} color={T.accent} /></Pressable>
    </View>
    {abierto && <View style={{ padding: 8, borderRadius: curva(9), backgroundColor: T.panel2, width: compact ? '100%' : 250 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => moverMes(-1)} accessibilityLabel={tr('Mes anterior')}><ChevronLeft size={16} color={T.muted} /></Pressable><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tituloMes(mes)}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => moverMes(1)} accessibilityLabel={tr('Mes siguiente')}><ChevronRight size={16} color={T.muted} /></Pressable></View>
      <View style={{ flexDirection: 'row' }}>{INICIALES_DIAS.map((dia, i) => <Text key={`${dia}-${i}`} style={{ width: '14.285%', textAlign: 'center', color: T.muted, fontSize: 12 }}>{dia}</Text>)}</View>
      <CuadriculaCalendario dia={mes} selectedDate={fecha} T={T} datos={{ proyectos: [] }} compacto onSelect={dia => { if (!dia) return; onChange(fechaKey(dia)); setAbierto(false); }} />
    </View>}
  </View>;
}
