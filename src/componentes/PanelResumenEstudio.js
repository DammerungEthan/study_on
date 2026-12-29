import { tr } from '../i18n';
import React, { memo, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { formatearAcumulado } from '../datos/normalizacion';
import { milisegundosTranscurridos } from '../datos/estadisticas';

const TarjetaEstadistica = memo(function TarjetaEstadistica({ titulo, valor, Icono, color, T, C, compacto }) {
  return <View style={[C.panel, { backgroundColor: 'transparent', borderBottomWidth: 1, borderColor: T.line, borderWidth: 0, borderBottomColor: T.line }, {
    flex: 1,
    minWidth: compacto ? 96 : 110,
    padding: compacto ? 8 : 10,
    borderRadius: 0
  }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icono size={12} color={color} />
      <Text numberOfLines={2} style={{ flexShrink: 1, fontSize: 12, lineHeight: 10, color: T.muted, fontWeight: '600' }}>{titulo}</Text>
    </View><Text numberOfLines={1} style={{ fontSize: compacto ? 14 : 15, fontWeight: '800', color: T.text, marginTop: 5 }}>{valor}</Text>
  </View>;
});

const DEFINICION_METRICA = {
  anio: tr('Suma las sesiones registradas entre el 1 de enero y el 31 de diciembre del año actual. Incluye el tramo activo del temporizador; las pausas no suman.'),
  mes: tr('Suma las sesiones registradas desde el primer día del mes actual. Incluye el tramo activo del temporizador; las pausas no suman.'),
  semana: tr('Suma las sesiones registradas de lunes a domingo de esta semana. Incluye el tramo activo del temporizador; las pausas no suman.'),
  dia: tr('Suma las sesiones registradas hoy. Incluye el tramo activo del temporizador; las pausas no suman.'),
  racha: tr('Días consecutivos con al menos una sesión registrada; la racha empieza hoy o ayer.')
};

export const PanelEstadisticas = memo(function PanelEstadisticas({ registros, rangos, temporizador, racha, T, C, compacto, iconos, preferenciasMetricas }) {
  const [ahora, setAhora] = useState(Date.now);
  useEffect(() => {
    if (!temporizador?.running) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [temporizador?.running, temporizador?.inicioTramo]);
  const segundosEnCurso = Math.floor(milisegundosTranscurridos(temporizador, ahora) / 1000);
  const acumulados = useMemo(() => Object.fromEntries(Object.entries(rangos).map(([periodo, [desde, hasta]]) => {
    let segundos = registros.reduce((total, registro) => registro.fecha >= desde && registro.fecha <= hasta
      ? total + (registro.segundos ?? (registro.minutos || 0) * 60)
      : total, 0);
    if (temporizador?.target?.fecha >= desde && temporizador?.target?.fecha <= hasta) segundos += segundosEnCurso;
    return [periodo, segundos];
  })), [registros, rangos, temporizador?.target?.fecha, segundosEnCurso]);
  const definiciones = {
    anio: [tr('Este año'), formatearAcumulado(acumulados.anio), iconos.anio, T.accent],
    mes: [tr('Este mes'), formatearAcumulado(acumulados.mes), iconos.mes, T.accent2],
    semana: [tr('Esta semana'), formatearAcumulado(acumulados.semana), iconos.semana, T.orange],
    dia: [tr('Hoy'), formatearAcumulado(acumulados.dia), iconos.dia, T.pink],
    racha: [tr('Racha'), `${racha} ${racha === 1 ? tr('día') : tr('días')}`, iconos.racha, T.accent2]
  };
  const visibles = preferenciasMetricas?.visibles || Object.keys(definiciones);
  const orden = preferenciasMetricas?.orden || Object.keys(definiciones);
  const estadisticas = orden.filter(clave => visibles.includes(clave) && definiciones[clave]).map(clave => [clave, ...definiciones[clave]]);
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
    {estadisticas.map(([clave, titulo, valor, Icono, color]) => <View key={clave} title={DEFINICION_METRICA[clave]} accessibilityLabel={`${titulo}: ${valor}`} accessibilityHint={DEFINICION_METRICA[clave]} style={{ flex: 1, minWidth: compacto ? 96 : 110 }}>
      <TarjetaEstadistica titulo={titulo} valor={valor} Icono={Icono} color={color} T={T} C={C} compacto={compacto} />
    </View>)}
  </View>;
});

function TarjetaResumen({
  titulo,
  valor,
  detalle,
  color,
  Icono,
  T,
  C,
  compacto
}) {
  return <View style={[C.panel, { backgroundColor: 'transparent', borderBottomWidth: 1, borderColor: T.line, borderWidth: 0, borderBottomColor: T.line }, {
    flex: 1,
    minWidth: compacto ? 132 : 170,
    padding: 10,
    borderRadius: 0,
    backgroundColor: 'transparent',
    borderColor: T.line,
    borderWidth: 0
  }]}>
      <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    }}>
        <Icono size={13} color={color} />
        <Text numberOfLines={2} style={{
        flex: 1,
        color: T.muted,
        fontSize: 12,
        fontWeight: '700'
      }}>
          {titulo}
        </Text>
      </View>
      <Text numberOfLines={1} style={{
      color: T.text,
      fontSize: 12,
      fontWeight: '800',
      marginTop: 6
    }}>
        {valor}
      </Text>
      <Text numberOfLines={1} style={{
      color: T.muted,
      fontSize: 12,
      marginTop: 2
    }}>
        {detalle}
      </Text>
    </View>;
}
export function PanelResumenEstudio({
  elementos,
  temporizador,
  asignaturasOrdenadas,
  asignaturaEnCursoId,
  T,
  C,
  compacto
}) {
  const [ahora, setAhora] = useState(Date.now);
  const actualizarAsignaturasEnVivo = elementos.some(elemento => elemento.tipo === 'masTiempo' || elemento.tipo === 'menosTiempo');
  useEffect(() => {
    if (!temporizador?.running || !actualizarAsignaturasEnVivo) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [temporizador?.running, temporizador?.inicioTramo, actualizarAsignaturasEnVivo]);
  const segundosEnCurso = actualizarAsignaturasEnVivo ? Math.floor(milisegundosTranscurridos(temporizador, ahora) / 1000) : 0;
  const atencionEnVivo = useMemo(() => asignaturasOrdenadas.map(asignatura => ({
    ...asignatura,
    segundos: asignatura.segundos + (asignatura.id === asignaturaEnCursoId ? segundosEnCurso : 0)
  })).sort((a, b) => b.segundos - a.segundos), [asignaturasOrdenadas, asignaturaEnCursoId, segundosEnCurso]);
  const masAtencion = atencionEnVivo.find(asignatura => asignatura.segundos > 0);
  const menosAtencion = atencionEnVivo.some(asignatura => asignatura.segundos > 0) ? atencionEnVivo.at(-1) : null;
  const elementosVisibles = elementos.map(elemento => {
    if (elemento.tipo === 'masTiempo' && asignaturasOrdenadas) return {
      ...elemento,
      valor: masAtencion?.nombre || tr('Sin datos'),
      detalle: masAtencion?.segundos ? tr('Histórico · {0}', formatearAcumulado(masAtencion.segundos)) : tr('Sin tiempo registrado')
    };
    if (elemento.tipo === 'menosTiempo' && asignaturasOrdenadas) return {
      ...elemento,
      valor: menosAtencion?.nombre || tr('Sin asignaturas'),
      detalle: menosAtencion?.segundos ? tr('Histórico · {0}', formatearAcumulado(menosAtencion.segundos)) : tr('Sin sesiones aún')
    };
    return elemento;
  });
  return <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  }}>
      {elementosVisibles.map(elemento => <TarjetaResumen key={elemento.titulo} {...elemento} T={T} C={C} compacto={compacto} />)}
    </View>;
}
