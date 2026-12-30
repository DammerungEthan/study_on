import { StyleSheet } from 'react-native';
import { curva } from './curva';

export const ESTILOS_BASE = StyleSheet.create({
  raiz: { flex: 1 },
  panel: {
    borderWidth: 0,
    borderRadius: curva(12),
    shadowOpacity: 0,
    elevation: 0
  },
  sutil: { borderRadius: curva(11) },
  boton: {
    borderRadius: curva(10),
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },
  entrada: { borderWidth: 1, borderRadius: curva(10), padding: 11, minHeight: 38, fontSize: 13 }
});
