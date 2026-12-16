import { StyleSheet } from 'react-native';

export const ESTILOS_BASE = StyleSheet.create({
  raiz: { flex: 1 },
  panel: {
    borderWidth: 0,
    borderRadius: 12,
    shadowOpacity: 0,
    elevation: 0
  },
  sutil: { borderRadius: 11 },
  boton: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7
  },
  entrada: { borderWidth: 1, borderRadius: 10, padding: 11, minHeight: 38, fontSize: 13 }
});
