import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BotonDialogo, Dialogo, estiloCampo, PieDialogo } from './Dialogo';
import { estiloPestana } from './ElementosBase';
import { errorLatex, quitarDelimitadores, renderizarLatex } from '../datos/latexNotas';
import { CATEGORIAS_FORMULA } from '../datos/catalogoFormulas';
import { plegar } from '../datos/busquedaNotas';
import { curva } from '../datos/curva';

// `alCambiarModo` permite elegir entre fórmula centrada y en línea.
export function DialogoFormula({ visible, formula, onChange, editando, alCerrar, alInsertar, T, temaHoja, bloque = true, alCambiarModo }) {
  const entrada = useRef(null);
  const cursor = useRef(null);
  const [categoria, setCategoria] = useState(CATEGORIAS_FORMULA[0].id);
  const [busqueda, setBusqueda] = useState('');
  const error = useMemo(() => visible && formula.trim() ? errorLatex(formula, bloque) : '', [visible, formula, bloque]);
  const consulta = plegar(busqueda.trim());
  const actual = CATEGORIAS_FORMULA.find(item => item.id === categoria);
  // Al buscar se miran todas las categorías, por nombre o por el propio LaTeX.
  const muestras = useMemo(() => !visible ? [] : (consulta ? CATEGORIAS_FORMULA.flatMap(item => item.plantillas).filter(item => plegar(`${item.nombre || ''} ${item.latex}`).includes(consulta)) : actual.plantillas)
    .map(item => ({ ...item, html: renderizarLatex(`\\displaystyle ${item.latex}`, false) })), [visible, consulta, actual]);
  useEffect(() => {
    if (!visible) return;
    setBusqueda('');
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
  const conNombre = consulta ? true : !actual.simbolos;
  return <Dialogo T={T} titulo={editando ? tr('Editar fórmula matemática') : tr('Fórmula matemática')} ancho={760} conservar cabecera={modo} onCerrar={alCerrar}>
    <textarea ref={entrada} value={formula} rows={2} spellCheck={false} aria-label={tr('Fórmula en LaTeX')} aria-invalid={Boolean(error)} aria-describedby="formula-estado" placeholder={'\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}'}
      onChange={evento => escribir(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) { evento.preventDefault(); insertar(); } }}
      style={{ resize: 'vertical', minHeight: 52, padding: 10, color: T.text, background: T.input, border: `1px solid ${T.lineField}`, borderRadius: curva(8), font: '14px ui-monospace, monospace' }} />
    <div className="editor-formula-previa" aria-label={tr('Vista previa')} style={{ color: temaHoja.tinta, background: temaHoja.fondo, border: `1px solid ${temaHoja.borde}`, textAlign: bloque ? 'center' : 'left' }}
      dangerouslySetInnerHTML={{ __html: formula.trim() && !error ? renderizarLatex(formula, bloque) : '' }} />
    <Text nativeID="formula-estado" accessibilityLiveRegion="polite" numberOfLines={2} style={{ minHeight: 16, color: error ? T.dangerText : T.muted, fontSize: 12 }}>{error ? tr('Revisa la fórmula: {0}', error) : tr('Escribe o pega LaTeX. Ctrl+Enter para insertar.')}</Text>
    <TextInput value={busqueda} onChangeText={setBusqueda} accessibilityLabel={tr('Buscar fórmula o símbolo')} placeholder={tr('Buscar fórmula o símbolo')} placeholderTextColor={T.muted} style={[estiloCampo(T), { paddingVertical: 6, fontSize: 12 }]} />
    <View style={{ flexDirection: 'row', gap: 10, height: 236 }}>
      <View accessibilityRole="tablist" accessibilityLabel={tr('Categorías')} style={{ width: 168, gap: 2 }}>
        {CATEGORIAS_FORMULA.map(item => { const elegida = !consulta && item.id === categoria; return <Pressable key={item.id} accessibilityRole="tab" aria-selected={elegida} dataSet={{ studyListRow: true, studySelected: elegida ? 'true' : 'false' }} onPress={() => { setCategoria(item.id); setBusqueda(''); }} style={{ minHeight: 27, justifyContent: 'center', paddingHorizontal: 9, borderRadius: curva(7) }}>
          <Text numberOfLines={1} style={{ color: elegida ? T.text : T.muted, fontSize: 12, fontWeight: elegida ? '800' : '600' }}>{item.nombre}</Text>
        </Pressable>; })}
      </View>
      <div className={`editor-rejilla${conNombre ? '' : ' simbolos'}`} role="group" aria-label={consulta ? tr('Buscar fórmula o símbolo') : actual.nombre}>
        {muestras.map(({ latex, nombre, html }) => <button key={latex} type="button" data-study-plain-button="true" className="editor-ficha" aria-label={nombre || latex} title={nombre ? `${nombre} · ${latex}` : latex} onMouseDown={evento => evento.preventDefault()} onClick={() => agregar(latex)}>
          <span className="editor-ficha-dibujo" dangerouslySetInnerHTML={{ __html: html }} />
          {conNombre && nombre ? <span className="editor-ficha-nombre">{nombre}</span> : null}
        </button>)}
        {!muestras.length && <span className="editor-ficha-nombre">{tr('Sin coincidencias.')}</span>}
      </div>
    </View>
    <PieDialogo><BotonDialogo T={T} texto={tr('Cancelar')} onPress={alCerrar} /><BotonDialogo T={T} principal texto={editando ? tr('Guardar cambios') : tr('Insertar fórmula')} onPress={insertar} desactivado={!formula.trim() || Boolean(error)} /></PieDialogo>
  </Dialogo>;
}
