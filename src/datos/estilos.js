import { StyleSheet } from 'react-native';

export const ESTILOS_BASE = StyleSheet.create({
  raiz: { flex: 1 },
  panel: {
    borderWidth: 1,
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2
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
