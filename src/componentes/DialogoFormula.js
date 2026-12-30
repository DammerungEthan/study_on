import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BotonDialogo, Dialogo, PieDialogo } from './Dialogo';
import { estiloPestana } from './ElementosBase';
import { errorLatex, quitarDelimitadores, renderizarLatex } from '../datos/latexNotas';

const PLANTILLAS = [
  '\\frac{a}{b}', '\\sqrt{x}', '\\sqrt[n]{x}', 'x^{n}', 'x_{i}', '\\sum_{i=1}^{n}', '\\int_{a}^{b}', '\\lim_{x\\to 0}', '\\frac{d}{dx}', '\\partial', '\\nabla', '\\vec{v}',
  '\\begin{bmatrix}a & b\\\\ c & d\\end{bmatrix}', '\\begin{cases}a & x>0\\\\ b & x\\le 0\\end{cases}', '\\alpha', '\\beta', '\\gamma', '\\Delta', '\\theta', '\\lambda', '\\mu', '\\pi', '\\sigma', '\\omega',
  '\\infty', '\\pm', '\\times', '\\cdot', '\\div', '\\le', '\\ge', '\\ne', '\\approx', '\\Rightarrow', '\\to', '\\in', '\\subset', '\\cup', '\\cap', '\\forall', '\\exists', '\\log', '\\sin', '\\cos'
];

// `alCambiarModo` solo existe en los apuntes: las tarjetas usan siempre fórmulas centradas.
export function DialogoFormula({ visible, formula, onChange, editando, alCerrar, alInsertar, T, temaHoja, bloque = true, alCambiarModo }) {
  const entrada = useRef(null);
  const cursor = useRef(null);
  const error = useMemo(() => visible && formula.trim() ? errorLatex(formula, bloque) : '', [visible, formula, bloque]);
  const muestras = useMemo(() => visible ? PLANTILLAS.map(plantilla => [plantilla, renderizarLatex(plantilla, false)]) : [], [visible]);
  useEffect(() => {
    if (!visible) return;
    const campo = entrada.current;
    campo?.focus();
    campo?.setSelectionRange(campo.value.length, campo.value.length);
  }, [visible]);
  useEffect(() => {
    if (cursor.current === null) return;
    entrada.current?.focus();
    entrada.current?.setSelectionRange(...cursor.current);
    cursor.current = null;
  }, [formula]);
  if (!visible) return null;
  const escribir = texto => {
    // Quien pega «$$…$$» no tiene que borrar los signos.
    const { latex, bloque: centrada } = quitarDelimitadores(texto);
    if (centrada === null) { onChange(texto); return; }
    onChange(latex);
    alCambiarModo?.(centrada);
  };
  const agregar = plantilla => {
    const campo = entrada.current;
    const [desde, hasta] = [campo.selectionStart, campo.selectionEnd];
    const elegido = formula.slice(desde, hasta);
    // Lo seleccionado ocupa el primer hueco: x → \frac{x}{b}.
    const texto = elegido ? plantilla.replace(/\{[a-z]\}/, () => `{${elegido}}`) : plantilla;
    const separa = desde && !/[\s{(]$/.test(formula.slice(0, desde)) ? ' ' : '';
    const hueco = elegido ? -1 : texto.search(/\{[a-z]\}/);
    const inicio = desde + separa.length;
    cursor.current = hueco >= 0 ? [inicio + hueco + 1, inicio + hueco + 2] : [inicio + texto.length, inicio + texto.length];
    onChange(formula.slice(0, desde) + separa + texto + formula.slice(hasta));
  };
  const insertar = () => { if (formula.trim() && !error) alInsertar(); };
  const modo = alCambiarModo && <View accessibilityRole="radiogroup" accessibilityLabel={tr('Posición de la fórmula')} style={{ flexDirection: 'row', gap: 10 }}>
    {[[true, tr('Centrada')], [false, tr('En línea')]].map(([valor, texto]) => <Pressable key={texto} accessibilityRole="radio" aria-checked={bloque === valor} dataSet={{ studyPlainButton: true }} onPress={() => alCambiarModo(valor)} style={estiloPestana(T, bloque === valor)}><Text style={{ color: bloque === valor ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>)}
  </View>;
  return <Dialogo T={T} titulo={editando ? tr('Editar fórmula matemática') : tr('Fórmula matemática')} ancho={560} conservar cabecera={modo} onCerrar={alCerrar}>
    <textarea ref={entrada} value={formula} rows={3} spellCheck={false} aria-label={tr('Fórmula en LaTeX')} aria-invalid={Boolean(error)} aria-describedby="formula-estado" placeholder={'\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'}
          onChange={evento => escribir(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) { evento.preventDefault(); insertar(); } }}
          style={{ resize: 'vertical', minHeight: 68, padding: 10, color: T.text, background: T.input, border: `1px solid ${T.lineField}`, borderRadius: 8, font: '14px ui-monospace, monospace' }} />
    <div className="editor-formula-previa" aria-label={tr('Vista previa')} style={{ color: temaHoja.tinta, background: temaHoja.fondo, border: `1px solid ${temaHoja.borde}`, textAlign: bloque ? 'center' : 'left' }}
          dangerouslySetInnerHTML={{ __html: formula.trim() && !error ? renderizarLatex(formula, bloque) : '' }} />
    <Text nativeID="formula-estado" accessibilityLiveRegion="polite" numberOfLines={2} style={{ minHeight: 16, color: error ? T.dangerText : T.muted, fontSize: 12 }}>{error ? tr('Revisa la fórmula: {0}', error) : tr('Escribe o pega LaTeX. Ctrl+Enter para insertar.')}</Text>
    <ScrollView style={{ maxHeight: 150 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{muestras.map(([plantilla, html]) => <button key={plantilla} type="button" data-study-plain-button="true" className="editor-simbolo" aria-label={plantilla} title={plantilla} onMouseDown={evento => evento.preventDefault()} onClick={() => agregar(plantilla)} dangerouslySetInnerHTML={{ __html: html }} />)}</ScrollView>
    <PieDialogo><BotonDialogo T={T} texto={tr('Cancelar')} onPress={alCerrar} /><BotonDialogo T={T} principal texto={editando ? tr('Guardar cambios') : tr('Insertar fórmula')} onPress={insertar} desactivado={!formula.trim() || Boolean(error)} /></PieDialogo>
  </Dialogo>;
}
