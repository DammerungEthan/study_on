import React from 'react';
import { Pressable, Text, View } from 'react-native';

export class ErrorGlobal extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) { return { error }; }

  componentDidCatch(error, info) {
    // Mantener el mensaje amable en pantalla, pero conservar el detalle técnico
    // en la consola de Electron para poder localizar errores de render reales.
    console.error('Error fatal de render en Study On.', error?.name || 'Error', error?.message || '');
    if (error?.stack) console.error(error.stack);
    if (info?.componentStack) console.error(info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return <View style={{ flex: 1, backgroundColor: '#10121B', padding: 28, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: '#F4F5FA', fontSize: 20, fontWeight: '800', marginBottom: 10 }}>No se pudo mostrar Study On</Text>
      <Text style={{ color: '#A9B0C0', fontSize: 13, textAlign: 'center', maxWidth: 720 }}>Ocurrió un error al abrir esta pantalla. Vuelve a intentarlo. Los datos ya guardados no se han eliminado.</Text>
      <Pressable onPress={() => window.location.reload()} accessibilityRole="button" style={{ marginTop: 18, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#765CC0', borderRadius: 9 }}><Text style={{ color: 'white', fontWeight: '700' }}>Reintentar</Text></Pressable>
    </View>;
  }
}
