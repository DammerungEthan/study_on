import { tr } from '../i18n';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Dialogo } from './Dialogo';
import { estiloPestana } from './ElementosBase';
import { coloresTexto } from '../datos/coloresNota';
import { curva } from '../datos/curva';
import { CATEGORIAS_FORMA, svgDeForma } from '../datos/formas';
import { esPlantillaEditable, nuevaFigura } from '../datos/figura';
import { DialogoFigura } from './DialogoFigura';

// `tinta` y `fondo` son los de donde va a quedar la forma, para verla igual.
export function DialogoFormas({ T, tinta, fondo, oscura, alElegir, alCerrar }) {
  const [categoria, setCategoria] = useState(CATEGORIAS_FORMA[0].id);
  const [color, setColor] = useState(tinta);
  const [relleno, setRelleno] = useState(false);
  const [anotar, setAnotar] = useState(false);
  const [dibujando, setDibujando] = useState(null);
  const colores = [{ nombre: tr('Tinta'), valor: tinta }, ...coloresTexto(oscura)];
  const formas = CATEGORIAS_FORMA.find(item => item.id === categoria).formas;
  const interruptor = (texto, activo, alternar) => <Pressable accessibilityRole="switch" aria-checked={activo} dataSet={{ studyPlainButton: true, studyChoice: true }} onPress={() => alternar(actual => !actual)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: curva(999), borderWidth: 1, borderColor: activo ? T.accent : T.line, backgroundColor: activo ? T.accent + '25' : 'transparent' }}><Text style={{ color: activo ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>;
  // Los planos y las gráficas vacíos no sirven de mucho: se abren para dibujar encima.
  const elegir = forma => {
    const figura = nuevaFigura(forma.id, { color, relleno });
    if (anotar || esPlantillaEditable(forma.id)) setDibujando({ figura, nombre: forma.nombre });
    else alElegir(figura, forma.nombre);
  };
  if (dibujando) return <DialogoFigura T={T} figura={dibujando.figura} fondo={fondo} oscura={oscura} alCerrar={() => setDibujando(null)} alGuardar={figura => alElegir(figura, dibujando.nombre)} />;
  return <Dialogo T={T} titulo={tr('Formas y gráficas')} ancho={680} onCerrar={alCerrar}>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Los planos se abren para graficar y dibujar encima. Cualquier figura insertada se puede editar con doble clic.')}</Text>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, borderBottomWidth: 1, borderColor: T.line }}>
      {CATEGORIAS_FORMA.map(item => <Pressable key={item.id} accessibilityRole="tab" aria-selected={item.id === categoria} dataSet={{ studyPlainButton: true }} onPress={() => setCategoria(item.id)} style={estiloPestana(T, item.id === categoria)}><Text style={{ color: item.id === categoria ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{item.nombre}</Text></Pressable>)}
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Color')}</Text>
      {colores.map(item => <button key={item.nombre} type="button" data-study-plain-button="true" className="editor-muestra" role="radio" aria-checked={color === item.valor} aria-label={item.nombre} title={item.nombre} onClick={() => setColor(item.valor)} style={{ background: item.valor }} />)}
      <View style={{ flex: 1 }} />
      {interruptor(tr('Con relleno'), relleno, setRelleno)}
      {interruptor(tr('Dibujar antes de insertar'), anotar, setAnotar)}
    </View>
    <div className="editor-rejilla formas" role="group" aria-label={tr('Formas')}>
      {formas.map(forma => <button key={forma.id} type="button" data-study-plain-button="true" className="editor-ficha" aria-label={forma.nombre} title={forma.nombre} onClick={() => elegir(forma)}>
        <span className="editor-ficha-dibujo" style={{ background: fondo }} dangerouslySetInnerHTML={{ __html: svgDeForma(forma, { color, relleno }) }} />
        <span className="editor-ficha-nombre">{forma.nombre}</span>
      </button>)}
    </div>
  </Dialogo>;
}
