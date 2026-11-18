// Calendario mensual compacto para elegir un día.
import { Pressable, Text, View } from 'react-native';
import { fechaKey } from '../datos/constantes';

export function CuadriculaCalendario({
  dia,
  selectedDate = dia,
  T,
  datos,
  onSelect
}) {
  const y = dia.getFullYear(),
    m = dia.getMonth(),
    first = new Date(y, m, 1).getDay(),
    days = new Date(y, m + 1, 0).getDate(),
    cells = Array.from({
      length: Math.ceil((first + days) / 7) * 7
    }, (_, i) => i - first + 1),
    occupied = new Set((datos.proyectos || []).flatMap(p => (p.bloques || []).map(b => b.fecha)));
  return <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap'
  }}>{cells.map((n, i) => {
      const valid = n > 0 && n <= days,
        d = valid ? new Date(y, m, n) : null,
        key = d && fechaKey(d),
        selected = key === fechaKey(selectedDate);
      return <Pressable key={i} onPress={() => valid && onSelect(d)} style={{
        width: '14.285%',
        height: 44,
        alignItems: 'center',
        justifyContent: 'center'
      }}>{valid && <View style={{
          width: 32,
          height: 32,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? T.accent : 'transparent'
        }}><Text style={{
            color: selected ? 'white' : T.text,
            fontSize: 12,
            fontWeight: selected ? '800' : '500'
          }}>{n}</Text>{occupied.has(key) && !selected && <View style={{
            position: 'absolute',
            bottom: 1,
            width: 4,
            height: 4,
            borderRadius: 4,
            backgroundColor: T.accent
          }} />}</View>}</Pressable>;
    })}</View>;
}
