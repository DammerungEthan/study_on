import React from 'react';
import { Text, View } from 'react-native';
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
  return <View style={[C.panel, {
    flex: 1,
    minWidth: compacto ? 132 : 170,
    padding: 10,
    borderRadius: 14,
    backgroundColor: T.panel,
    borderColor: T.line,
    borderWidth: 1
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
        fontSize: 9,
        fontWeight: '700'
      }}>
          {titulo}
        </Text>
      </View>
      <Text numberOfLines={1} style={{
      color: T.text,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 6
    }}>
        {valor}
      </Text>
      <Text numberOfLines={1} style={{
      color: T.muted,
      fontSize: 9,
      marginTop: 2
    }}>
        {detalle}
      </Text>
    </View>;
}
export function PanelResumenEstudio({
  elementos,
  T,
  C,
  compacto
}) {
  return <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  }}>
      {elementos.map(elemento => <TarjetaResumen key={elemento.titulo} {...elemento} T={T} C={C} compacto={compacto} />)}
    </View>;
}
