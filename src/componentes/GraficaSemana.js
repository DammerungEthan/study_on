import { tr, INICIALES_DIAS, locale } from '../i18n';
// Tiempo registrado de lunes a domingo. La escala parte de una hora para no exagerar días cortos.
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { fechaKey } from '../datos/constantes';
import { formatearAcumulado } from '../datos/normalizacion';
import { lunesDeSemana } from '../datos/estadisticas';
import { curva } from '../datos/curva';
import { milisegundosTranscurridos } from '../datos/estadisticas';

const ALTO = 96;

export function GraficaSemana({ T, dia, segundosPorFecha, temporizador, metaMinutos = 0 }) {
  const [senalado, setSenalado] = useState(null);
  // La sesión en marcha cuenta igual que en las cifras de al lado.
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    setAhora(Date.now());
    if (!temporizador?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [temporizador?.running, temporizador?.inicioTramo]);
  const enCurso = temporizador ? Math.floor(milisegundosTranscurridos(temporizador, ahora) / 1000) : 0;
  const hoy = fechaKey(new Date());
  const lunes = lunesDeSemana(dia);
  const dias = Array.from({ length: 7 }, (_, indice) => {
    const fecha = new Date(lunes);
    fecha.setDate(fecha.getDate() + indice);
    const clave = fechaKey(fecha);
    return { clave, inicial: INICIALES_DIAS[indice], nombre: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric' }).format(fecha), segundos: (segundosPorFecha[clave] || 0) + (temporizador?.target?.fecha === clave ? enCurso : 0) };
  });
  const total = dias.reduce((suma, item) => suma + item.segundos, 0);
  const mayor = Math.max(...dias.map(item => item.segundos));
  const escala = Math.max(3600, mayor);
  // Con todos los valores a la vista se amontonan: se rotulan el mayor, hoy y el señalado.
  const rotulado = item => item.segundos > 0 && (senalado ? senalado === item.clave : item.segundos === mayor || item.clave === hoy);
  const meta = Math.max(0, Number(metaMinutos) || 0) * 60;
  const avance = meta ? Math.min(100, total / meta * 100) : 0;

  return <View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
      <View><Text accessibilityRole="header" style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{tr('Enfoque semanal')}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Tiempo real registrado')}</Text></View>
      <Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{formatearAcumulado(total)}</Text>
    </View>
    <View style={{ flexDirection: 'row', marginTop: 14, borderBottomWidth: 1, borderColor: T.line }}>
      {dias.map(item => <View key={item.clave} accessibilityRole="img" accessibilityLabel={`${item.nombre}: ${formatearAcumulado(item.segundos)}`} title={`${item.nombre}: ${formatearAcumulado(item.segundos)}`} onMouseEnter={() => setSenalado(item.clave)} onMouseLeave={() => setSenalado(null)} style={{ flex: 1, height: ALTO + 20, alignItems: 'center', justifyContent: 'flex-end' }}>
        {rotulado(item) ? <Text style={{ color: T.text, fontSize: 11, fontWeight: '700', marginBottom: 4, whiteSpace: 'nowrap' }}>{formatearAcumulado(item.segundos)}</Text> : null}
        <View style={{ width: 24, maxWidth: '70%', height: item.segundos ? Math.max(3, item.segundos / escala * ALTO) : 0, borderTopLeftRadius: curva(4), borderTopRightRadius: curva(4), backgroundColor: T.accent }} />
      </View>)}
    </View>
    <View style={{ flexDirection: 'row', marginTop: 6 }}>{dias.map(item => <Text key={item.clave} style={{ flex: 1, textAlign: 'center', color: item.clave === hoy ? T.text : T.muted, fontSize: 12, fontWeight: item.clave === hoy ? '800' : '500' }}>{item.inicial}</Text>)}</View>
    {meta ? <View style={{ gap: 6, marginTop: 12 }}>
      <View style={{ height: 6, borderRadius: curva(3), overflow: 'hidden', backgroundColor: T.panel2 }}><View style={{ width: `${avance}%`, height: '100%', borderRadius: curva(3), backgroundColor: T.accent }} /></View>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Meta semanal:') + ' '}{formatearAcumulado(meta)} · {Math.round(avance)}%</Text>
    </View> : null}
  </View>;
}
