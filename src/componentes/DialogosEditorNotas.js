import { tr } from '../i18n';
import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { normalizarDimensionesTabla } from '../datos/tablasNotas';
import { BotonDialogo, Dialogo, estiloCampo, estiloEtiqueta, PieDialogo } from './Dialogo';

export function DialogoTabla({ visible, T, filas, alCambiarFilas, columnas, alCambiarColumnas, alInsertar, alCerrar }) {
  if (!visible) return null;
  const medidas = normalizarDimensionesTabla(filas, columnas);
  const campo = (titulo, etiqueta, valor, alCambiar, autoFocus) => <View style={{ flex: 1, gap: 5 }}>
    <Text style={estiloEtiqueta(T)}>{titulo}</Text>
    <TextInput value={valor} onChangeText={alCambiar} keyboardType="number-pad" selectTextOnFocus autoFocus={autoFocus} blurOnSubmit={false} onSubmitEditing={alInsertar} accessibilityLabel={etiqueta} style={estiloCampo(T)} />
  </View>;
  return <Dialogo T={T} titulo={tr('Insertar tabla')} ancho={370} onCerrar={alCerrar}>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {campo(tr('Filas'), tr('Cantidad de filas'), filas, alCambiarFilas, true)}
      {campo(tr('Columnas'), tr('Cantidad de columnas'), columnas, alCambiarColumnas)}
    </View>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('{0} filas × {1} columnas ({2} celdas; máximo 120)', medidas.filas, medidas.columnas, medidas.celdas)}</Text>
    <PieDialogo><BotonDialogo T={T} texto={tr('Cancelar')} onPress={alCerrar} /><BotonDialogo T={T} principal texto={tr('Insertar tabla')} onPress={alInsertar} /></PieDialogo>
  </Dialogo>;
}

export function DialogoEnlace({ visible, T, url, alCambiarUrl, texto, alCambiarTexto, editando, error, alQuitar, alInsertar, alCerrar }) {
  if (!visible) return null;
  return <Dialogo T={T} titulo={editando ? tr('Editar enlace') : tr('Insertar enlace')} ancho={400} onCerrar={alCerrar}>
    <Text style={estiloEtiqueta(T)}>{tr('Dirección del enlace')}</Text>
    <TextInput value={url} onChangeText={alCambiarUrl} blurOnSubmit={false} onSubmitEditing={alInsertar} accessibilityLabel={tr('Dirección del enlace')} placeholder="https://ejemplo.com" placeholderTextColor={T.muted} autoFocus style={estiloCampo(T)} />
    <Text style={estiloEtiqueta(T)}>{tr('Texto del enlace (opcional)')}</Text>
    <TextInput value={texto} onChangeText={alCambiarTexto} blurOnSubmit={false} onSubmitEditing={alInsertar} accessibilityLabel={tr('Texto del enlace (opcional)')} style={estiloCampo(T)} />
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    <PieDialogo>
      {editando ? <BotonDialogo T={T} peligro texto={tr('Quitar enlace')} onPress={alQuitar} style={{ marginRight: 'auto' }} /> : null}
      <BotonDialogo T={T} texto={tr('Cancelar')} onPress={alCerrar} /><BotonDialogo T={T} principal texto={editando ? tr('Guardar cambios') : tr('Insertar')} onPress={alInsertar} />
    </PieDialogo>
  </Dialogo>;
}
