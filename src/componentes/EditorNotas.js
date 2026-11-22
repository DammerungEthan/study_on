import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AlignCenter, AlignLeft, AlignRight, Bold, FileDown, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Palette, Redo2, Sigma, Table2, Trash2, Type, Underline, Undo2 } from 'lucide-react-native';
import { DialogoFormula } from './DialogoFormula';
import { DialogoTabla, DialogoEnlace, DialogoExportar } from './DialogosEditorNotas';
import { escaparHtml, vistaPreviaFormula, htmlFormula, obtenerCssKatex } from '../datos/formulas';
import { nombreArchivoNota, descargarArchivo, htmlANotaMarkdown } from '../datos/exportacionNotas';
class LimiteErroresEditor extends React.Component {
  state = {
    error: null
  };
  static getDerivedStateFromError(error) {
    return {
      error
    };
  }
  componentDidCatch(error, info) {
    console.error('Error al abrir el editor de notas:', error, info.componentStack);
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
      borderColor: '#e34d67',
      borderRadius: 10
    }}><Text style={{
        color: this.props.T.text,
        fontSize: 14,
        fontWeight: '800'
      }}>No se pudo abrir esta nota</Text><Text selectable style={{
        color: this.props.T.muted,
        fontSize: 11
      }}>{String(this.state.error?.message || this.state.error)}</Text><Pressable onPress={() => this.setState({
        error: null
      })} style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: this.props.T.accent
      }}><Text style={{
          color: 'white',
          fontSize: 11,
          fontWeight: '700'
        }}>Reintentar</Text></Pressable></View>;
  }
}
export const COLORES_HOJA = [{
  id: 'blanco',
  nombre: 'Blanco ejecutivo',
  fondo: '#ffffff',
  tinta: '#202838',
  borde: '#d5dbe5'
}, {
  id: 'marfil',
  nombre: 'Marfil clásico',
  fondo: '#faf7ef',
  tinta: '#39352e',
  borde: '#e2ddd1'
}, {
  id: 'gris',
  nombre: 'Gris niebla',
  fondo: '#f1f3f5',
  tinta: '#29313b',
  borde: '#d7dce2'
}, {
  id: 'azul',
  nombre: 'Azul institucional',
  fondo: '#edf3f8',
  tinta: '#23364a',
  borde: '#d2dce7'
}, {
  id: 'arena',
  nombre: 'Arena',
  fondo: '#f5f0e8',
  tinta: '#3a332b',
  borde: '#e0d6c8'
}, {
  id: 'salvia',
  nombre: 'Verde salvia',
  fondo: '#edf2ed',
  tinta: '#2b382f',
  borde: '#d4ded4'
}, {
  id: 'noche',
  nombre: 'Oscuro grafito',
  fondo: '#202329',
  tinta: '#edf0f5',
  borde: '#3c424b'
}, {
  id: 'azulNoche',
  nombre: 'Azul noche',
  fondo: '#172333',
  tinta: '#e8eef7',
  borde: '#35465d'
}, {
  id: 'bosque',
  nombre: 'Verde bosque oscuro',
  fondo: '#1c2924',
  tinta: '#e7f0ea',
  borde: '#3a5045'
}];
function ContenidoEditorNotas({
  notaId,
  titulo = 'Apuntes',
  valor,
  esHtml,
  colorHoja = 'blanco',
  colorTexto = '#202838',
  onChange,
  onColorHojaChange,
  onColorTextoChange,
  T,
  ancho = 1000,
  compacto = false
}) {
  const contenedorRef = useRef(null);
  const editorRef = useRef(null);
  const hojaScrollRef = useRef(null);
  const posicionScrollHojaRef = useRef(0);
  const posicionVentanaRef = useRef({
    x: 0,
    y: 0,
    documento: 0
  });
  const posicionesScrollRef = useRef([]);
  const entradaImagenRef = useRef(null);
  const entradaColorRef = useRef(null);
  const seleccionGuardadaRef = useRef(null);
  const formulaActivaRef = useRef(null);
  const formulaSeleccionadaRef = useRef(null);
  const formulaArrastradaRef = useRef(null);
  const temporizadorTooltipRef = useRef(null);
  const [medida, setMedida] = useState(ancho);
  const [tooltip, setTooltip] = useState(null);
  const [dialogoTabla, setDialogoTabla] = useState(false);
  const [dialogoEnlace, setDialogoEnlace] = useState(false);
  const [urlEnlace, setUrlEnlace] = useState('');
  const [textoEnlace, setTextoEnlace] = useState('');
  const [dialogoFormula, setDialogoFormula] = useState(false);
  const [formula, setFormula] = useState('');
  const [menuColorHoja, setMenuColorHoja] = useState(false);
  const [menuExportar, setMenuExportar] = useState(false);
  const [avisoExportar, setAvisoExportar] = useState('');
  const [menuTamano, setMenuTamano] = useState(false);
  const [tamanoTexto, setTamanoTexto] = useState(14);
  const [filasTabla, setFilasTabla] = useState('3');
  const [columnasTabla, setColumnasTabla] = useState('3');
  const [imagenActiva, setImagenActiva] = useState(false);
  const [anchoImagen, setAnchoImagen] = useState(75);
  const [alineacionImagen, setAlineacionImagen] = useState('center');
  const imagenActivaRef = useRef(null);
  const paginaAncho = Math.max(360, Math.min(816, medida - (compacto ? 28 : 48)));
  const paginaAlto = Math.round(paginaAncho * 11 / 8.5);
  const margenPagina = Math.round(paginaAncho * 0.088);
  const htmlSeguro = esHtml ? valor || '' : escaparHtml(valor || '');
  const temaHoja = COLORES_HOJA.find(color => color.id === colorHoja) || COLORES_HOJA[0];
  const contenidoHtml = () => {
    const copia = editorRef.current?.cloneNode(true);
    if (!copia) return '';
    copia.querySelectorAll('img, .formula-matematica').forEach(elemento => {
      elemento.style.outline = '';
    });
    return copia.innerHTML;
  };
  const mostrarTooltip = (etiqueta, evento) => {
    clearTimeout(temporizadorTooltipRef.current);
    const rect = evento.currentTarget.getBoundingClientRect();
    const base = contenedorRef.current?.getBoundingClientRect();
    temporizadorTooltipRef.current = setTimeout(() => setTooltip({
      etiqueta,
      x: rect.left + rect.width / 2 - (base?.left || 0)
    }), 380);
  };
  const ocultarTooltip = () => {
    clearTimeout(temporizadorTooltipRef.current);
    setTooltip(null);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || !editorRef.current) return;
    editorRef.current.innerHTML = htmlSeguro;
    let cambioFormula = false;
    editorRef.current.querySelectorAll('.formula-matematica[data-latex]').forEach(nodo => {
      const latex = nodo.getAttribute('data-latex');
      if (!latex) return;
      nodo.outerHTML = htmlFormula(latex);
      cambioFormula = true;
    });
    if (cambioFormula) onChange(contenidoHtml());
    imagenActivaRef.current = null;
    setImagenActiva(false);
  }, [notaId]);
  const guardarSeleccion = () => {
    const seleccion = window.getSelection();
    if (seleccion?.rangeCount && editorRef.current?.contains(seleccion.anchorNode)) {
      seleccionGuardadaRef.current = seleccion.getRangeAt(0).cloneRange();
    }
  };
  const restaurarSeleccion = () => {
    const rango = seleccionGuardadaRef.current;
    if (!rango || !editorRef.current) return;
    try {
      const seleccion = window.getSelection();
      seleccion.removeAllRanges();
      seleccion.addRange(rango);
    } catch {}
    seleccionGuardadaRef.current = null;
  };
  const restaurarPosicionHoja = () => {
    const desplazar = () => {
      posicionesScrollRef.current.forEach(({
        nodo,
        top,
        left
      }) => {
        if (nodo?.isConnected) {
          nodo.scrollTop = top;
          nodo.scrollLeft = left;
        }
      });
      const scroll = hojaScrollRef.current;
      scroll?.scrollTo({
        y: posicionScrollHojaRef.current,
        animated: false
      });
      const nodoScroll = scroll?.getScrollableNode?.();
      if (nodoScroll) nodoScroll.scrollTop = posicionScrollHojaRef.current;
      if (typeof window !== 'undefined') {
        window.scrollTo(posicionVentanaRef.current.x, posicionVentanaRef.current.y);
        if (document.scrollingElement) document.scrollingElement.scrollTop = posicionVentanaRef.current.documento;
      }
    };
    requestAnimationFrame(desplazar);
    [80, 240, 480, 750].forEach(retardo => setTimeout(desplazar, retardo));
  };
  const guardarPosicionFormula = () => {
    const scroll = hojaScrollRef.current;
    const nodoScroll = scroll?.getScrollableNode?.();
    if (nodoScroll && Number.isFinite(nodoScroll.scrollTop)) posicionScrollHojaRef.current = nodoScroll.scrollTop;
    posicionVentanaRef.current = {
      x: typeof window !== 'undefined' ? window.scrollX : 0,
      y: typeof window !== 'undefined' ? window.scrollY : 0,
      documento: typeof document !== 'undefined' ? document.scrollingElement?.scrollTop || 0 : 0
    };
    if (typeof document !== 'undefined' && typeof window !== 'undefined') {
      const editor = editorRef.current;
      const hoja = hojaScrollRef.current?.getScrollableNode?.();
      const candidatos = [hoja, editor?.parentElement, editor?.parentElement?.parentElement, contenedorRef.current].filter(Boolean);
      posicionesScrollRef.current = [...new Set(candidatos)].filter(nodo => {
        const estilo = window.getComputedStyle(nodo);
        return /(auto|scroll|overlay)/.test(`${estilo.overflowY} ${estilo.overflow}`) && nodo.scrollHeight > nodo.clientHeight + 2;
      }).map(nodo => ({
        nodo,
        top: nodo.scrollTop,
        left: nodo.scrollLeft
      }));
    }
  };
  const abrirDialogoFormula = () => {
    guardarSeleccion();
    guardarPosicionFormula();
    formulaActivaRef.current = null;
    setFormula('');
    setDialogoFormula(true);
  };
  const cerrarDialogoFormula = () => {
    setDialogoFormula(false);
    formulaActivaRef.current = null;
    seleccionGuardadaRef.current = null;
    restaurarPosicionHoja();
  };
  const ejecutar = (comando, argumento = null) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    restaurarSeleccion();
    document.execCommand(comando, false, argumento);
    onChange(contenidoHtml());
  };
  const abrirSelectorColor = () => {
    guardarSeleccion();
    entradaColorRef.current?.click();
  };
  const aplicarColorTexto = evento => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    restaurarSeleccion();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, evento.target.value);
    onChange(contenidoHtml());
    onColorTextoChange?.(evento.target.value);
  };
  const boton = (etiqueta, Icono, accion) => <Pressable key={etiqueta} onMouseEnter={evento => mostrarTooltip(etiqueta, evento)} onMouseLeave={ocultarTooltip} onFocus={() => setTooltip({
    etiqueta,
    x: medida / 2
  })} onBlur={ocultarTooltip} onMouseDown={guardarSeleccion} onPress={accion} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} style={({
    hovered,
    pressed
  }) => ({
    width: 34,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pressed || hovered ? T.accent + '26' : 'transparent'
  })}><Icono size={15} color={T.text} /></Pressable>;
  const abrirSelectorImagen = () => {
    guardarSeleccion();
    entradaImagenRef.current?.click();
  };
  const seleccionarImagen = imagen => {
    if (imagenActivaRef.current) imagenActivaRef.current.style.outline = '';
    imagenActivaRef.current = imagen;
    imagen.style.outline = '2px solid #8b5cf6';
    setImagenActiva(true);
    const porcentaje = Number.parseInt(imagen.style.width, 10);
    setAnchoImagen(Number.isFinite(porcentaje) ? porcentaje : 75);
    setAlineacionImagen(imagen.style.float === 'left' ? 'left' : imagen.style.float === 'right' ? 'right' : 'center');
  };
  const insertarImagen = archivo => {
    if (!archivo || !editorRef.current) return;
    const lector = new FileReader();
    lector.onload = () => {
      const imagen = new Image();
      imagen.onload = () => {
        const escala = Math.min(1, 1400 / Math.max(imagen.width, imagen.height));
        const lienzo = document.createElement('canvas');
        lienzo.width = Math.round(imagen.width * escala);
        lienzo.height = Math.round(imagen.height * escala);
        lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        const editor = editorRef.current;
        editor.focus();
        restaurarSeleccion();
        const seleccion = window.getSelection();
        const rango = seleccion?.rangeCount ? seleccion.getRangeAt(0) : null;
        const nuevaImagen = document.createElement('img');
        nuevaImagen.src = lienzo.toDataURL('image/jpeg', 0.82);
        nuevaImagen.alt = 'Imagen de apuntes';
        nuevaImagen.style.cssText = 'display:block;width:75%;max-width:100%;height:auto;margin:14px auto;border-radius:5px;cursor:pointer';
        if (rango && editor.contains(rango.commonAncestorContainer)) rango.insertNode(nuevaImagen);else editor.appendChild(nuevaImagen);
        seleccionarImagen(nuevaImagen);
        onChange(contenidoHtml());
      };
      imagen.src = String(lector.result);
    };
    lector.readAsDataURL(archivo);
  };
  const abrirDialogoTabla = () => {
    guardarSeleccion();
    setFilasTabla('3');
    setColumnasTabla('3');
    setDialogoTabla(true);
  };
  const insertarTabla = () => {
    const filas = Math.max(1, Number.parseInt(filasTabla, 10) || 1);
    const columnas = Math.max(1, Number.parseInt(columnasTabla, 10) || 1);
    const celdas = Array.from({
      length: filas
    }, () => '<tr>' + Array.from({
      length: columnas
    }, () => `<td style="border:1px solid ${temaHoja.borde};padding:8px;min-width:50px"><br></td>`).join('') + '</tr>').join('');
    ejecutar('insertHTML', `<table style="border-collapse:collapse;width:100%;margin:12px 0"><tbody>${celdas}</tbody></table><p><br></p>`);
    setDialogoTabla(false);
  };
  const cambiarAnchoImagen = porcentaje => {
    const imagen = imagenActivaRef.current;
    if (!imagen) return;
    const anchoSeguro = Math.max(10, Math.min(100, Number(porcentaje) || 10));
    imagen.style.width = `${anchoSeguro}%`;
    imagen.style.maxWidth = '100%';
    imagen.style.height = 'auto';
    setAnchoImagen(anchoSeguro);
    onChange(contenidoHtml());
  };
  const alinearImagen = alineacion => {
    const imagen = imagenActivaRef.current;
    if (!imagen) return;
    imagen.style.float = alineacion === 'left' || alineacion === 'right' ? alineacion : 'none';
    imagen.style.display = alineacion === 'center' ? 'block' : 'inline';
    imagen.style.margin = alineacion === 'left' ? '4px 16px 12px 0' : alineacion === 'right' ? '4px 0 12px 16px' : '14px auto';
    setAlineacionImagen(alineacion);
    onChange(contenidoHtml());
  };
  const eliminarImagen = () => {
    imagenActivaRef.current?.remove();
    imagenActivaRef.current = null;
    setImagenActiva(false);
    onChange(contenidoHtml());
  };
  const abrirEnlace = () => {
    guardarSeleccion();
    const seleccion = window.getSelection()?.toString() || '';
    setTextoEnlace(seleccion);
    setUrlEnlace(seleccion.startsWith('http') ? seleccion : '');
    setDialogoEnlace(true);
  };
  const insertarEnlace = () => {
    const editor = editorRef.current;
    let url = urlEnlace.trim();
    if (!editor || !url) return;
    if (!/^(https?:|mailto:)/i.test(url)) url = `https://${url}`;
    if (!/^(https?:\/\/|mailto:)/i.test(url)) return;
    editor.focus();
    restaurarSeleccion();
    const seleccion = window.getSelection();
    if (seleccion?.rangeCount && !seleccion.isCollapsed && editor.contains(seleccion.anchorNode)) {
      document.execCommand('createLink', false, url);
    } else {
      const texto = (textoEnlace.trim() || url).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      document.execCommand('insertHTML', false, `<a href="${url.replace(/"/g, '%22')}" target="_blank" rel="noopener noreferrer">${texto}</a>`);
    }
    onChange(contenidoHtml());
    setDialogoEnlace(false);
  };
  const aplicarTamano = valorTamano => {
    const px = Math.max(8, Math.min(72, Number(valorTamano) || 14));
    setTamanoTexto(px);
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    restaurarSeleccion();
    document.execCommand('fontSize', false, '7');
    editor.querySelectorAll('font[size="7"]').forEach(nodo => {
      const span = document.createElement('span');
      span.style.fontSize = `${px}px`;
      span.innerHTML = nodo.innerHTML;
      nodo.replaceWith(span);
    });
    onChange(contenidoHtml());
  };
  const insertarFormula = () => {
    if (!formula.trim()) return;
    const html = htmlFormula(formula.trim());
    const anterior = formulaActivaRef.current;
    if (anterior && editorRef.current?.contains(anterior)) {
      anterior.outerHTML = html;
      formulaActivaRef.current = null;
      formulaSeleccionadaRef.current = null;
      onChange(contenidoHtml());
    } else {
      const editor = editorRef.current;
      if (!editor) return;
      restaurarSeleccion();
      const seleccion = window.getSelection();
      let rango = seleccion?.rangeCount ? seleccion.getRangeAt(0) : null;
      if (!rango || !editor.contains(rango.commonAncestorContainer)) {
        rango = document.createRange();
        rango.selectNodeContents(editor);
        rango.collapse(false);
      }
      rango.deleteContents();
      const temporal = document.createElement('div');
      temporal.innerHTML = `${html}<p><br></p>`;
      const parrafoFinal = temporal.lastElementChild;
      const fragmento = document.createDocumentFragment();
      while (temporal.firstChild) fragmento.appendChild(temporal.firstChild);
      rango.insertNode(fragmento);
      seleccion.removeAllRanges();
      const cursor = document.createRange();
      cursor.selectNodeContents(parrafoFinal);
      cursor.collapse(true);
      seleccion.addRange(cursor);
      formulaSeleccionadaRef.current = null;
      onChange(contenidoHtml());
    }
    setDialogoFormula(false);
    formulaActivaRef.current = null;
    setFormula('');
    restaurarPosicionHoja();
  };
  const editarFormula = evento => {
    const bloque = evento.target.closest?.('.formula-matematica[data-latex]');
    if (!bloque || !editorRef.current?.contains(bloque)) return;
    guardarPosicionFormula();
    formulaActivaRef.current = bloque;
    setFormula(bloque.getAttribute('data-latex') || '');
    setDialogoFormula(true);
  };
  const manejarClicFormula = evento => {
    const bloque = evento.target.closest?.('.formula-matematica[data-latex]');
    if (!bloque || !editorRef.current?.contains(bloque)) {
      const anterior = formulaSeleccionadaRef.current;
      if (anterior) anterior.style.outline = '';
      formulaSeleccionadaRef.current = null;
      return;
    }
    if (formulaSeleccionadaRef.current && formulaSeleccionadaRef.current !== bloque) formulaSeleccionadaRef.current.style.outline = '';
    formulaSeleccionadaRef.current = bloque;
    bloque.style.outline = `2px solid ${T.accent}`;
    bloque.style.borderRadius = '5px';
  };
  const manejarTeclaEditor = evento => {
    if (!['Backspace', 'Delete'].includes(evento.key)) return;
    const bloque = formulaSeleccionadaRef.current;
    if (!bloque || !editorRef.current?.contains(bloque)) return;
    evento.preventDefault();
    bloque.remove();
    formulaSeleccionadaRef.current = null;
    onChange(contenidoHtml());
  };
  const iniciarArrastreFormula = evento => {
    const bloque = evento.target.closest?.('.formula-matematica[data-latex]');
    if (!bloque) return;
    formulaArrastradaRef.current = bloque;
    evento.dataTransfer.effectAllowed = 'move';
    evento.dataTransfer.setData('text/plain', bloque.getAttribute('data-latex') || 'Fórmula matemática');
  };
  const moverFormula = evento => {
    const bloque = formulaArrastradaRef.current;
    if (!bloque || !editorRef.current?.contains(bloque)) return;
    evento.preventDefault();
    const punto = document.caretRangeFromPoint?.(evento.clientX, evento.clientY);
    if (!punto || !editorRef.current.contains(punto.startContainer) || bloque.contains(punto.startContainer)) return;
    const rango = punto.cloneRange();
    rango.insertNode(bloque);
    formulaArrastradaRef.current = null;
    onChange(contenidoHtml());
  };
  const exportarNota = async formato => {
    if (!formato) return;
    setMenuExportar(false);
    try {
      const html = contenidoHtml();
      const temporal = document.createElement('div');
      temporal.innerHTML = html;
      let contenido, extension;
      if (formato === 'txt') {
        contenido = `${titulo}\n\n${temporal.innerText || temporal.textContent || ''}`;
        extension = 'txt';
      } else if (formato === 'md') {
        contenido = `# ${titulo}\n\n${htmlANotaMarkdown(temporal)}`.trim() + '\n';
        extension = 'md';
      } else {
        const tituloSeguro = String(titulo).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const cssKatex = await obtenerCssKatex();
        contenido = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${tituloSeguro}</title>
  <style>
    ${cssKatex}
    @page { size: letter; margin: 0.7in }
    body { font: 12pt/1.65 Arial, sans-serif; color: #202838 }
    img { max-width: 100%; height: auto }
    table { border-collapse: collapse; width: 100% }
    td, th { border: 1px solid #aeb7c4; padding: 6px }
    a { color: #2456a6 }
    .formula-matematica { overflow: visible !important; page-break-inside: avoid }
    .katex-display { margin: 0.6em 0 }
  </style>
</head>
<body>
  <h1>${tituloSeguro}</h1>
  ${html}
</body>
</html>`;
        extension = 'pdf';
      }
      const nombreSugerido = nombreArchivoNota(titulo, extension);
      const mimeType = formato === 'txt' ? 'text/plain' : formato === 'md' ? 'text/markdown' : 'text/html';

      // En Electron (escritorio Linux) usamos el diálogo de guardar y el IPC.
      if (typeof window !== 'undefined' && window.electronAPI) {
        try {
          const result = await window.electronAPI.showSaveDialog({
            defaultPath: nombreSugerido,
            filters: [{
              name: formato.toUpperCase(),
              extensions: [extension]
            }]
          });
          if (result.canceled || !result.filePath) return;
          const guardado = formato === 'pdf' ? await window.electronAPI.exportPdf(contenido, result.filePath) : await window.electronAPI.saveFile(result.filePath, contenido);
          if (guardado && guardado.success === false) {
            throw new Error(guardado.error || 'No se pudo guardar el archivo.');
          }
          setAvisoExportar(`Nota exportada: ${result.filePath}`);
          setTimeout(() => setAvisoExportar(''), 5000);
          return;
        } catch (electronError) {
          console.error('Error en exportación por Electron:', electronError);
          // Fallback: descarga directa del navegador
        }
      }

      // Fallback web: descarga directa del navegador.
      descargarArchivo(contenido, mimeType, nombreArchivoNota(titulo, extension));
      setAvisoExportar('Nota exportada mediante descarga del navegador.');
      setTimeout(() => setAvisoExportar(''), 5000);
    } catch (error) {
      console.error('Error al exportar:', error);
      setAvisoExportar(`No se pudo exportar: ${String(error.message || error)}`);
      setTimeout(() => setAvisoExportar(''), 7000);
    }
  };
  const propsDialogoTabla = {
    visible: dialogoTabla,
    T,
    compacto,
    filas: filasTabla,
    alCambiarFilas: setFilasTabla,
    columnas: columnasTabla,
    alCambiarColumnas: setColumnasTabla,
    alInsertar: insertarTabla,
    alCerrar: () => setDialogoTabla(false)
  };
  const propsDialogoEnlace = {
    visible: dialogoEnlace,
    T,
    url: urlEnlace,
    alCambiarUrl: setUrlEnlace,
    texto: textoEnlace,
    alCambiarTexto: setTextoEnlace,
    alInsertar: insertarEnlace,
    alCerrar: () => setDialogoEnlace(false)
  };
  const propsDialogoExportar = {
    visible: menuExportar,
    T,
    alExportar: exportarNota,
    alCerrar: () => setMenuExportar(false)
  };
  return <View ref={contenedorRef} onLayout={evento => setMedida(evento.nativeEvent.layout.width)} style={{
    flex: 1,
    minHeight: 0,
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: T.panel2,
    borderWidth: 1,
    borderColor: T.line
  }}>
    <View style={{
      width: 46,
      flexShrink: 0,
      backgroundColor: T.panel,
      borderRightWidth: 1,
      borderRightColor: T.line
    }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{
        alignItems: 'center',
        gap: 3,
        paddingVertical: 8,
        paddingHorizontal: 5
      }}>
        {boton('Deshacer', Undo2, () => ejecutar('undo'))}{boton('Rehacer', Redo2, () => ejecutar('redo'))}
        <View style={{
          width: 24,
          height: 1,
          backgroundColor: T.line,
          marginVertical: 3
        }} />
        {boton('Negrita', Bold, () => ejecutar('bold'))}{boton('Cursiva', Italic, () => ejecutar('italic'))}{boton('Subrayado', Underline, () => ejecutar('underline'))}
        {boton('Encabezado', Heading2, () => ejecutar('formatBlock', 'h2'))}
        {boton('Tamaño de texto', Type, () => {
          guardarSeleccion();
          setMenuTamano(v => !v);
        })}
        {menuTamano && <View style={{
          width: 34,
          alignItems: 'center',
          gap: 3
        }}><input type="number" min="8" max="72" step="1" value={tamanoTexto} aria-label="Tamaño de texto en píxeles" title="Tamaño en píxeles" onChange={evento => aplicarTamano(evento.target.value)} onMouseDown={guardarSeleccion} style={{
            width: 34,
            height: 26,
            boxSizing: 'border-box',
            padding: 1,
            textAlign: 'center',
            color: T.text,
            background: T.panel2,
            border: `1px solid ${T.line}`,
            borderRadius: 5,
            fontSize: 11
          }} /><Text style={{
            color: T.muted,
            fontSize: 8
          }}>px</Text></View>}
        {boton('Lista con viñetas', List, () => ejecutar('insertUnorderedList'))}{boton('Lista numerada', ListOrdered, () => ejecutar('insertOrderedList'))}
        {boton('Alinear a la izquierda', AlignLeft, () => ejecutar('justifyLeft'))}{boton('Centrar', AlignCenter, () => ejecutar('justifyCenter'))}{boton('Alinear a la derecha', AlignRight, () => ejecutar('justifyRight'))}
        <View style={{
          width: 24,
          height: 1,
          backgroundColor: T.line,
          marginVertical: 3
        }} />
        {boton('Insertar enlace', Link2, abrirEnlace)}{boton('Insertar fórmula matemática', Sigma, abrirDialogoFormula)}{boton('Insertar tabla', Table2, abrirDialogoTabla)}{boton('Insertar imagen', ImagePlus, abrirSelectorImagen)}
        {boton('Color del texto seleccionado', Palette, abrirSelectorColor)}
        <input ref={entradaColorRef} type="color" value={colorTexto} onChange={aplicarColorTexto} aria-label="Elegir color del texto" title="Color del texto" onMouseEnter={evento => mostrarTooltip('Elegir color del texto', evento)} onMouseLeave={ocultarTooltip} style={{
          width: 25,
          height: 25,
          padding: 2,
          border: `1px solid ${T.line}`,
          borderRadius: 6,
          background: T.panel,
          cursor: 'pointer',
          margin: 4
        }} />
        {boton('Color de la hoja', Palette, () => setMenuColorHoja(true))}
        {boton('Exportar nota', FileDown, () => setMenuExportar(v => !v))}
      </ScrollView>
      <input ref={entradaImagenRef} type="file" accept="image/*" style={{
        display: 'none'
      }} onChange={evento => {
        insertarImagen(evento.target.files?.[0]);
        evento.target.value = '';
      }} />
    </View>
    <View style={{
      flex: 1,
      minWidth: 0,
      minHeight: 0
    }}>
    {imagenActiva && <View style={{
        minHeight: 39,
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 7,
        paddingHorizontal: 10,
        paddingVertical: 5,
        backgroundColor: T.panel,
        borderBottomWidth: 1,
        borderBottomColor: T.line
      }}><Text style={{
          color: T.muted,
          fontSize: 9,
          fontWeight: '700'
        }}>Imagen</Text><Text style={{
          color: T.text,
          fontSize: 9,
          width: 31
        }}>{anchoImagen}%</Text><input type="range" min="10" max="100" value={anchoImagen} aria-label="Cambiar tamaño de imagen" title="Cambiar tamaño de imagen" onChange={evento => cambiarAnchoImagen(evento.target.value)} style={{
          width: 120,
          accentColor: T.accent,
          cursor: 'pointer'
        }} /><View style={{
          width: 1,
          height: 20,
          backgroundColor: T.line,
          marginHorizontal: 2
        }} />{[[AlignLeft, 'left', 'Alinear imagen a la izquierda'], [AlignCenter, 'center', 'Centrar imagen'], [AlignRight, 'right', 'Alinear imagen a la derecha']].map(([Icono, alineacion, etiqueta]) => <Pressable key={alineacion} onMouseEnter={evento => mostrarTooltip(etiqueta, evento)} onMouseLeave={ocultarTooltip} onMouseDown={evento => evento.preventDefault()} onPress={() => alinearImagen(alineacion)} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} style={{
          width: 28,
          height: 27,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 6,
          backgroundColor: alineacionImagen === alineacion ? T.accent + '28' : 'transparent'
        }}><Icono size={14} color={alineacionImagen === alineacion ? T.accent : T.text} /></Pressable>)}<Pressable onMouseEnter={evento => mostrarTooltip('Eliminar imagen', evento)} onMouseLeave={ocultarTooltip} onMouseDown={evento => evento.preventDefault()} onPress={eliminarImagen} accessibilityRole="button" accessibilityLabel="Eliminar imagen" title="Eliminar imagen" style={{
          width: 28,
          height: 27,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 6
        }}><Trash2 size={14} color="#e34d67" /></Pressable></View>}
    {tooltip && <View pointerEvents="none" style={{
        position: 'absolute',
        top: 47,
        left: Math.max(8, Math.min(medida - 174, tooltip.x - 87)),
        zIndex: 50,
        maxWidth: 190,
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 7,
        backgroundColor: '#10131c',
        borderWidth: 1,
        borderColor: T.line,
        shadowColor: '#000',
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 8
      }}><Text style={{
          color: '#ffffff',
          fontSize: 10,
          fontWeight: '700'
        }}>{tooltip.etiqueta}</Text></View>}
    <ScrollView ref={hojaScrollRef} style={{
        flex: 1
      }} onScroll={evento => {
        posicionScrollHojaRef.current = evento.nativeEvent.contentOffset.y;
      }} scrollEventThrottle={16} contentContainerStyle={{
        alignItems: 'center',
        minHeight: '100%',
        paddingHorizontal: 14,
        paddingVertical: 18
      }} showsVerticalScrollIndicator>
      <View style={{
          width: paginaAncho,
          maxWidth: '100%',
          minHeight: paginaAlto,
          backgroundColor: temaHoja.fondo,
          borderRadius: 2,
          borderWidth: 1,
          borderColor: temaHoja.borde,
          paddingHorizontal: margenPagina,
          paddingTop: margenPagina,
          paddingBottom: margenPagina,
          shadowColor: '#000000',
          shadowOpacity: 0.18,
          shadowRadius: 18,
          shadowOffset: {
            width: 0,
            height: 6
          },
          elevation: 5
        }}>
        <div ref={editorRef} contentEditable suppressContentEditableWarning spellCheck role="textbox" aria-label="Editor de apuntes" onClick={evento => {
            manejarClicFormula(evento);
            const imagen = evento.target.closest?.('img');
            if (imagen && editorRef.current?.contains(imagen)) seleccionarImagen(imagen);else if (!evento.target.closest?.('.formula-matematica') && imagenActivaRef.current) {
              imagenActivaRef.current.style.outline = '';
              imagenActivaRef.current = null;
              setImagenActiva(false);
            }
          }} onDoubleClick={editarFormula} onKeyDown={manejarTeclaEditor} onDragStart={iniciarArrastreFormula} onDragOver={evento => {
            if (formulaArrastradaRef.current) evento.preventDefault();
          }} onDrop={moverFormula} onDragEnd={() => {
            formulaArrastradaRef.current = null;
          }} onInput={() => onChange(contenidoHtml())} style={{
            outline: 'none',
            minHeight: paginaAlto - margenPagina * 2,
            color: temaHoja.tinta,
            fontFamily: 'Arial, sans-serif',
            fontSize: 14,
            lineHeight: 1.65,
            overflowWrap: 'anywhere',
            whiteSpace: 'pre-wrap',
            backgroundColor: temaHoja.fondo
          }} />
        {!valor && <Text pointerEvents="none" style={{
            position: 'absolute',
            top: margenPagina + 2,
            left: margenPagina + 2,
            color: '#98a1af',
            fontSize: 13
          }}>Empieza a escribir en tu página…</Text>}
        <Text style={{
            marginTop: 18,
            paddingTop: 9,
            borderTopWidth: 1,
            borderTopColor: temaHoja.borde,
            color: '#98a1af',
            fontSize: 9,
            textAlign: 'center'
          }}>STUDY ON · TAMAÑO CARTA</Text>
      </View>
    </ScrollView>
    </View>
    <Modal transparent animationType="fade" visible={menuColorHoja} onRequestClose={() => setMenuColorHoja(false)}>
      <Pressable onPress={() => setMenuColorHoja(false)} style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: '#0009'
      }}>
        <Pressable onPress={evento => evento.stopPropagation()} style={{
          width: 340,
          maxWidth: '100%',
          padding: 18,
          gap: 12,
          borderRadius: 16,
          backgroundColor: T.panel,
          borderWidth: 1,
          borderColor: T.line
        }}>
          <View>
            <Text style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>Color de la hoja</Text>
            <Text style={{ color: T.muted, fontSize: 10, marginTop: 3 }}>Elige un tono para esta nota.</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {COLORES_HOJA.map(color => <Pressable key={color.id} onPress={() => {
              onColorHojaChange?.(color.id);
              setMenuColorHoja(false);
            }} accessibilityRole="button" accessibilityLabel={`Color de hoja: ${color.nombre}`} title={color.nombre} style={{
              width: 94,
              minHeight: 58,
              padding: 7,
              gap: 5,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 9,
              backgroundColor: T.panel2,
              borderWidth: colorHoja === color.id ? 2 : 1,
              borderColor: colorHoja === color.id ? T.accent : T.line
            }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: color.fondo, borderWidth: 1, borderColor: color.borde }} /><Text numberOfLines={1} style={{ color: T.text, fontSize: 9 }}>{color.nombre}</Text></Pressable>)}
          </View>
          <Pressable onPress={() => setMenuColorHoja(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Cerrar</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
    <DialogoTabla {...propsDialogoTabla} />
    <DialogoEnlace {...propsDialogoEnlace} />
    <DialogoExportar {...propsDialogoExportar} />
    <DialogoFormula visible={dialogoFormula} formula={formula} onChange={setFormula} editando={Boolean(formulaActivaRef.current)} alCerrar={cerrarDialogoFormula} alInsertar={insertarFormula} T={T} temaHoja={temaHoja} renderizarFormula={vistaPreviaFormula} />
    {avisoExportar ? <View pointerEvents="none" style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 14,
      alignItems: 'center',
      zIndex: 60
    }}><View style={{
        maxWidth: '80%',
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderRadius: 10,
        backgroundColor: T.panel,
        borderWidth: 1,
        borderColor: T.line,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 12
      }}><Text selectable style={{
          color: T.text,
          fontSize: 11
        }}>{avisoExportar}</Text></View></View> : null}
  </View>;
}
export function EditorNotas(props) {
  return <LimiteErroresEditor key={props.notaId} T={props.T}><ContenidoEditorNotas {...props} /></LimiteErroresEditor>;
}
