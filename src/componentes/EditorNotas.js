import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { BotonDialogo, Dialogo, PieDialogo } from './Dialogo';
import { DialogoFormula } from './DialogoFormula';
import { DialogoFormas } from './DialogoFormas';
import { archivoDeForma } from '../datos/formas';
import { DialogoTabla, DialogoEnlace } from './DialogosEditorNotas';
import { BarraEditor, BarraImagen, BarraTabla, BuscadorNota } from './BarraEditor';
import { escaparHtml, htmlFormula, obtenerCssKatex, pintarFormulas } from '../datos/formulas';
import { htmlDesdeTexto } from '../datos/latexNotas';
import { alternarLista, aplicarEstiloParrafo, bloqueDe, bloquesSeleccionados, borrarSeleccion, buscarEnNota, celdaVecina, cercano, conservandoSeleccion, contarPalabras, convertirLatex, elementoDe, envolverTextoSuelto, estaVacio, guardarCursor, insertarFragmento, limpiarPegado, montarNota, operarTabla, recuperarCursor, sacarBloquesDeParrafos, sangrarElemento, serializarNota, textoConFormulas } from '../datos/documentoNota';
import { HOJA, hojaDe, paginar, posicionEnHojas } from '../datos/paginasNota';
import { COLORES_HOJA, coloresResaltado } from '../datos/coloresNota';
import { estilosDocumentoNota } from '../datos/estilosWeb';
import { nombreArchivoNota, descargarArchivo, htmlANotaMarkdown } from '../datos/exportacionNotas';
import { CLAVE_ALMACENAMIENTO, id } from '../datos/constantes';
import { guardarImagenNota, leerImagenNota, incluirImagenesEnHtml, migrarNodosImagenBase64, retenerImagen } from '../datos/almacenamiento';
import { Bold, ClipboardPaste, ClipboardType, Copy, Highlighter, ImagePlus, Italic, Layers3, Link2, Plus, RemoveFormatting, Scissors, Shapes, Sigma, Strikethrough, Table2, TextSelect, Underline } from 'lucide-react-native';
import { MenuContextual } from './MenuContextual';
import { MAX_IMAGENES_POR_LADO_TARJETA, validarImagenesTarjeta } from '../datos/mediosTarjetas';
import { sanitizarHtmlNotas } from '../datos/seguridad';
import { normalizarDimensionesTabla } from '../datos/tablasNotas';
import { curva } from '../datos/curva';

class LimiteErroresEditor extends React.Component {
  state = {
    error: null
  };
  static getDerivedStateFromError(error) {
    return {
      error
    };
  }
  componentDidCatch(error) {
    console.error('Error fatal al mostrar una nota.', error?.name || 'Error');
  }
  render() {
    if (!this.state.error) return this.props.children;
    return <View style={{
      flex: 1,
      minHeight: 220,
      justifyContent: 'center',
      padding: 20,
      gap: 10,
      backgroundColor: this.props.T.panel2,
      borderWidth: 1,
      borderColor: this.props.T.danger,
      borderRadius: curva(10)
      }}><Text style={{
        color: this.props.T.text,
        fontSize: 14,
        fontWeight: '800'
      }}>{tr('No se pudo abrir esta nota')}</Text><Text style={{
        color: this.props.T.muted,
        fontSize: 12
      }}>{tr('Ocurrió un error al mostrar el editor. Reintenta; el contenido guardado no se elimina.')}</Text><Pressable accessibilityRole="button" onPress={() => this.setState({
        error: null
      })} style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: curva(8),
        backgroundColor: this.props.T.accent
      }}><Text style={{
          color: this.props.T.onAccent,
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Reintentar')}</Text></Pressable></View>;
  }
}

// 12 pt, igual que el PDF.
const TAMANO_BASE = 16;
const ESTADO_INICIAL = { bold: false, italic: false, underline: false, strikeThrough: false, insertUnorderedList: false, insertOrderedList: false, estilo: 'p', alineacion: 'left', interlineado: '', tamano: TAMANO_BASE, tabla: false, enlace: false };
const ATAJOS = { b: 'bold', i: 'italic', u: 'underline' };
const FORMULA = '.formula-matematica[data-latex]';
const SELECTOR_IMAGEN = 'img';
// La hoja se encoge para caber, pero sin bajar el texto de 12 px: por debajo se
// estrecha la hoja y los cortes ya no coinciden con los del PDF.
const ESCALA_MINIMA = 0.75;
const MAX_PASOS = 200;
const MAX_CARACTERES_HISTORIAL = 30_000_000;

function ContenidoEditorNotas({
  notaId, titulo = tr('Apuntes'), valor, esHtml, colorHoja = 'blanco', colorTexto = '#202838',
  onChange, onColorHojaChange, onColorTextoChange, onCrearTarjeta, T, ancho = 1000, compacto = false
}) {
  const contenedorRef = useRef(null);
  const editorRef = useRef(null);
  const hojaScrollRef = useRef(null);
  const marcoRef = useRef(null);
  const cortesRef = useRef(null);
  const entradaImagenRef = useRef(null);
  const entradaColorRef = useRef(null);
  const temporizadorRef = useRef(null);
  const sinEntregarDesdeRef = useRef(0);
  const temporizadorAvisoRef = useRef(null);
  const urlsImagenRef = useRef(new Map());
  const cerradoRef = useRef(false);
  const rangoRef = useRef(null);
  // Menú de clic derecho: posición, selección y lo que se llevaría a una tarjeta.
  const [menuContextual, setMenuContextual] = useState(null);
  const historialRef = useRef({ pasos: [], indice: -1 });
  const activoRef = useRef(null);
  const formulaEditadaRef = useRef(null);
  const formulaArrastradaRef = useRef(null);
  const tamanoPendienteRef = useRef(null);
  const salirConTabRef = useRef(false);
  const [medida, setMedida] = useState(ancho);
  const [hojas, setHojas] = useState({ actual: 1, total: 1 });
  const [estado, setEstado] = useState(ESTADO_INICIAL);
  const [resumen, setResumen] = useState({ vacio: !valor, palabras: 0, deshacer: false, rehacer: false, version: 0 });
  const [imagen, setImagen] = useState(null);
  const [tabla, setTabla] = useState(null);
  const [enlace, setEnlace] = useState(null);
  const [formula, setFormula] = useState(null);
  const [formas, setFormas] = useState(false);
  const pegarPlanoRef = useRef(false);
  const [busqueda, setBusqueda] = useState(null);
  const [enlacePendiente, setEnlacePendiente] = useState('');
  const [aviso, setAviso] = useState('');
  const paginaAncho = Math.max(300, Math.min(HOJA.ancho, medida - 30));
  const escala = Math.max(ESCALA_MINIMA, paginaAncho / HOJA.ancho);
  const htmlSeguro = useMemo(() => sanitizarHtmlNotas(esHtml ? valor || '' : escaparHtml(valor || '')), [notaId]);
  const temaHoja = COLORES_HOJA.find(color => color.id === colorHoja) || COLORES_HOJA[0];

  const avisar = (texto, duracion = 7000) => {
    clearTimeout(temporizadorAvisoRef.current);
    setAviso(texto);
    temporizadorAvisoRef.current = setTimeout(() => setAviso(''), duracion);
  };

  // --- Guardado e historial ---
  // El historial es propio: el del navegador no conoce los cambios hechos fuera
  // de execCommand (fórmulas, imágenes, tablas, interlineado) y se rompe con ellos.
  const confirmar = (editor = editorRef.current) => {
    clearTimeout(temporizadorRef.current);
    temporizadorRef.current = null;
    sinEntregarDesdeRef.current = 0;
    if (!editor) return;
    recordarRango();
    const html = serializarNota(editor);
    const historial = historialRef.current;
    const cursor = guardarCursor(rangoRef.current, editor);
    const actual = historial.pasos[historial.indice];
    if (actual?.html === html) { if (cursor) actual.cursor = cursor; return; }
    historial.pasos.splice(historial.indice + 1);
    historial.pasos.push({ html, cursor });
    let total = historial.pasos.reduce((suma, paso) => suma + paso.html.length, 0);
    while (historial.pasos.length > 2 && (historial.pasos.length > MAX_PASOS || total > MAX_CARACTERES_HISTORIAL)) total -= historial.pasos.shift().html.length;
    historial.indice = historial.pasos.length - 1;
    onChange(html);
    actualizarResumen(editor);
    if (editor.isConnected) repartir();
  };
  const actualizarResumen = (editor = editorRef.current) => {
    const { pasos, indice } = historialRef.current;
    setResumen(previo => ({ vacio: estaVacio(editor), palabras: contarPalabras(editor), deshacer: indice > 0, rehacer: indice < pasos.length - 1, version: previo.version + 1 }));
  };
  const programar = () => {
    clearTimeout(temporizadorRef.current);
    // Sin pausas al escribir no puede pasar más de un segundo sin guardar.
    sinEntregarDesdeRef.current ||= Date.now();
    temporizadorRef.current = setTimeout(() => confirmar(), Math.max(0, Math.min(450, sinEntregarDesdeRef.current + 1000 - Date.now())));
    const vacio = estaVacio(editorRef.current);
    setResumen(previo => previo.vacio === vacio && previo.deshacer ? previo : { ...previo, vacio, deshacer: true, rehacer: false });
  };
  const viajar = paso => {
    const editor = editorRef.current;
    confirmar();
    const historial = historialRef.current;
    const destino = historial.pasos[historial.indice + paso];
    if (!destino) return;
    historial.indice += paso;
    desactivar();
    montarNota(editor, destino.html);
    preparar(editor);
    void cargarImagenes(editor);
    editor.focus({ preventScroll: true });
    const rango = recuperarCursor(destino.cursor, editor);
    ponerCursor(rango);
    repartir();
    elementoDe(rango.startContainer)?.scrollIntoView({ block: 'nearest' });
    // Al montarlo, el navegador puede normalizarlo: sin esto se tomaría por un
    // cambio nuevo y se perdería lo que queda por rehacer.
    destino.html = serializarNota(editor);
    onChange(destino.html);
    actualizarResumen();
    leerEstado();
  };

  const preparar = editor => {
    envolverTextoSuelto(editor);
    pintarFormulas(editor, tr('Doble clic para editar la fórmula'));
    editor.querySelectorAll('.study-mindmap').forEach(mapa => mapa.setAttribute('contenteditable', 'false'));
  };
  // Pone la imagen real a cada referencia: al abrir, al pegar y al deshacer.
  const cargarImagenes = async editor => {
    let faltan = 0;
    for (const nodo of [...editor.querySelectorAll('img[src^="study-on-media:"]')]) {
      const imagenId = nodo.getAttribute('data-study-media') || nodo.getAttribute('src').slice('study-on-media:'.length);
      nodo.setAttribute('data-study-media', imagenId);
      retenerImagen(imagenId);
      let url = urlsImagenRef.current.get(imagenId);
      if (!url) {
        let blob = null;
        try { blob = await leerImagenNota(CLAVE_ALMACENAMIENTO, imagenId); } catch { /* Se cuenta como no disponible. */ }
        if (cerradoRef.current) return faltan;
        if (!(blob instanceof Blob)) { faltan += 1; continue; }
        url = urlsImagenRef.current.get(imagenId) || URL.createObjectURL(blob);
        urlsImagenRef.current.set(imagenId, url);
      }
      nodo.src = url;
    }
    return faltan;
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !editorRef.current) return undefined;
    const editor = editorRef.current;
    document.execCommand('defaultParagraphSeparator', false, 'p');
    document.execCommand('styleWithCSS', false, true);
    editor.innerHTML = htmlSeguro;
    preparar(editor);
    // Abrir una nota no la modifica: solo se anota el punto de partida.
    historialRef.current = { pasos: [{ html: serializarNota(editor), cursor: null }], indice: 0 };
    actualizarResumen(editor);
    cerradoRef.current = false;
    const abrirImagenes = async () => {
      // Las de un respaldo importado vienen incrustadas: se apartan para no reescribirlas en cada guardado.
      const incrustadas = [...editor.querySelectorAll('img[src^="data:image/"]')];
      if (incrustadas.length) {
        await migrarNodosImagenBase64(incrustadas, CLAVE_ALMACENAMIENTO, notaId);
        const { pasos } = historialRef.current;
        if (pasos.length === 1) pasos[0].html = serializarNota(editor);
      }
      const faltan = await cargarImagenes(editor);
      if (faltan) avisar(tr('{0} imagen(es) de este apunte no están disponibles. El resto del contenido sigue editable.', faltan), 8000);
    };
    abrirImagenes().catch(() => { if (!cerradoRef.current) avisar(tr('No se pudieron cargar algunas imágenes. El resto del apunte sigue editable.'), 8000); });
    return () => {
      cerradoRef.current = true;
      if (temporizadorRef.current) confirmar(editor);
      clearTimeout(temporizadorAvisoRef.current);
      urlsImagenRef.current.forEach(url => URL.revokeObjectURL(url));
      urlsImagenRef.current.clear();
      ['study-hallado', 'study-actual'].forEach(nombre => CSS.highlights?.delete(nombre));
    };
  }, [notaId]);

  // --- Hojas ---
  const repartir = () => {
    if (!marcoRef.current || !editorRef.current) return;
    const total = paginar(marcoRef.current, cortesRef.current, editorRef.current);
    leerHoja(total);
  };
  const leerHoja = total => {
    const rango = rangoRef.current;
    let actual = 1;
    if (rango && editorRef.current.contains(rango.endContainer)) {
      const caja = [...rango.getClientRects()].at(-1) || elementoDe(rango.endContainer).getBoundingClientRect();
      actual = hojaDe(posicionEnHojas(caja, marcoRef.current));
    }
    setHojas(previo => { const nuevo = { actual, total: total || previo.total }; return previo.actual === nuevo.actual && previo.total === nuevo.total ? previo : nuevo; });
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    repartir();
    let cuadro = 0;
    const observador = new ResizeObserver(() => { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(repartir); });
    observador.observe(editorRef.current);
    return () => { cancelAnimationFrame(cuadro); observador.disconnect(); };
  }, [notaId, paginaAncho, escala]);
  // Pulsar en el margen o debajo del texto lleva el cursor al final, como en Word.
  const alPulsarHoja = evento => {
    if (evento.target !== marcoRef.current) return;
    evento.preventDefault();
    const punto = document.caretRangeFromPoint?.(evento.clientX, evento.clientY);
    editorRef.current.focus({ preventScroll: true });
    if (punto && editorRef.current.contains(punto.startContainer) && editorRef.current.lastElementChild.getBoundingClientRect().bottom > evento.clientY) ponerCursor(punto);
    else cursorEn(editorRef.current.lastElementChild, true);
  };

  // --- Cursor ---
  const ponerCursor = rango => {
    const seleccion = window.getSelection();
    seleccion.removeAllRanges();
    seleccion.addRange(rango);
    rangoRef.current = rango.cloneRange();
  };
  // El aviso de selección llega con retraso: escribiendo deprisa, lo guardado va
  // una letra por detrás del cursor real.
  const recordarRango = () => {
    const seleccion = window.getSelection();
    if (seleccion?.rangeCount && editorRef.current?.contains(seleccion.anchorNode) && editorRef.current.contains(seleccion.focusNode)) rangoRef.current = seleccion.getRangeAt(0).cloneRange();
  };
  const enfocar = () => {
    recordarRango();
    const editor = editorRef.current;
    const rango = rangoRef.current;
    const valido = rango && editor.contains(rango.startContainer) && editor.contains(rango.endContainer);
    editor.focus({ preventScroll: true });
    ponerCursor(valido ? rango : recuperarCursor(null, editor));
  };
  const cursorEn = (nodo, alFinal = false) => {
    const rango = document.createRange();
    rango.selectNodeContents(nodo);
    rango.collapse(!alFinal);
    ponerCursor(rango);
  };
  const cursorDespuesDe = nodo => {
    const siguiente = nodo.nextElementSibling;
    if (!nodo.matches('.formula-linea') && siguiente && !siguiente.matches('.formula-matematica,table,hr')) { cursorEn(siguiente); return; }
    const rango = document.createRange();
    rango.setStartAfter(nodo);
    ponerCursor(rango);
  };
  const leerEstado = () => {
    const editor = editorRef.current;
    const seleccion = window.getSelection();
    if (!editor || !seleccion?.rangeCount || !editor.contains(seleccion.anchorNode)) return;
    rangoRef.current = seleccion.getRangeAt(0).cloneRange();
    const nodo = seleccion.focusNode;
    const bloque = bloqueDe(nodo, editor);
    const calculado = getComputedStyle(elementoDe(nodo));
    const nuevo = { ...ESTADO_INICIAL };
    for (const orden of ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList']) nuevo[orden] = document.queryCommandState(orden);
    nuevo.estilo = cercano(nodo, 'h1,h2,h3,blockquote,pre', editor)?.tagName.toLowerCase() || 'p';
    nuevo.alineacion = { center: 'center', right: 'right', end: 'right', justify: 'justify' }[calculado.textAlign] || 'left';
    nuevo.interlineado = bloque?.style.lineHeight || '';
    nuevo.tamano = Math.round(tamanoPendienteRef.current || Number.parseFloat(calculado.fontSize));
    nuevo.tabla = Boolean(cercano(nodo, 'td,th', editor));
    nuevo.enlace = Boolean(cercano(nodo, 'a[href]', editor));
    leerHoja();
    setEstado(previo => Object.keys(nuevo).some(clave => previo[clave] !== nuevo[clave]) ? nuevo : previo);
  };
  useEffect(() => {
    const alCambiar = () => leerEstado();
    document.addEventListener('selectionchange', alCambiar);
    return () => document.removeEventListener('selectionchange', alCambiar);
  }, []);

  // --- Órdenes de formato ---
  // Cada orden cierra lo escrito antes, así Deshacer retrocede de una en una.
  const orden = accion => {
    enfocar();
    confirmar();
    accion(editorRef.current);
    leerEstado();
    confirmar();
  };
  const ordenDeBloques = accion => orden(editor => {
    const rango = rangoActual();
    ponerCursor(conservandoSeleccion(rango, editor, cambios => accion(bloquesSeleccionados(rango, editor), cambios)));
    envolverTextoSuelto(editor);
  });
  const LISTAS = { insertUnorderedList: 'ul', insertOrderedList: 'ol' };
  const ejecutar = (comando, argumento = null) => LISTAS[comando]
    ? ordenDeBloques((bloques, cambios) => alternarLista(bloques, LISTAS[comando], cambios))
    : orden(() => document.execCommand(comando, false, argumento));
  const aplicarEstilo = etiqueta => ordenDeBloques((bloques, cambios) => aplicarEstiloParrafo(bloques, etiqueta, cambios));
  const rangoActual = () => window.getSelection().getRangeAt(0);
  const marcarTamano = () => {
    const px = tamanoPendienteRef.current;
    const marcados = [...editorRef.current.querySelectorAll('font[size="7"],[style*="xxx-large"]')];
    marcados.forEach(nodo => {
      if (nodo.tagName !== 'FONT') { nodo.style.fontSize = `${px || TAMANO_BASE}px`; return; }
      const span = document.createElement('span');
      span.style.fontSize = `${px || TAMANO_BASE}px`;
      span.append(...nodo.childNodes);
      nodo.replaceWith(span);
    });
    return marcados.length;
  };
  const aplicarTamano = px => orden(editor => {
    const cursor = guardarCursor(rangoActual(), editor);
    const colapsado = rangoActual().collapsed;
    document.execCommand('fontSize', false, '7');
    // Sin selección, el tamaño se aplica a lo próximo que se escriba.
    tamanoPendienteRef.current = px;
    marcarTamano();
    if (!colapsado) { tamanoPendienteRef.current = null; if (!window.getSelection().rangeCount) ponerCursor(recuperarCursor(cursor, editor)); }
  });
  // «Automático» quita el color para que siga a la hoja. Se marca con un color
  // imposible de elegir y se borra después.
  const MARCA = '#010203';
  const aplicarColor = (comando, propiedad, color) => orden(editor => {
    document.execCommand(comando, false, color || MARCA);
    if (color) return;
    editor.querySelectorAll('[style*="rgb(1, 2, 3)"]').forEach(nodo => {
      nodo.style.removeProperty(propiedad);
      if (!nodo.getAttribute('style')) { nodo.removeAttribute('style'); if (nodo.tagName === 'SPAN' && !nodo.className) { const cursor = rangoActual().cloneRange(); nodo.replaceWith(...nodo.childNodes); if (editor.contains(cursor.startContainer)) ponerCursor(cursor); } }
    });
  });
  const alinear = valorAlineacion => orden(editor => {
    if (activoRef.current?.matches(SELECTOR_IMAGEN)) return;
    bloquesSeleccionados(rangoActual(), editor).forEach(bloque => { bloque.style.textAlign = valorAlineacion === 'left' ? '' : valorAlineacion; });
  });
  const aplicarInterlineado = valorLinea => orden(editor => bloquesSeleccionados(rangoActual(), editor).forEach(bloque => { bloque.style.lineHeight = valorLinea; }));
  const cambiarSangria = sentido => ordenDeBloques((bloques, cambios) => {
    const elementos = new Set(bloques.map(bloque => bloque.closest('li')).filter(Boolean));
    // Si el padre ya se mueve, sus elementos internos van con él.
    [...elementos].filter(elemento => !elementos.has(elemento.parentElement.closest('li'))).forEach(elemento => sangrarElemento(elemento, sentido, cambios));
    bloques.filter(bloque => !cambios.has(bloque) && !bloque.closest('li')).forEach(bloque => {
      const nuevo = Math.max(0, Math.min(200, (Number.parseInt(bloque.style.marginLeft, 10) || 0) + sentido * 40));
      bloque.style.marginLeft = nuevo ? `${nuevo}px` : '';
    });
  });
  const quitarFormato = () => orden(editor => {
    document.execCommand('removeFormat');
    bloquesSeleccionados(rangoActual(), editor).forEach(bloque => ['line-height', 'text-align', 'margin-left'].forEach(propiedad => bloque.style.removeProperty(propiedad)));
  });
  const operarEnTabla = accion => orden(editor => {
    const celda = cercano(rangoActual().startContainer, 'td,th', editor);
    if (!celda) return;
    const tablaActual = celda.closest('table');
    const vecino = tablaActual.nextElementSibling || tablaActual.previousElementSibling;
    const destino = operarTabla(celda, accion);
    envolverTextoSuelto(editor);
    if (destino) cursorEn(destino); else cursorEn(vecino && editor.contains(vecino) ? vecino : editor.lastElementChild);
  });

  // --- Insertar ---
  const insertarHtml = html => orden(editor => {
    ponerCursor(insertarFragmento(rangoActual(), editor, html));
    preparar(editor);
    void cargarImagenes(editor);
  });
  // Tablas y líneas van entre bloques del apunte, nunca dentro de una lista o cita.
  const bloqueSuperior = nodo => {
    let actual = elementoDe(nodo);
    if (actual === editorRef.current) return null;
    while (actual.parentElement !== editorRef.current) actual = actual.parentElement;
    return actual;
  };
  const insertarTabla = () => {
    const { filas, columnas } = normalizarDimensionesTabla(tabla.filas, tabla.columnas);
    setTabla(null);
    orden(editor => {
      const nueva = document.createElement('table');
      nueva.innerHTML = `<tbody>${`<tr>${'<td><br></td>'.repeat(columnas)}</tr>`.repeat(filas)}</tbody>`;
      const actual = rangoActual();
      const bloque = bloqueSuperior(actual.startContainer);
      if (bloque) bloque.after(nueva); else editor.append(nueva);
      if (bloque?.tagName === 'P' && estaVacio(bloque)) bloque.remove();
      if (!nueva.nextElementSibling) envolverTextoSuelto(editor);
      cursorEn(nueva.rows[0].cells[0]);
    });
  };
  const insertarLinea = (salto = false) => orden(editor => {
    const bloque = bloqueSuperior(rangoActual().startContainer);
    const linea = document.createElement('hr');
    if (salto) linea.setAttribute('data-salto-pagina', 'true');
    if (bloque) bloque.after(linea); else editor.append(linea);
    if (bloque?.tagName === 'P' && estaVacio(bloque)) bloque.remove();
    const parrafo = document.createElement('p');
    parrafo.append(document.createElement('br'));
    linea.after(parrafo);
    cursorEn(parrafo);
    repartir();
    parrafo.scrollIntoView({ block: 'nearest' });
  });
  const abrirFormula = nodo => {
    confirmar();
    formulaEditadaRef.current = nodo || null;
    setFormula(nodo ? { latex: nodo.getAttribute('data-latex') || '', bloque: !nodo.classList.contains('formula-linea') } : { latex: '', bloque: true });
  };
  const insertarFormula = () => {
    const { latex, bloque } = formula;
    const anterior = formulaEditadaRef.current;
    cerrarFormula(false);
    if (!latex.trim()) return;
    if (!anterior || !editorRef.current.contains(anterior)) { insertarHtml(htmlFormula(latex.trim(), bloque)); return; }
    orden(editor => {
      const caja = document.createElement('div');
      caja.innerHTML = htmlFormula(latex.trim(), bloque);
      const nueva = caja.firstChild;
      anterior.replaceWith(nueva);
      sacarBloquesDeParrafos(editor);
      envolverTextoSuelto(editor);
      pintarFormulas(editor, tr('Doble clic para editar la fórmula'));
      cursorDespuesDe(nueva);
    });
  };
  const cerrarFormula = (volver = true) => {
    setFormula(null);
    formulaEditadaRef.current = null;
    if (volver) setTimeout(enfocar, 0);
  };
  const abrirEnlace = () => {
    const actual = cercano(rangoRef.current?.startContainer, 'a[href]', editorRef.current);
    const texto = actual ? actual.textContent : rangoRef.current?.toString() || '';
    setEnlace({ nodo: actual, texto, original: texto, url: actual ? actual.getAttribute('href') : /^https?:\/\//.test(texto) ? texto : '', error: '' });
  };
  const insertarEnlace = () => {
    let url = enlace.url.trim();
    if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(url)) url = `mailto:${url}`;
    else if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
    let destino = null;
    try { destino = new URL(url); } catch { /* Se avisa abajo. */ }
    if (!enlace.url.trim() || /\s/.test(url) || !destino || !['http:', 'https:', 'mailto:'].includes(destino.protocol) || (destino.protocol !== 'mailto:' && !destino.hostname)) {
      setEnlace({ ...enlace, error: tr('Escribe una dirección web o un correo válidos.') });
      return;
    }
    const { nodo, texto, original } = enlace;
    setEnlace(null);
    const completar = a => { a.href = destino.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; };
    orden(editor => {
      if (nodo && editor.contains(nodo)) {
        completar(nodo);
        if (texto.trim() && texto !== original) nodo.textContent = texto.trim();
        cursorEn(nodo, true);
        return;
      }
      if (!rangoActual().collapsed && texto === original) {
        document.execCommand('createLink', false, destino.href);
        editor.querySelectorAll('a[href]:not([rel])').forEach(a => { if (a.href === destino.href) completar(a); });
        return;
      }
      ponerCursor(insertarFragmento(rangoActual(), editor, `<a href="${escaparHtml(destino.href).replace(/"/g, '%22')}" target="_blank" rel="noopener noreferrer">${escaparHtml(texto.trim() || enlace.url.trim())}</a>`));
    });
  };
  const quitarEnlace = () => {
    const { nodo } = enlace;
    setEnlace(null);
    orden(editor => { if (nodo && editor.contains(nodo)) nodo.replaceWith(...nodo.childNodes); });
  };
  const convertirNota = () => {
    let total = 0;
    orden(editor => {
      total = convertirLatex(editor);
      envolverTextoSuelto(editor);
      pintarFormulas(editor, tr('Doble clic para editar la fórmula'));
      if (total) cursorEn(editor, true);
    });
    avisar(total === 1 ? tr('1 fórmula convertida.') : total ? tr('{0} fórmulas convertidas.', total) : tr('No hay LaTeX escrito como texto en este apunte.'), 5000);
  };

  // --- Imagen o fórmula seleccionada ---
  const datosImagen = nodo => ({ ancho: Number.parseInt(nodo.style.width, 10) || 75, alineacion: nodo.style.float || 'center', alt: nodo.alt || '' });
  const desactivar = () => {
    activoRef.current?.removeAttribute('data-activa');
    activoRef.current = null;
    setImagen(null);
  };
  const activar = nodo => {
    desactivar();
    activoRef.current = nodo;
    nodo.setAttribute('data-activa', 'true');
    if (nodo.matches(SELECTOR_IMAGEN)) setImagen(datosImagen(nodo));
  };
  const cambiarImagen = cambio => {
    const nodo = activoRef.current;
    if (!nodo) return;
    const nueva = { ...imagen, ...cambio };
    nodo.style.width = `${nueva.ancho}%`;
    nodo.style.height = 'auto';
    nodo.style.float = nueva.alineacion === 'center' ? '' : nueva.alineacion;
    nodo.style.display = nueva.alineacion === 'center' ? 'block' : 'inline';
    nodo.style.margin = nueva.alineacion === 'left' ? '4px 16px 12px 0' : nueva.alineacion === 'right' ? '4px 0 12px 16px' : '14px auto';
    nodo.alt = nueva.alt;
    setImagen(nueva);
    programar();
  };
  const eliminarActivo = () => {
    const nodo = activoRef.current;
    if (!nodo) return;
    desactivar();
    orden(editor => {
      const rango = document.createRange();
      rango.setStartBefore(nodo);
      const vecino = nodo.matches('.formula-matematica:not(.formula-linea)') ? nodo.nextElementSibling : null;
      nodo.remove();
      envolverTextoSuelto(editor);
      if (vecino) cursorEn(vecino); else ponerCursor(rango);
    });
  };

  // Las formas se guardan en PNG para no perder la transparencia.
  const insertarImagen = (archivo, { tipo = 'image/jpeg', ancho = '75%', alt = '' } = {}) => {
    if (!archivo || !editorRef.current) return;
    if (!String(archivo.type || '').startsWith('image/')) {
      avisar(tr('Selecciona un archivo de imagen compatible.'), 7000);
      return;
    }
    if (archivo.size > 20 * 1024 * 1024) {
      avisar(tr('La imagen supera el límite de 20 MB. Elige una más pequeña.'), 7000);
      return;
    }
    const lector = new FileReader();
    lector.onload = () => {
      const imagen = new Image();
      imagen.onload = () => {
        try {
        const escala = Math.min(1, 1400 / Math.max(imagen.width, imagen.height));
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round(imagen.width * escala);
        lienzo.height = Math.round(imagen.height * escala);
        const contexto = lienzo.getContext('2d');
        if (!contexto) throw new Error('canvas');
        // JPEG no tiene transparencia: sin fondo blanco saldría negra.
        if (tipo === 'image/jpeg') { contexto.fillStyle = 'white'; contexto.fillRect(0, 0, lienzo.width, lienzo.height); }
        contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        const editor = editorRef.current;
        enfocar();
        confirmar();
        const rango = window.getSelection().getRangeAt(0);
        const insertarBlob = async blob => {
          const nuevaImagen = document.createElement('img');
          nuevaImagen.alt = alt;
          nuevaImagen.style.cssText = 'display:block;width:' + ancho + ';max-width:100%;height:auto;margin:14px auto;border-radius:5px';
          let imagenGuardada = false;
          if (blob) {
            const imagenId = `${notaId}-${id()}`;
            try { imagenGuardada = await guardarImagenNota(CLAVE_ALMACENAMIENTO, imagenId, blob, notaId); }
            catch { imagenGuardada = false; }
            if (imagenGuardada) {
              retenerImagen(imagenId);
              const url = URL.createObjectURL(blob);
              urlsImagenRef.current.set(imagenId, url);
              nuevaImagen.dataset.studyMedia = imagenId;
              nuevaImagen.src = url;
            }
          }
          if (!nuevaImagen.src) nuevaImagen.src = lienzo.toDataURL(tipo, 0.82);
          if (editor.contains(rango.commonAncestorContainer)) { rango.collapse(false); rango.insertNode(nuevaImagen); } else editor.append(nuevaImagen);
          envolverTextoSuelto(editor);
          // Si entretanto se cambió de nota, se guarda igualmente en la suya.
          if (editor.isConnected) activar(nuevaImagen);
          confirmar(editor);
          if (!imagenGuardada) {
            avisar(tr('La imagen se insertó en el apunte, pero no se guardó por separado. Guarda y exporta un respaldo para conservarla.'), 8000);
          }
        };
        if (typeof lienzo.toBlob === 'function') {
          lienzo.toBlob(blob => insertarBlob(blob).catch(() => {
            avisar(tr('No se pudo insertar la imagen. El texto del apunte sigue intacto; comprueba el espacio disponible.'), 8000);
          }), tipo, 0.82);
        } else insertarBlob(null).catch(() => {
          avisar(tr('No se pudo insertar la imagen. El texto del apunte sigue intacto; comprueba el espacio disponible.'), 8000);
        });
        } catch {
          avisar(tr('No se pudo preparar esta imagen. Prueba con otro archivo de imagen.'), 8000);
        }
      };
      imagen.onerror = () => {
        avisar(tr('No se pudo leer esta imagen. Comprueba el archivo e inténtalo de nuevo.'), 8000);
      };
      imagen.src = String(lector.result);
    };
    lector.onerror = () => {
      avisar(tr('No se pudo leer el archivo de imagen. Comprueba el acceso al archivo e inténtalo de nuevo.'), 8000);
    };
    lector.readAsDataURL(archivo);
  };

  const insertarForma = async (forma, opciones) => {
    setFormas(false);
    try { insertarImagen(await archivoDeForma(forma, opciones), { tipo: 'image/png', ancho: '45%', alt: forma.nombre }); }
    catch { avisar(tr('No se pudo dibujar la forma. Vuelve a intentarlo.')); }
  };
  const cerrarFormas = () => { setFormas(false); setTimeout(enfocar, 0); };

  // --- Portapapeles y arrastre ---
  const pegar = evento => {
    evento.preventDefault();
    const datos = evento.clipboardData;
    const plano = pegarPlanoRef.current;
    pegarPlanoRef.current = false;
    const archivo = [...(datos?.items || [])].find(item => item.kind === 'file' && /^image\/(png|jpeg|gif|webp)$/i.test(item.type))?.getAsFile();
    const html = plano ? '' : datos?.getData('text/html') || '';
    const texto = datos?.getData('text/plain') || '';
    leerEstado();
    if (archivo && !texto.trim()) { insertarImagen(archivo); return; }
    const codigo = cercano(rangoRef.current?.startContainer, 'pre,code', editorRef.current);
    if (codigo) { orden(() => document.execCommand('insertText', false, texto)); return; }
    // Muchas páginas y chats copian el LaTeX bien solo en el texto plano.
    const latexSoloEnTexto = html && /\$\$|\\\[|\\\(|\\begin\{/.test(texto) && !/\$|\\[[(]|\\begin\{|application\/x-tex/.test(html);
    if (!html || latexSoloEnTexto) { insertarHtml(sanitizarHtmlNotas(htmlDesdeTexto(texto))); return; }
    const caja = document.createElement('div');
    caja.innerHTML = sanitizarHtmlNotas(html);
    limpiarPegado(caja, html.includes('data-study-nota'));
    insertarHtml(caja.innerHTML);
  };
  const copiar = (evento, cortar) => {
    const seleccion = window.getSelection();
    const elegido = activoRef.current?.matches(`${FORMULA},${SELECTOR_IMAGEN}`) ? activoRef.current : null;
    if (!seleccion.rangeCount || seleccion.isCollapsed && !elegido) return;
    evento.preventDefault();
    const caja = document.createElement('div');
    if (elegido && seleccion.isCollapsed) caja.append(elegido.cloneNode(true)); else caja.append(seleccion.getRangeAt(0).cloneContents());
    evento.clipboardData.setData('text/plain', textoConFormulas(caja));
    evento.clipboardData.setData('text/html', `<div data-study-nota="1">${serializarNota(caja)}</div>`);
    if (!cortar) return;
    if (seleccion.isCollapsed) eliminarActivo(); else borrarElegido();
  };
  // Texto (con las fórmulas como LaTeX) y nodos de imagen de lo elegido al hacer clic derecho.
  const abrirMenuContextual = evento => {
    evento.preventDefault();
    const seleccion = window.getSelection();
    const rango = seleccion.rangeCount && editorRef.current.contains(seleccion.anchorNode) ? seleccion.getRangeAt(0).cloneRange() : null;
    const caja = document.createElement('div');
    if (rango && !rango.collapsed) caja.append(rango.cloneContents());
    else {
      const nodo = evento.target.closest?.(`${FORMULA},${SELECTOR_IMAGEN}`);
      if (nodo) caja.append(nodo.cloneNode(true));
    }
    // Con el teclado no hay puntero: el menú sale junto al cursor de texto.
    let { clientX: x, clientY: y } = evento;
    if (!x && !y) { const marca = rango?.getBoundingClientRect(); const marco = editorRef.current.getBoundingClientRect(); x = marca?.left || marco.left; y = marca?.bottom || marco.top; }
    setMenuContextual({ x, y, rango, texto: textoConFormulas(caja).trim(), imagenes: [...caja.querySelectorAll(SELECTOR_IMAGEN)].map(imagen => ({ id: imagen.getAttribute('data-study-media'), src: imagen.getAttribute('src') || '' })), seleccionado: Boolean(rango && !rango.collapsed) });
  };
  // Las imágenes de la nota se copian a la tarjeta como datos, si su formato y tamaño lo permiten.
  const imagenesParaTarjeta = async imagenes => {
    const listas = [];
    let omitidas = 0;
    for (const imagen of imagenes) {
      try {
        const idImagen = imagen.id || (imagen.src.startsWith('study-on-media:') ? imagen.src.slice('study-on-media:'.length) : '');
        let datos = imagen.src.startsWith('data:image/') ? imagen.src : '';
        if (idImagen) {
          const blob = await leerImagenNota(CLAVE_ALMACENAMIENTO, idImagen);
          datos = typeof blob === 'string' ? blob : await new Promise((resolver, rechazar) => { const lector = new FileReader(); lector.onload = () => resolver(String(lector.result)); lector.onerror = rechazar; lector.readAsDataURL(blob); });
        }
        if (listas.length >= MAX_IMAGENES_POR_LADO_TARJETA) throw new Error('limite');
        validarImagenesTarjeta([...listas, datos], []);
        listas.push(datos);
      } catch { omitidas += 1; }
    }
    return { listas, omitidas };
  };
  const tarjetaDesdeSeleccion = async lado => {
    const { texto, imagenes } = menuContextual;
    if (!lado) return onCrearTarjeta({});
    const { listas, omitidas } = await imagenesParaTarjeta(imagenes);
    onCrearTarjeta({ lado, texto, imagenes: listas, omitidas });
  };
  const copiarDesdeMenu = comando => {
    const { rango } = menuContextual;
    setTimeout(() => {
      editorRef.current?.focus();
      const seleccion = window.getSelection();
      seleccion.removeAllRanges();
      seleccion.addRange(rango);
      document.execCommand(comando);
    }, 0);
  };
  // El menú quita el foco: se repone la selección antes de cada orden.
  const conSeleccion = accion => () => {
    const { rango } = menuContextual;
    setTimeout(() => {
      if (rango) rangoRef.current = rango;
      enfocar();
      accion();
    }, 0);
  };
  const pegarDesdeMenu = plano => conSeleccion(() => {
    pegarPlanoRef.current = plano;
    void window.electronAPI.pasteInEditor().catch(() => avisar(tr('No se pudo pegar. Usa Ctrl+V.')));
  });
  const seleccionarTodo = conSeleccion(() => { desactivar(); const total = document.createRange(); total.selectNodeContents(editorRef.current); ponerCursor(total); });
  const formulaDesdeSeleccion = conSeleccion(() => {
    const texto = menuContextual.texto.replace(/^\$+|\$+$/g, '').trim();
    formulaEditadaRef.current = null;
    confirmar();
    setFormula({ latex: texto, bloque: !texto || texto.includes('\n') });
  });
  const borrarElegido = () => orden(editor => {
    const rango = rangoActual();
    if (abarcaTodo(rango)) { editor.innerHTML = '<p><br></p>'; cursorEn(editor.firstElementChild); return; }
    ponerCursor(borrarSeleccion(rango, editor));
    envolverTextoSuelto(editor);
  });
  const soltar = evento => {
    const punto = document.caretRangeFromPoint?.(evento.clientX, evento.clientY);
    const editor = editorRef.current;
    const archivo = [...(evento.dataTransfer?.files || [])].find(item => item.type.startsWith('image/'));
    const nodo = formulaArrastradaRef.current;
    formulaArrastradaRef.current = null;
    if (archivo) {
      evento.preventDefault();
      if (punto && editor.contains(punto.startContainer)) rangoRef.current = punto;
      insertarImagen(archivo);
      return;
    }
    if (!nodo) return;
    evento.preventDefault();
    if (!punto || !editor.contains(punto.startContainer) || nodo.contains(punto.startContainer) || cercano(punto.startContainer, '.formula-matematica', editor)) return;
    orden(() => {
      const bloque = bloqueDe(punto.startContainer, editor);
      if (nodo.matches('.formula-linea') || !bloque || bloque.matches('td,th,li')) punto.insertNode(nodo);
      else if (evento.clientY < bloque.getBoundingClientRect().top + bloque.offsetHeight / 2) bloque.before(nodo);
      else bloque.after(nodo);
      envolverTextoSuelto(editor);
      cursorDespuesDe(nodo);
    });
  };

  // --- Teclado ---
  const textoAntesDelCursor = () => {
    const seleccion = window.getSelection();
    if (!seleccion.isCollapsed || seleccion.anchorNode?.nodeType !== 3) return null;
    seleccion.anchorNode.parentNode.normalize();
    return { nodo: seleccion.anchorNode, hasta: seleccion.anchorOffset, texto: seleccion.anchorNode.data.slice(0, seleccion.anchorOffset) };
  };
  // Al cerrar «$…$», «$$…$$», «\(…\)», «\[…\]» o «\end{…}» se dibuja la fórmula.
  const dibujarLoEscrito = () => {
    const actual = textoAntesDelCursor();
    if (!actual || cercano(actual.nodo, 'pre,code', editorRef.current)) return;
    const hallado = /(\$\$[^$]+\$\$|(?<![$\\\w])\$(?![\s$])[^$\n]*[^\s$]\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]|\\begin\{(\w+\*?)\}[\s\S]+?\\end\{\2\})$/.exec(actual.texto);
    if (!hallado) return;
    const html = htmlDesdeTexto(hallado[0]);
    if (!html.includes('data-latex')) return;
    confirmar();
    const rango = document.createRange();
    rango.setStart(actual.nodo, actual.hasta - hallado[0].length);
    rango.setEnd(actual.nodo, actual.hasta);
    ponerCursor(rango);
    insertarHtml(html);
  };
  const formatoAutomatico = () => {
    const actual = textoAntesDelCursor();
    const bloque = actual && bloqueDe(actual.nodo, editorRef.current);
    if (!bloque?.matches('p,div')) return;
    const marca = /^(#{1,3}|[-*•]|1[.)]|>)[ \u00a0]$/.exec(actual.texto)?.[1];
    const rango = document.createRange();
    if (!marca) return;
    rango.setStart(bloque, 0);
    rango.setEnd(actual.nodo, actual.hasta);
    if (rango.toString() !== actual.texto) return;
    confirmar();
    rango.deleteContents();
    if (!bloque.textContent) { bloque.replaceChildren(document.createElement('br')); cursorEn(bloque); }
    if (marca[0] === '#') aplicarEstilo(`h${marca.length}`);
    else if (marca === '>') aplicarEstilo('blockquote');
    else ejecutar(/\d/.test(marca) ? 'insertOrderedList' : 'insertUnorderedList');
  };
  const alEscribir = evento => {
    const dato = evento.nativeEvent.data || '';
    if (tamanoPendienteRef.current && marcarTamano()) tamanoPendienteRef.current = null;
    if (evento.nativeEvent.isComposing) { programar(); return; }
    if (dato.endsWith(' ')) formatoAutomatico();
    else if (/[$)\]}]$/.test(dato)) dibujarLoEscrito();
    envolverSiHaceFalta();
    programar();
  };
  const envolverSiHaceFalta = () => {
    const editor = editorRef.current;
    if (editor.firstElementChild && ![...editor.childNodes].some(nodo => nodo.nodeType === 3)) return;
    const cursor = rangoActual().cloneRange();
    envolverTextoSuelto(editor);
    if (editor.contains(cursor.startContainer) && cursor.startContainer !== editor) ponerCursor(cursor); else cursorEn(editor.lastElementChild, true);
  };
  const alTeclear = evento => {
    const editor = editorRef.current;
    const tecla = evento.key.toLowerCase();
    const control = evento.ctrlKey || evento.metaKey;
    const hacer = accion => { evento.preventDefault(); evento.stopPropagation(); accion(); };
    const salirConTab = salirConTabRef.current;
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(evento.key)) salirConTabRef.current = false;
    if (evento.key === 'F10' && evento.altKey) { hacer(() => contenedorRef.current.querySelector('[data-barra][tabindex="0"]')?.focus()); return; }
    if (control) {
      if (tecla === 'a' && !evento.shiftKey && !evento.altKey) hacer(() => { desactivar(); const total = document.createRange(); total.selectNodeContents(editor); ponerCursor(total); });
      else if (tecla === 'z') hacer(() => viajar(evento.shiftKey ? 1 : -1));
      else if (tecla === 'enter' && !evento.shiftKey && !evento.altKey) hacer(() => insertarLinea(true));
      else if (tecla === 'y') hacer(() => viajar(1));
      else if (evento.altKey && /^Digit[0-3]$/.test(evento.code)) hacer(() => aplicarEstilo(evento.code === 'Digit0' ? 'p' : `h${evento.code.at(-1)}`));
      else if (evento.altKey) return;
      else if (evento.shiftKey && tecla === 'x') hacer(() => ejecutar('strikeThrough'));
      else if (evento.shiftKey && tecla === 'v') { pegarPlanoRef.current = true; setTimeout(() => { pegarPlanoRef.current = false; }, 500); }
      else if (evento.shiftKey && tecla === 'm') hacer(() => abrirFormula(null));
      else if (evento.shiftKey && evento.code === 'Digit7') hacer(() => ejecutar('insertOrderedList'));
      else if (evento.shiftKey && evento.code === 'Digit8') hacer(() => ejecutar('insertUnorderedList'));
      else if (!evento.shiftKey && tecla === 'f') hacer(abrirBuscador);
      else if (!evento.shiftKey && ATAJOS[tecla]) hacer(() => ejecutar(ATAJOS[tecla]));
      return;
    }
    const activo = activoRef.current;
    if (activo && editor.contains(activo)) {
      if (['Backspace', 'Delete'].includes(evento.key)) { hacer(eliminarActivo); return; }
      if (evento.key === 'Enter' && activo.matches(FORMULA)) { hacer(() => abrirFormula(activo)); return; }
      if (!['Shift', 'Alt'].includes(evento.key)) desactivar();
    }
    if (evento.key === 'Escape') { salirConTabRef.current = true; return; }
    const seleccion = window.getSelection();
    if (!seleccion.rangeCount || !editor.contains(seleccion.anchorNode)) return;
    const rango = seleccion.getRangeAt(0);
    const bloque = bloqueDe(rango.startContainer, editor);
    if (evento.key === 'Tab') {
      if (salirConTab) return;
      const celda = cercano(rango.startContainer, 'td,th', editor);
      if (celda) {
        hacer(() => {
          const vecina = celdaVecina(celda, evento.shiftKey ? -1 : 1);
          if (vecina) cursorEn(vecina, true);
          else if (!evento.shiftKey) orden(() => cursorEn(operarTabla(celda, 'filaAbajo').closest('tr').cells[0]));
        });
      } else if (cercano(rango.startContainer, 'li', editor)) hacer(() => cambiarSangria(evento.shiftKey ? -1 : 1));
      else if (evento.shiftKey) hacer(() => cambiarSangria(-1));
      else hacer(() => { document.execCommand('insertText', false, '\t'); programar(); });
      return;
    }
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      const elemento = cercano(rango.startContainer, 'li', editor);
      if (elemento && rango.collapsed && estaVacio(elemento)) { hacer(() => cambiarSangria(-1)); return; }
      const especial = cercano(rango.startContainer, 'pre,blockquote', editor);
      if (!especial) return;
      const finCodigo = especial.tagName === 'PRE' && rango.collapsed && restoVacio(rango, especial) && /\n$/.test(textoAntes(rango, especial));
      if (finCodigo || (especial.tagName === 'BLOCKQUOTE' && estaVacio(bloque))) {
        hacer(() => orden(() => {
          const parrafo = document.createElement('p');
          parrafo.append(document.createElement('br'));
          if (finCodigo) especial.normalize();
          if (finCodigo) while (/\n$/.test(especial.lastChild?.textContent)) { if (especial.lastChild.nodeType !== 3) break; if (especial.lastChild.length === 1) especial.lastChild.remove(); else especial.lastChild.deleteData(especial.lastChild.length - 1, 1); }
          especial.after(parrafo);
          if (bloque !== especial) bloque.remove();
          if (estaVacio(especial)) especial.remove();
          cursorEn(parrafo);
        }));
      } else if (especial.tagName === 'PRE') hacer(() => {
        rango.deleteContents();
        if (!especial.textContent) especial.querySelectorAll('br').forEach(nodo => nodo.remove());
        especial.querySelectorAll('br').forEach(nodo => nodo.replaceWith('\n'));
        // El último salto de un bloque no se dibuja: al final hacen falta dos.
        const salto = document.createTextNode(restoVacio(rango, especial) && !textoDespues(rango, especial) ? '\n\n' : '\n');
        rango.insertNode(salto);
        rango.setStart(salto, 1);
        rango.collapse(true);
        ponerCursor(rango);
        programar();
      });
      return;
    }
    if (['Backspace', 'Delete'].includes(evento.key) && !rango.collapsed && (cruzaBloques(rango) || abarcaTodo(rango))) {
      hacer(borrarElegido);
      return;
    }
    // Al principio de una lista, título, cita o código, borrar quita ese formato.
    if (evento.key === 'Backspace' && rango.collapsed && alPrincipio(rango, bloque)) {
      const elemento = cercano(rango.startContainer, 'li', editor);
      const especial = cercano(rango.startContainer, 'blockquote,pre', editor);
      if (elemento && alPrincipio(rango, elemento)) { hacer(() => cambiarSangria(-1)); return; }
      if (bloque.matches('h1,h2,h3') || especial && alPrincipio(rango, especial)) { hacer(() => aplicarEstilo('p')); return; }
    }
    // Borrar junto a una fórmula centrada primero la selecciona, como en Word.
    if (rango.collapsed && bloque && ['Backspace', 'Delete'].includes(evento.key)) {
      const atras = evento.key === 'Backspace';
      const vecino = atras ? bloque.previousElementSibling : bloque.nextElementSibling;
      if (!vecino?.matches('.formula-matematica,hr,table')) return;
      const lado = document.createRange();
      lado.selectNodeContents(bloque);
      if (atras) lado.setEnd(rango.startContainer, rango.startOffset); else lado.setStart(rango.endContainer, rango.endOffset);
      if (lado.toString() || lado.cloneContents().querySelector('img,.formula-matematica')) return;
      hacer(() => activar(vecino));
    }
  };
  const alPrincipio = (rango, bloque) => {
    if (!bloque) return false;
    const antes = document.createRange();
    antes.setStart(bloque, 0);
    antes.setEnd(rango.startContainer, rango.startOffset);
    const caja = document.createElement('div');
    caja.append(antes.cloneContents());
    return !caja.textContent && !caja.querySelector('img,br,.formula-matematica');
  };
  // El borrado del navegador deja restos de fórmulas al cruzar bloques.
  const cruzaBloques = rango => bloqueDe(rango.startContainer, editorRef.current) !== bloqueDe(rango.endContainer, editorRef.current) || Boolean(rango.cloneContents().querySelector('.formula-matematica'));
  const abarcaTodo = rango => {
    const resto = document.createElement('div');
    const antes = document.createRange();
    antes.setStart(editorRef.current, 0);
    antes.setEnd(rango.startContainer, rango.startOffset);
    const despues = document.createRange();
    despues.selectNodeContents(editorRef.current);
    despues.setStart(rango.endContainer, rango.endOffset);
    resto.append(antes.cloneContents(), despues.cloneContents());
    return !resto.textContent.trim() && !resto.querySelector('img,hr,.formula-matematica');
  };
  const textoAntes = (rango, bloque) => {
    const antes = document.createRange();
    antes.setStart(bloque, 0);
    antes.setEnd(rango.startContainer, rango.startOffset);
    return antes.toString();
  };
  const textoDespues = (rango, bloque) => {
    const resto = document.createRange();
    resto.selectNodeContents(bloque);
    resto.setStart(rango.endContainer, rango.endOffset);
    return resto.toString();
  };
  const restoVacio = (rango, bloque) => !textoDespues(rango, bloque).trim();
  const alPulsar = evento => {
    const objetivo = evento.target;
    const nodo = objetivo.closest?.(`${FORMULA},img,hr`);
    if (nodo && editorRef.current.contains(nodo)) activar(nodo); else desactivar();
    const vinculo = objetivo.closest?.('a[href]');
    if (vinculo && editorRef.current.contains(vinculo) && window.getSelection().isCollapsed) {
      evento.preventDefault();
      try { const destino = new URL(vinculo.href); if (['http:', 'https:', 'mailto:'].includes(destino.protocol)) setEnlacePendiente(destino.href); } catch { /* El enlace guardado no es válido; sigue editable. */ }
    }
  };

  // React no entrega el tipo de cambio en su propio onBeforeInput.
  const antesDeCambiarRef = useRef(null);
  antesDeCambiarRef.current = evento => {
    const tipo = evento.inputType || '';
    if (tipo === 'historyUndo' || tipo === 'historyRedo') { evento.preventDefault(); viajar(tipo === 'historyUndo' ? -1 : 1); return; }
    const seleccion = window.getSelection();
    if (tipo.startsWith('insert') && !evento.isComposing && seleccion.rangeCount && !seleccion.isCollapsed && cruzaBloques(rangoActual())) borrarElegido();
  };
  useEffect(() => {
    const editor = editorRef.current;
    const antes = evento => antesDeCambiarRef.current(evento);
    editor?.addEventListener('beforeinput', antes);
    return () => editor?.removeEventListener('beforeinput', antes);
  }, []);

  // --- Buscar y reemplazar ---
  const abrirBuscador = () => setBusqueda({ consulta: rangoRef.current?.toString().split('\n')[0].slice(0, 100) || '', actual: 0 });
  const hallados = useMemo(() => busqueda?.consulta && editorRef.current ? buscarEnNota(editorRef.current, busqueda.consulta) : [], [busqueda?.consulta, resumen.version]);
  const indiceHallado = hallados.length ? Math.min(busqueda?.actual || 0, hallados.length - 1) : 0;
  useEffect(() => {
    if (!CSS.highlights) return;
    CSS.highlights.delete('study-hallado');
    CSS.highlights.delete('study-actual');
    if (!hallados.length) return;
    CSS.highlights.set('study-hallado', new Highlight(...hallados));
    CSS.highlights.set('study-actual', new Highlight(hallados[indiceHallado]));
    elementoDe(hallados[indiceHallado].startContainer)?.scrollIntoView({ block: 'nearest' });
  }, [hallados, indiceHallado]);
  const cerrarBuscador = () => {
    if (hallados[indiceHallado]) rangoRef.current = hallados[indiceHallado].cloneRange();
    setBusqueda(null);
    enfocar();
  };
  const reemplazar = (texto, todos) => {
    confirmar();
    const lista = todos ? [...hallados].reverse() : [hallados[indiceHallado]];
    lista.forEach(rango => {
      const nodo = rango.startContainer;
      const desde = rango.startOffset;
      const mismo = nodo === rango.endContainer;
      if (mismo) { nodo.replaceData(desde, rango.endOffset - desde, texto); return; }
      rango.deleteContents();
      nodo.insertData(desde, texto);
    });
    confirmar();
    if (todos) avisar(lista.length === 1 ? tr('1 reemplazo.') : tr('{0} reemplazos.', lista.length), 4000);
  };

  const exportarNota = async formato => {
    try {
      confirmar();
      const temporal = document.createElement('div');
      let imagenesPerdidas = 0;
      temporal.innerHTML = await incluirImagenesEnHtml(serializarNota(editorRef.current), CLAVE_ALMACENAMIENTO);
      temporal.querySelectorAll('img[src^="study-on-media:"]').forEach(imagen => { imagenesPerdidas += 1; imagen.replaceWith(`[${tr('Imagen no disponible')}]`); });
      let contenido, extension;
      let formulaSinEstilos = false;
      if (formato === 'txt') {
        contenido = `${titulo}\n\n${textoConFormulas(temporal)}\n`;
        extension = 'txt';
      } else if (formato === 'md') {
        contenido = `# ${titulo}\n\n${htmlANotaMarkdown(temporal)}`.trim() + '\n';
        extension = 'md';
      } else {
        const tituloSeguro = String(titulo).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const tituloCss = String(titulo).replace(/[\r\n]+/g, ' ').replace(/[\\"<]/g, letra => `\\${letra.charCodeAt(0).toString(16)} `);
        pintarFormulas(temporal);
        // Las tablas que no caben en una hoja se parten igual que en pantalla.
        const tablas = editorRef.current.querySelectorAll('table');
        temporal.querySelectorAll('table').forEach((tabla, indice) => tabla.classList.toggle('larga', Boolean(tablas[indice]?.hasAttribute('data-larga'))));
        const cssKatex = await obtenerCssKatex();
        formulaSinEstilos = Boolean(temporal.querySelector('.formula-matematica')) && !cssKatex.trim();
        contenido = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${tituloSeguro}</title>
  <style>
    ${cssKatex}
    @page {
      size: letter; margin: ${HOJA.margen}px;
      @top-left { content: "${tituloCss}"; font: 9pt Arial, sans-serif; color: #536071 }
      @bottom-right { content: counter(page) " / " counter(pages); font: 9pt Arial, sans-serif; color: #536071 }
    }
    body { margin: 0; font: 16px/1.65 Arial, sans-serif; color: #202838; overflow-wrap: anywhere; white-space: pre-wrap; tab-size: 4; orphans: 1; widows: 1 }
    a { color: #2456a6 }
    ${estilosDocumentoNota('body', { borde: '#aeb7c4', suave: '#f1f4f8', acento: '#2456a6' })}
    .formula-matematica { overflow: visible !important }
    table, tr, .formula-matematica { break-inside: avoid }
    table.larga { break-inside: auto }
    hr[data-salto-pagina] { height: 0; margin: 0; border: 0; break-after: page }
    .study-mindmap { margin: 18px auto; padding: 18px; border: 1px solid ${T.accent}88; border-radius: 14px; text-align: center; page-break-inside: avoid }
    .study-mindmap-center { display: inline-block; max-width: 90%; padding: 10px 18px; border-radius: 12px; background: ${T.accent}; color: ${T.onAccent}; font-weight: 700 }
    .study-mindmap-branches { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 10px; margin-top: 16px; padding-top: 12px; border-top: 1px solid ${T.accent}88 }
    .study-mindmap-branch { flex: 1 1 120px; min-width: 100px; max-width: 220px; padding: 9px 12px; border: 1px solid #cbd3df; border-radius: 10px; background: #f1f4f8; color: #202838 }
    .study-mindmap-label { display: block; font-weight: 700; overflow-wrap: anywhere }
    .study-mindmap-children { display: flex; flex-direction: column; gap: 5px; margin-top: 8px; padding-top: 7px; border-top: 1px solid #d5dbe5 }
    .study-mindmap-child { padding: 5px 7px; border-radius: 7px; background: #fff; color: #536071; font-size: .88em; overflow-wrap: anywhere }
  </style>
</head>
<body>${temporal.innerHTML}</body>
</html>`;
        extension = 'pdf';
      }
      const nombreSugerido = nombreArchivoNota(titulo, extension);
      const mimeType = formato === 'txt' ? 'text/plain' : formato === 'md' ? 'text/markdown' : 'text/html';

      // En Electron (escritorio Linux) usamos el diálogo de guardar y el IPC.
      if (typeof window !== 'undefined' && window.electronAPI) {
        try {
          const opciones = {
            defaultPath: nombreSugerido,
            filters: [{
              name: formato.toUpperCase(),
              extensions: [extension]
            }]
          };
          const guardado = formato === 'pdf'
            ? await window.electronAPI.exportPdf(contenido, opciones)
            : await window.electronAPI.saveFile(opciones, contenido);
          if (guardado?.canceled) return;
          if (guardado && guardado.success === false) {
            throw new Error('fallo-exportacion');
          }
          avisar(tr('Nota exportada: {0}{1}', guardado.filePath || nombreSugerido, (formulaSinEstilos ? tr(' No se pudo cargar el estilo de las fórmulas; revisa el archivo exportado.') : '') + (imagenesPerdidas ? ` ${tr('Faltaban {0} imagen(es) en este apunte.', imagenesPerdidas)}` : '')), 5000);
          return;
        } catch (electronError) {
          console.error('Falló la exportación de la nota en Electron.');
          avisar(tr('No se pudo guardar el apunte. Vuelve a intentarlo o revisa el espacio y los permisos de la carpeta elegida.'), 7000);
          return;
        }
      }

      // Fallback web: descarga directa del navegador.
      descargarArchivo(contenido, mimeType, nombreArchivoNota(titulo, extension));
      avisar(tr('Nota exportada mediante descarga del navegador.{0}', (formulaSinEstilos ? tr(' No se pudo cargar el estilo de las fórmulas; revisa el archivo exportado.') : '') + (imagenesPerdidas ? ` ${tr('Faltaban {0} imagen(es) en este apunte.', imagenesPerdidas)}` : '')), 5000);
    } catch (error) {
      console.error('No se pudo preparar la exportación del apunte.');
      avisar(tr('No se pudo preparar la exportación del apunte. Comprueba su contenido y vuelve a intentarlo.'), 7000);
    }
  };

  const acciones = {
    enfocar, ejecutar, exportar: exportarNota, alinear, enlace: abrirEnlace, linea: () => insertarLinea(), salto: () => insertarLinea(true), limpiar: quitarFormato, convertir: convertirNota, buscar: abrirBuscador,
    deshacer: () => viajar(-1), rehacer: () => viajar(1), estilo: aplicarEstilo, tamano: aplicarTamano, interlineado: aplicarInterlineado, sangria: cambiarSangria,
    color: color => aplicarColor('foreColor', 'color', color), resaltar: color => aplicarColor('hiliteColor', 'background-color', color),
    colorPropio: () => entradaColorRef.current?.click(), formula: () => abrirFormula(null), forma: () => { confirmar(); setFormas(true); }, tabla: () => setTabla({ filas: '3', columnas: '3' }), imagen: () => entradaImagenRef.current?.click(),
    hoja: color => onColorHojaChange?.(color)
  };
  const oculto = { display: 'none' };
  return <View ref={contenedorRef} onLayout={evento => setMedida(evento.nativeEvent.layout.width)} style={{ flex: 1, minHeight: 0, flexDirection: 'column', overflow: 'visible', backgroundColor: 'transparent' }}>
    <View style={{ flexShrink: 0, zIndex: 30, borderBottomWidth: 1, borderBottomColor: T.line }}>
      <BarraEditor T={T} ancho={medida} estado={estado} colorHoja={temaHoja.id} puedeDeshacer={resumen.deshacer} puedeRehacer={resumen.rehacer} acciones={acciones} />
      {busqueda && <BuscadorNota total={hallados.length} actual={indiceHallado} consulta={busqueda.consulta} alConsultar={consulta => setBusqueda({ consulta, actual: 0 })}
        alIr={paso => setBusqueda({ ...busqueda, actual: hallados.length ? (indiceHallado + paso + hallados.length) % hallados.length : 0 })} alReemplazar={reemplazar} alCerrar={cerrarBuscador} />}
      {imagen ? <BarraImagen imagen={imagen} alCambiar={cambiarImagen} alEliminar={eliminarActivo} /> : estado.tabla ? <BarraTabla alOperar={operarEnTabla} /> : null}
      <input ref={entradaColorRef} type="color" value={colorTexto} onChange={evento => { acciones.color(evento.target.value); onColorTextoChange?.(evento.target.value); }} aria-label={tr('Elegir color del texto')} style={oculto} />
      <input ref={entradaImagenRef} type="file" accept="image/*" aria-label={tr('Insertar imagen')} style={oculto} onChange={evento => { insertarImagen(evento.target.files?.[0]); evento.target.value = ''; }} />
    </View>
    <ScrollView ref={hojaScrollRef} style={{ flex: 1 }} contentContainerStyle={{ alignItems: 'center', minHeight: '100%', paddingHorizontal: 10, paddingVertical: 14 }} showsVerticalScrollIndicator>
      <div ref={marcoRef} className="editor-hojas" onMouseDown={alPulsarHoja}
        style={{ '--hoja-tinta': temaHoja.tinta, '--hoja-borde': temaHoja.borde, zoom: escala, width: Math.round(paginaAncho / escala), padding: HOJA.margen, color: temaHoja.tinta, backgroundColor: temaHoja.fondo }}>
        <div ref={cortesRef} aria-hidden="true" />
        <div ref={editorRef} className="editor-hoja" contentEditable suppressContentEditableWarning spellCheck role="textbox" aria-multiline="true" aria-label={tr('Editor de apuntes')} aria-describedby="editor-ayuda"
          onClick={alPulsar} onDoubleClick={evento => { const nodo = evento.target.closest?.(FORMULA); if (nodo) abrirFormula(nodo); }}
          onContextMenu={abrirMenuContextual}
          onPaste={pegar} onCopy={evento => copiar(evento, false)} onCut={evento => copiar(evento, true)}
          onKeyDown={alTeclear} onInput={alEscribir} onBlur={() => { if (temporizadorRef.current) confirmar(); }}
          onDragStart={evento => { const nodo = evento.target.closest?.(FORMULA); if (!nodo) return; formulaArrastradaRef.current = nodo; evento.dataTransfer.effectAllowed = 'move'; evento.dataTransfer.setData('text/plain', nodo.getAttribute('data-latex')); }}
          onDragOver={evento => { if (formulaArrastradaRef.current || evento.dataTransfer.types.includes('Files')) evento.preventDefault(); }} onDrop={soltar} onDragEnd={() => { formulaArrastradaRef.current = null; }} />
        {resumen.vacio && <Text pointerEvents="none" aria-hidden style={{ position: 'absolute', top: HOJA.margen, left: HOJA.margen, lineHeight: TAMANO_BASE * 1.65, color: temaHoja.tinta, opacity: 0.6, fontSize: TAMANO_BASE }}>{tr('Empieza a escribir en tu página…')}</Text>}
      </div>
    </ScrollView>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingTop: 5 }}>
      <Text nativeID="editor-ayuda" numberOfLines={1} style={{ flexShrink: 1, color: T.muted, fontSize: 12 }}>{tr('Escribe $x^2$ para una fórmula. Alt+F10: barra. Escape y Tab: salir.')}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Hoja {0} de {1}', Math.min(hojas.actual, hojas.total), hojas.total)} · {resumen.palabras === 1 ? tr('1 palabra') : tr('{0} palabras', resumen.palabras)}</Text>
    </View>
    {menuContextual && <MenuContextual T={T} x={menuContextual.x} y={menuContextual.y} etiqueta={tr('Opciones de la nota')} onCerrar={() => setMenuContextual(null)} iconos={[
      { etiqueta: tr('Negrita'), Icono: Bold, onPress: conSeleccion(() => acciones.ejecutar('bold')) },
      { etiqueta: tr('Cursiva'), Icono: Italic, onPress: conSeleccion(() => acciones.ejecutar('italic')) },
      { etiqueta: tr('Subrayado'), Icono: Underline, onPress: conSeleccion(() => acciones.ejecutar('underline')) },
      { etiqueta: tr('Tachado'), Icono: Strikethrough, onPress: conSeleccion(() => acciones.ejecutar('strikeThrough')) },
      { etiqueta: tr('Resaltar'), Icono: Highlighter, desactivada: !menuContextual.seleccionado, onPress: conSeleccion(() => acciones.resaltar(coloresResaltado(temaHoja.oscura)[2].valor)) },
      { etiqueta: tr('Quitar formato'), Icono: RemoveFormatting, desactivada: !menuContextual.seleccionado, onPress: conSeleccion(quitarFormato) }
    ]} opciones={[
      { texto: tr('Cortar'), Icono: Scissors, atajo: 'Ctrl+X', desactivada: !menuContextual.seleccionado, onPress: () => copiarDesdeMenu('cut') },
      { texto: tr('Copiar'), Icono: Copy, atajo: 'Ctrl+C', desactivada: !menuContextual.seleccionado, onPress: () => copiarDesdeMenu('copy') },
      ...(window.electronAPI?.pasteInEditor ? [
        { texto: tr('Pegar'), Icono: ClipboardPaste, atajo: 'Ctrl+V', onPress: pegarDesdeMenu(false) },
        { texto: tr('Pegar sin formato'), Icono: ClipboardType, atajo: 'Ctrl+Shift+V', onPress: pegarDesdeMenu(true) }
      ] : []),
      { texto: tr('Seleccionar todo'), Icono: TextSelect, atajo: 'Ctrl+A', onPress: seleccionarTodo },
      ...(onCrearTarjeta ? [
        { texto: tr('Tarjeta: usar como pregunta'), Icono: Layers3, separada: true, desactivada: !menuContextual.texto && !menuContextual.imagenes.length, onPress: () => void tarjetaDesdeSeleccion('pregunta') },
        { texto: tr('Tarjeta: usar como respuesta'), Icono: Layers3, desactivada: !menuContextual.texto && !menuContextual.imagenes.length, onPress: () => void tarjetaDesdeSeleccion('respuesta') },
        { texto: tr('Crear tarjeta en blanco'), Icono: Plus, onPress: () => void tarjetaDesdeSeleccion(null) }
      ] : []),
      { texto: menuContextual.texto ? tr('Convertir selección en fórmula') : tr('Insertar fórmula matemática'), Icono: Sigma, separada: true, onPress: formulaDesdeSeleccion },
      { texto: tr('Insertar forma'), Icono: Shapes, onPress: conSeleccion(() => setFormas(true)) },
      { texto: tr('Insertar tabla'), Icono: Table2, onPress: conSeleccion(acciones.tabla) },
      { texto: tr('Insertar imagen'), Icono: ImagePlus, onPress: conSeleccion(acciones.imagen) },
      { texto: tr('Insertar enlace'), Icono: Link2, onPress: conSeleccion(abrirEnlace) }
    ]} />}
    {formas && <DialogoFormas T={T} tinta={temaHoja.tinta} fondo={temaHoja.fondo} oscura={temaHoja.oscura} alElegir={insertarForma} alCerrar={cerrarFormas} />}
    <DialogoTabla visible={Boolean(tabla)} T={T} compacto={compacto} filas={tabla?.filas} alCambiarFilas={filas => setTabla({ ...tabla, filas })} columnas={tabla?.columnas} alCambiarColumnas={columnas => setTabla({ ...tabla, columnas })} alInsertar={insertarTabla} alCerrar={() => { setTabla(null); setTimeout(enfocar, 0); }} />
    <DialogoEnlace visible={Boolean(enlace)} T={T} editando={Boolean(enlace?.nodo)} url={enlace?.url} error={enlace?.error} alCambiarUrl={url => setEnlace({ ...enlace, url, error: '' })} texto={enlace?.texto} alCambiarTexto={texto => setEnlace({ ...enlace, texto })} alInsertar={insertarEnlace} alQuitar={quitarEnlace} alCerrar={() => { setEnlace(null); setTimeout(enfocar, 0); }} />
    <DialogoFormula visible={Boolean(formula)} formula={formula?.latex || ''} onChange={latex => setFormula(previa => ({ ...previa, latex }))} bloque={formula?.bloque !== false} alCambiarModo={bloque => setFormula(previa => ({ ...previa, bloque }))} editando={Boolean(formulaEditadaRef.current)} alCerrar={() => cerrarFormula()} alInsertar={insertarFormula} T={T} temaHoja={temaHoja} />
    {enlacePendiente ? <Dialogo T={T} titulo={tr('¿Abrir este enlace?')} ancho={420} onCerrar={() => setEnlacePendiente('')}>
      <Text selectable style={{ color: T.muted, fontSize: 12 }}>{enlacePendiente}</Text>
      <PieDialogo>
        <BotonDialogo T={T} texto={tr('Cancelar')} onPress={() => setEnlacePendiente('')} />
        <BotonDialogo T={T} principal texto={tr('Abrir enlace')} onPress={() => { const href = enlacePendiente; setEnlacePendiente(''); if (window.electronAPI?.openExternal) void window.electronAPI.openExternal(href); else window.open(href, '_blank', 'noopener,noreferrer'); }} />
      </PieDialogo>
    </Dialogo> : null}
    {aviso ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 30, alignItems: 'center', zIndex: 60 }}><View accessibilityLiveRegion="polite" style={{ maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: curva(10), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{aviso}</Text></View></View> : null}
  </View>;
}
export function EditorNotas(props) {
  return <LimiteErroresEditor key={props.notaId} T={props.T}><ContenidoEditorNotas {...props} /></LimiteErroresEditor>;
}
