import { tr } from '../i18n';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Dialogo } from './Dialogo';
import { estiloPestana } from './ElementosBase';
import { coloresTexto } from '../datos/coloresNota';
import { CATEGORIAS_FORMA, svgDeForma } from '../datos/formas';

// `tinta` y `fondo` son los de donde va a quedar la forma, para verla igual.
export function DialogoFormas({ T, tinta, fondo, oscura, alElegir, alCerrar }) {
  const [categoria, setCategoria] = useState(CATEGORIAS_FORMA[0].id);
  const [color, setColor] = useState(tinta);
  const [relleno, setRelleno] = useState(false);
  const colores = [{ nombre: tr('Tinta'), valor: tinta }, ...coloresTexto(oscura)];
  const formas = CATEGORIAS_FORMA.find(item => item.id === categoria).formas;
  return <Dialogo T={T} titulo={tr('Insertar forma')} ancho={680} onCerrar={alCerrar}>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, borderBottomWidth: 1, borderColor: T.line }}>
      {CATEGORIAS_FORMA.map(item => <Pressable key={item.id} accessibilityRole="tab" aria-selected={item.id === categoria} dataSet={{ studyPlainButton: true }} onPress={() => setCategoria(item.id)} style={estiloPestana(T, item.id === categoria)}><Text style={{ color: item.id === categoria ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{item.nombre}</Text></Pressable>)}
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Color')}</Text>
      {colores.map(item => <button key={item.nombre} type="button" data-study-plain-button="true" className="editor-muestra" role="radio" aria-checked={color === item.valor} aria-label={item.nombre} title={item.nombre} onClick={() => setColor(item.valor)} style={{ background: item.valor }} />)}
      <View style={{ flex: 1 }} />
      <Pressable accessibilityRole="switch" aria-checked={relleno} dataSet={{ studyPlainButton: true, studyChoice: true }} onPress={() => setRelleno(actual => !actual)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: relleno ? T.accent : T.line, backgroundColor: relleno ? T.accent + '25' : 'transparent' }}><Text style={{ color: relleno ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{tr('Con relleno')}</Text></Pressable>
    </View>
    <div className="editor-rejilla formas" role="group" aria-label={tr('Formas')}>
      {formas.map(forma => <button key={forma.id} type="button" data-study-plain-button="true" className="editor-ficha" aria-label={forma.nombre} title={forma.nombre} onClick={() => alElegir(forma, { color, relleno })}>
        <span className="editor-ficha-dibujo" style={{ background: fondo }} dangerouslySetInnerHTML={{ __html: svgDeForma(forma, { color, relleno }) }} />
        <span className="editor-ficha-nombre">{forma.nombre}</span>
      </button>)}
    </div>
  </Dialogo>;
}
