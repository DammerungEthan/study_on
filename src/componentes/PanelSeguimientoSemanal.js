import { tr, locale } from '../i18n';
// Compara la planificación horaria con las sesiones que realmente se registraron.
import React, { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { CalendarClock } from 'lucide-react-native';
import { parseFecha } from '../datos/constantes';
import { formatearAcumulado } from '../datos/normalizacion';
import { milisegundosTranscurridos } from '../datos/estadisticas';
import { curva } from '../datos/curva';

const minutosEvento = evento => {
  const [horaInicio, minutoInicio] = String(evento.horaInicio || '').split(':').map(Number);
  const [horaFin, minutoFin] = String(evento.horaFin || '').split(':').map(Number);
  if (![horaInicio, minutoInicio, horaFin, minutoFin].every(Number.isFinite)) return 0;
  return Math.max(0, horaFin * 60 + minutoFin - horaInicio * 60 - minutoInicio);
};

export function PanelSeguimientoSemanal({ registros, tareas, eventos, rango, temporizador, metaMinutos, T, C }) {
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!temporizador?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [temporizador?.running, temporizador?.inicioTramo]);

  const resumen = useMemo(() => {
    const [desde, hasta] = rango;
    const segundosRegistrados = registros.reduce((total, registro) =>
      registro.fecha >= desde && registro.fecha <= hasta
        ? total + (registro.segundos ?? (registro.minutos || 0) * 60)
        : total, 0);
    const segundosEnCurso = temporizador?.target?.fecha >= desde && temporizador?.target?.fecha <= hasta
      ? Math.floor(milisegundosTranscurridos(temporizador, ahora) / 1000)
      : 0;
    const minutosTareas = tareas.reduce((total, tarea) =>
      tarea.fecha >= desde && tarea.fecha <= hasta ? total + Math.max(0, Number(tarea.minutos) || 0) : total, 0);
    const minutosEventos = eventos.reduce((total, evento) =>
      evento.fecha >= desde && evento.fecha <= hasta ? total + minutosEvento(evento) : total, 0);
    return {
      estudiado: segundosRegistrados + segundosEnCurso,
      planificado: minutosTareas + minutosEventos
    };
  }, [registros, tareas, eventos, rango, temporizador, ahora]);

  const metaSegundos = Math.max(0, Number(metaMinutos) || 0) * 60;
  const porcentajePlan = resumen.planificado ? Math.min(100, resumen.estudiado / (resumen.planificado * 60) * 100) : 0;
  const porcentajeMeta = metaSegundos ? Math.min(100, resumen.estudiado / metaSegundos * 100) : 0;
  const fechaLunes = parseFecha(rango[0]);
  const etiquetaSemana = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(fechaLunes);

  const barra = porcentaje => <View style={{ height: 6, borderRadius: curva(3), overflow: 'hidden', backgroundColor: T.panel2 }}>
    <View style={{ width: `${porcentaje}%`, height: '100%', borderRadius: curva(3), backgroundColor: T.accent }} />
  </View>;

  return <View style={[C.panel, { backgroundColor: 'transparent', borderBottomWidth: 1, borderColor: T.line, borderRadius: 0, padding: 14, gap: 10 }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <CalendarClock size={14} color={T.accent} />
        <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Planificado y estudiado')}</Text>
      </View>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Semana del') + ' '}{etiquetaSemana}</Text>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1, padding: 9, borderBottomWidth: 1, borderColor: T.line }}>
        <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Planificado')}</Text>
        <Text style={{ color: T.text, fontSize: 14, fontWeight: '800', marginTop: 3 }}>{formatearAcumulado(resumen.planificado * 60)}</Text>
      </View>
      <View style={{ flex: 1, padding: 9, borderBottomWidth: 1, borderColor: T.line }}>
        <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Estudiado')}</Text>
        <Text style={{ color: T.text, fontSize: 14, fontWeight: '800', marginTop: 3 }}>{formatearAcumulado(resumen.estudiado)}</Text>
      </View>
    </View>
    {resumen.planificado > 0 && <View style={{ gap: 5 }}>
      {barra(porcentajePlan)}
      <Text style={{ color: T.muted, fontSize: 12 }}>{Math.round(porcentajePlan)}{tr('% del tiempo estimado')}</Text>
    </View>}
    {metaSegundos > 0 && <View style={{ gap: 5 }}>
      {barra(porcentajeMeta)}
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Meta semanal:') + ' '}{formatearAcumulado(metaSegundos)} · {Math.round(porcentajeMeta)}%</Text>
    </View>}
    <Text title={tr('Planificado suma las estimaciones de tareas (incluidas las completadas) y la duración de los eventos con hora, que pueden solaparse. Estudiado suma todas las sesiones, con o sin proyecto; las pausas no cuentan.')} style={{ color: T.muted, fontSize: 12, lineHeight: 17 }}>{tr('Planificado: tareas y eventos con hora. Estudiado: todas las sesiones.')}</Text>
  </View>;
}
