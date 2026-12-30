import { tr } from '../i18n';
// Calendario mensual compacto para elegir un día.
import { Pressable, Text, View } from 'react-native';
import { fechaKey } from '../datos/constantes';
import { curva } from '../datos/curva';

export function CuadriculaCalendario({
  dia,
  selectedDate = dia,
  T,
  datos,
  festivos = [],
  evaluaciones = [],
  onSelect,
  compacto = false
}) {
  const y = dia.getFullYear(),
    m = dia.getMonth(),
    first = (new Date(y, m, 1).getDay() + 6) % 7,
    days = new Date(y, m + 1, 0).getDate(),
    cells = Array.from({
      length: Math.ceil((first + days) / 7) * 7
    }, (_, i) => i - first + 1),
    occupied = new Set((datos.proyectos || []).flatMap(p => (p.bloques || []).map(b => b.fecha))),
    festivosPorFecha = new Map(festivos.map(festivo => [festivo.fecha, festivo.nombre])),
    evaluacionesPorFecha = new Map();
  evaluaciones.forEach(evaluacion => {
    if (!evaluacionesPorFecha.has(evaluacion.fecha)) evaluacionesPorFecha.set(evaluacion.fecha, []);
    evaluacionesPorFecha.get(evaluacion.fecha).push(evaluacion);
  });
  return <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap'
  }}>{cells.map((n, i) => {
      const valid = n > 0 && n <= days,
        d = valid ? new Date(y, m, n) : null,
        key = d && fechaKey(d),
        selected = Boolean(selectedDate && key === fechaKey(selectedDate)),
        festivo = key ? festivosPorFecha.get(key) : null,
        evaluacionesDia = key ? evaluacionesPorFecha.get(key) || [] : [],
        tieneEvaluacion = evaluacionesDia.length > 0,
        titulosEvaluaciones = evaluacionesDia.map(item => item.titulo).filter(Boolean).join(', ');
      return <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={i} onPress={() => valid && onSelect(d)} style={{
        width: '14.285%',
        height: compacto ? 30 : 40,
        alignItems: 'center',
        justifyContent: 'center'
      }} title={[festivo, tieneEvaluacion ? tr('{0} evaluación(es): {1}', evaluacionesDia.length, titulosEvaluaciones) : ''].filter(Boolean).join(' · ') || undefined} accessibilityLabel={valid ? `${n}${festivo ? `, ${festivo}` : ''}${tieneEvaluacion ? tr(', {0} evaluación{1}: {2}', evaluacionesDia.length, evaluacionesDia.length === 1 ? '' : 'es', titulosEvaluaciones) : ''}` : undefined}>{valid && <View style={{
          width: compacto ? 25 : 32,
          height: compacto ? 25 : 32,
          borderRadius: curva(compacto ? 8 : 11),
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? T.accent : tieneEvaluacion ? T.orange + '28' : 'transparent',
          borderWidth: tieneEvaluacion && !selected ? 1 : 0,
          borderColor: tieneEvaluacion ? T.orange : 'transparent'
        }}><Text style={{
            color: selected ? T.onAccent : festivo ? T.dangerText : T.text,
            fontSize: compacto ? 11 : 12,
            fontWeight: selected || festivo ? '800' : '500'
          }}>{n}</Text>{occupied.has(key) && !selected && <View style={{
            position: 'absolute',
            bottom: 1,
            width: 4,
            height: 4,
            borderRadius: curva(4),
            backgroundColor: T.accent
          }} />}{tieneEvaluacion && <View style={{ position: 'absolute', bottom: 0, right: 0, minWidth: evaluacionesDia.length > 1 ? 9 : 4, height: 4, borderRadius: curva(3), backgroundColor: T.orange, alignItems: 'center', justifyContent: 'center' }}>{evaluacionesDia.length > 1 && <Text style={{ color: 'white', fontSize: 4, lineHeight: 4, fontWeight: '800' }}>{evaluacionesDia.length > 9 ? '9+' : evaluacionesDia.length}</Text>}</View>}{festivo && <View style={{ position: 'absolute', top: 1, right: 1, width: 4, height: 4, borderRadius: curva(3), backgroundColor: T.danger }} />}</View>}</Pressable>;
    })}</View>;
}
