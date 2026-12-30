import React from 'react';
import { Text } from 'react-native';
import { AYUDA_EDITOR } from '../datos/ayudaEditor';
import { curva } from '../datos/curva';
import { Fila, Seccion } from './ControlesAjustes';

export function AyudaEditor({ T }) {
  return AYUDA_EDITOR.map(grupo => <Seccion key={grupo.titulo} T={T} titulo={grupo.titulo} detalle={grupo.detalle}>
    {grupo.filas.map(([teclas, texto]) => <Fila key={teclas} T={T} titulo={texto}>
      <Text selectable style={{ color: T.text, fontFamily: 'ui-monospace, monospace', fontSize: 12, paddingHorizontal: 8, paddingVertical: 4, borderRadius: curva(6), backgroundColor: T.panel2 }}>{teclas}</Text>
    </Fila>)}
  </Seccion>);
}
