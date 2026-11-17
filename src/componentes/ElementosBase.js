// Piezas visuales pequeñas y reutilizables.
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

export function BotonIcono({
  children,
  onPress,
  style
}) {
  return <Pressable onPress={onPress} style={[{
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center'
  }, style]}>{children}</Pressable>;
}

export function Etiqueta({
  children,
  c
}) {
  return <View style={{
    alignSelf: 'flex-start',
    borderRadius: 20,
    backgroundColor: c + '22',
    paddingHorizontal: 10,
    paddingVertical: 5
  }}><Text style={{
      fontSize: 11,
      color: c,
      fontWeight: '700'
    }}>{children}</Text></View>;
}

export function estiloEtiqueta(T) {
  return {
    fontSize: 12,
    fontWeight: '700',
    color: T.text,
    marginBottom: 8
  };
}

export function CasillaVerificacion({
  checked,
  T
}) {
  return <View style={{
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: checked ? T.accent : T.line,
    backgroundColor: checked ? T.accent : 'transparent',
    alignItems: 'center',
    justifyContent: 'center'
  }}>{checked && <Check size={13} color="white" />}</View>;
}
