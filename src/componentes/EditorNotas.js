import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AlignCenter, AlignLeft, AlignRight, Bold, FileDown, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, PaintBucket, Palette, Redo2, Sigma, Table2, Trash2, Type, Underline, Undo2 } from 'lucide-react-native';
import { DialogoFormula } from './DialogoFormula';
import { DialogoTabla, DialogoEnlace, DialogoExportar } from './DialogosEditorNotas';
import { escaparHtml, vistaPreviaFormula, htmlFormula, obtenerCssKatex } from '../datos/formulas';
import { nombreArchivoNota, descargarArchivo, htmlANotaMarkdown } from '../datos/exportacionNotas';
import { CLAVE_ALMACENAMIENTO, id } from '../datos/constantes';
import { guardarImagenNota, leerImagenNota, incluirImagenesEnHtml } from '../datos/almacenamiento';
import { sanitizarHtmlNotas } from '../datos/seguridad';
import { normalizarDimensionesTabla } from '../datos/tablasNotas';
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
      borderColor: '#e34d67',
      borderRadius: 10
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
        borderRadius: 8,
        backgroundColor: this.props.T.accent
      }}><Text style={{
          color: 'white',
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Reintentar')}</Text></Pressable></View>;
  }
}
export const COLORES_HOJA = [{
  id: 'blanco',
  nombre: tr('Blanco ejecutivo'),
  fondo: '#ffffff',
  tinta: '#202838',
  borde: '#d5dbe5'
}, {
  id: 'marfil',
  nombre: tr('Marfil clásico'),
  fondo: '#faf7ef',
  tinta: '#39352e',
  borde: '#e2ddd1'
}, {
  id: 'gris',
  nombre: tr('Gris niebla'),
  fondo: '#f1f3f5',
  tinta: '#29313b',
  borde: '#d7dce2'
}, {
  id: 'azul',
  nombre: tr('Azul institucional'),
  fondo: '#edf3f8',
  tinta: '#23364a',
  borde: '#d2dce7'
}, {
  id: 'arena',
  nombre: tr('Arena'),
  fondo: '#f5f0e8',
  tinta: '#3a332b',
  borde: '#e0d6c8'
}, {
  id: 'salvia',
  nombre: tr('Verde salvia'),
  fondo: '#edf2ed',
  tinta: '#2b382f',
  borde: '#d4ded4'
}, {
  id: 'noche',
  nombre: tr('Oscuro grafito'),
  fondo: '#202329',
  tinta: '#edf0f5',
  borde: '#3c424b'
}, {
  id: 'azulNoche',
  nombre: tr('Azul noche'),
  fondo: '#172333',
  tinta: '#e8eef7',
  borde: '#35465d'
}, {
  id: 'bosque',
  nombre: tr('Verde bosque oscuro'),
  fondo: '#1c2924',
  tinta: '#e7f0ea',
  borde: '#3a5045'
}];
function ContenidoEditorNotas({
  notaId,
  titulo = tr('Apuntes'),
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
  const temporizadorSerializacionRef = useRef(null);
  const sinEntregarDesdeRef = useRef(0);
  const urlsImagenRef = useRef(new Set());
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
  const [menuColoresTexto, setMenuColoresTexto] = useState(false);
  const [menuExportar, setMenuExportar] = useState(false);
  const [avisoExportar, setAvisoExportar] = useState('');
  const [menuTamano, setMenuTamano] = useState(false);
  const [menuAlineacion, setMenuAlineacion] = useState(false);
  const [menuEspaciado, setMenuEspaciado] = useState(false);
  const [tamanoTexto, setTamanoTexto] = useState(14);
  const [espaciadoParrafo, setEspaciadoParrafo] = useState('1.5');
  const [filasTabla, setFilasTabla] = useState('3');
  const [columnasTabla, setColumnasTabla] = useState('3');
  const [imagenActiva, setImagenActiva] = useState(false);
  const [enlacePendiente, setEnlacePendiente] = useState('');
  const [anchoImagen, setAnchoImagen] = useState(75);
  const [alineacionImagen, setAlineacionImagen] = useState('center');
  const imagenActivaRef = useRef(null);
  const paginaAncho = Math.max(360, Math.min(816, medida - (compacto ? 28 : 48)));
  const paginaAlto = Math.round(paginaAncho * 11 / 8.5);
  const margenPagina = Math.round(paginaAncho * 0.088);
  const htmlSeguro = useMemo(() => sanitizarHtmlNotas(esHtml ? valor || '' : escaparHtml(valor || '')), [esHtml, valor]);
  const temaHoja = COLORES_HOJA.find(color => color.id === colorHoja) || COLORES_HOJA[0];
  const contenidoHtml = (nodoEditor = editorRef.current) => {
    const copia = nodoEditor?.cloneNode(true);
    if (!copia) return '';
    copia.querySelectorAll('img').forEach(imagen => {
      const imagenId = imagen.getAttribute('data-study-media');
      if (imagenId) imagen.setAttribute('src', `study-on-media:${imagenId}`);
      imagen.style.outline = '';
    });
    copia.querySelectorAll('.formula-matematica').forEach(elemento => {
      elemento.style.outline = '';
    });
    copia.querySelectorAll('.study-mindmap').forEach(elemento => {
      elemento.style.outline = '';
      elemento.style.outlineOffset = '';
      elemento.removeAttribute('contenteditable');
    });
    return copia.innerHTML;
  };
  const guardarContenidoEditor = (nodoEditor = editorRef.current) => {
    clearTimeout(temporizadorSerializacionRef.current);
    temporizadorSerializacionRef.current = null;
    sinEntregarDesdeRef.current = 0;
    onChange(contenidoHtml(nodoEditor));
  };
  const programarGuardadoEditor = () => {
    clearTimeout(temporizadorSerializacionRef.current);
    // Sin pausas al escribir no puede pasar más de un segundo sin guardar.
    sinEntregarDesdeRef.current ||= Date.now();
    temporizadorSerializacionRef.current = setTimeout(guardarContenidoEditor, Math.max(0, Math.min(450, sinEntregarDesdeRef.current + 1000 - Date.now())));
  };
  const pegarContenidoSeguro = evento => {
    evento.preventDefault();
    const portapapeles = evento.clipboardData;
    const archivoImagen = [...(portapapeles?.items || [])].find(item => item.kind === 'file' && /^image\/(png|jpeg|gif|webp)$/i.test(item.type))?.getAsFile();
    if (archivoImagen) { guardarSeleccion(); insertarImagen(archivoImagen); return; }
    const html = portapapeles?.getData('text/html');
    if (html) document.execCommand('insertHTML', false, sanitizarHtmlNotas(html));
    else {
      const texto = portapapeles?.getData('text/plain') || '';
      const fragmentos = texto.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
      const htmlPegado = fragmentos.map(fragmento => {
        if (fragmento.startsWith('`')) return `<code>${escaparHtml(fragmento.replace(/^`{1,3}|`{1,3}$/g, ''))}</code>`;
        const patron = /\$\$([\s\S]+?)\$\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
        let html = ''; let inicio = 0; let coincidencia;
        while ((coincidencia = patron.exec(fragmento))) {
          html += escaparHtml(fragmento.slice(inicio, coincidencia.index)).replace(/\r?\n/g, '<br>');
          html += htmlFormula(coincidencia[1] ?? coincidencia[2] ?? coincidencia[3]);
          inicio = patron.lastIndex;
        }
        return html + escaparHtml(fragmento.slice(inicio)).replace(/\r?\n/g, '<br>');
      }).join('');
      document.execCommand('insertHTML', false, sanitizarHtmlNotas(htmlPegado));
    }
    guardarContenidoEditor();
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
    const editor = editorRef.current;
    let cancelado = false;
    const urlsLocales = [];
    urlsImagenRef.current.forEach(url => URL.revokeObjectURL(url));
    urlsImagenRef.current.clear();
    editor.innerHTML = htmlSeguro;
    let cambioFormula = false;
    editor.querySelectorAll('.formula-matematica[data-latex]').forEach(nodo => {
      const latex = nodo.getAttribute('data-latex');
      if (!latex) return;
      nodo.outerHTML = htmlFormula(latex);
      cambioFormula = true;
    });
    if (cambioFormula) guardarContenidoEditor();
    editor.querySelectorAll('.study-mindmap').forEach(mapa => mapa.setAttribute('contenteditable', 'false'));
    const cargarImagenes = async () => {
      let imagenesNoDisponibles = 0;
      for (const imagen of editor.querySelectorAll('img[src^="study-on-media:"]')) {
        const imagenId = imagen.getAttribute('data-study-media') || imagen.getAttribute('src').slice('study-on-media:'.length);
        let blob;
        try { blob = await leerImagenNota(CLAVE_ALMACENAMIENTO, imagenId); }
        catch { imagenesNoDisponibles += 1; continue; }
        if (cancelado) return;
        if (!(blob instanceof Blob)) { imagenesNoDisponibles += 1; continue; }
        const url = URL.createObjectURL(blob);
        urlsLocales.push(url);
        urlsImagenRef.current.add(url);
        imagen.setAttribute('data-study-media', imagenId);
        imagen.src = url;
      }
      if (imagenesNoDisponibles && !cancelado) {
        setAvisoExportar(tr('{0} imagen(es) de este apunte no están disponibles. El resto del contenido sigue editable.', imagenesNoDisponibles));
        setTimeout(() => setAvisoExportar(''), 8000);
      }
    };
    cargarImagenes().catch(() => {
      if (!cancelado) {
        setAvisoExportar(tr('No se pudieron cargar algunas imágenes. El resto del apunte sigue editable.'));
        setTimeout(() => setAvisoExportar(''), 8000);
      }
    });
    imagenActivaRef.current = null;
    setImagenActiva(false);
    return () => {
      cancelado = true;
      if (temporizadorSerializacionRef.current) guardarContenidoEditor(editor);
      urlsLocales.forEach(url => {
        URL.revokeObjectURL(url);
        urlsImagenRef.current.delete(url);
      });
    };
  }, [notaId]);
  useEffect(() => () => {
    clearTimeout(temporizadorSerializacionRef.current);
    urlsImagenRef.current.forEach(url => URL.revokeObjectURL(url));
    urlsImagenRef.current.clear();
  }, []);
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
    guardarContenidoEditor();
  };
  const aplicarEspaciadoParrafo = valor => {
    setEspaciadoParrafo(valor);
    const editor = editorRef.current;
    const seleccion = window.getSelection();
    const nodo = seleccion?.anchorNode;
    const bloque = nodo && (nodo.nodeType === 1 ? nodo : nodo.parentElement)?.closest?.('p,div,li,blockquote,h1,h2,h3,h4');
    if (!editor || !bloque || !editor.contains(bloque)) return;
    bloque.style.lineHeight = valor;
    guardarContenidoEditor();
  };
  const abrirSelectorColor = () => {
    guardarSeleccion();
    entradaColorRef.current?.click();
  };
  const aplicarColorTexto = valor => {
    const color = typeof valor === 'string' ? valor : valor.target.value;
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    restaurarSeleccion();
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, color);
    guardarContenidoEditor();
    onColorTextoChange?.(color);
  };
  const boton = (etiqueta, Icono, accion) => <Pressable key={etiqueta} onMouseEnter={evento => mostrarTooltip(etiqueta, evento)} onMouseLeave={ocultarTooltip} onFocus={() => setTooltip({
    etiqueta,
    x: medida / 2
  })} onBlur={ocultarTooltip} onMouseDown={guardarSeleccion} onPress={accion} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} dataSet={{ studyNoteToolbarButton: true }} style={({
    hovered,
    pressed
  }) => ({
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: pressed || hovered ? T.accent + '26' : 'transparent'
  })}><Icono size={15} color={T.text} /></Pressable>;
  const botonTexto = (etiqueta, texto, accion) => <Pressable key={etiqueta} onMouseEnter={evento => mostrarTooltip(etiqueta, evento)} onMouseLeave={ocultarTooltip} onFocus={() => setTooltip({ etiqueta, x: medida / 2 })} onBlur={ocultarTooltip} onMouseDown={guardarSeleccion} onPress={accion} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} dataSet={{ studyNoteToolbarButton: true }} style={({ hovered, pressed }) => ({ width: 30, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed || hovered ? T.accent + '26' : 'transparent' })}><Text style={{ color: T.text, fontSize: 11, fontWeight: '800' }}>{texto}</Text></Pressable>;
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
    if (!String(archivo.type || '').startsWith('image/')) {
      setAvisoExportar(tr('Selecciona un archivo de imagen compatible.'));
      setTimeout(() => setAvisoExportar(''), 7000);
      return;
    }
    if (archivo.size > 20 * 1024 * 1024) {
      setAvisoExportar(tr('La imagen supera el límite de 20 MB. Elige una más pequeña.'));
      setTimeout(() => setAvisoExportar(''), 7000);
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
        contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
        const editor = editorRef.current;
        editor.focus();
        restaurarSeleccion();
        const seleccion = window.getSelection();
        const rango = seleccion?.rangeCount ? seleccion.getRangeAt(0) : null;
        const insertarBlob = async blob => {
          const nuevaImagen = document.createElement('img');
          nuevaImagen.alt = tr('Imagen de apuntes');
          nuevaImagen.style.cssText = 'display:block;width:75%;max-width:100%;height:auto;margin:14px auto;border-radius:5px;cursor:pointer';
          let imagenGuardada = false;
          if (blob) {
            const imagenId = `${notaId}-${id()}`;
            try { imagenGuardada = await guardarImagenNota(CLAVE_ALMACENAMIENTO, imagenId, blob, notaId); }
            catch { imagenGuardada = false; }
            if (imagenGuardada) {
              const url = URL.createObjectURL(blob);
              urlsImagenRef.current.add(url);
              nuevaImagen.dataset.studyMedia = imagenId;
              nuevaImagen.src = url;
            }
          }
          if (!nuevaImagen.src) nuevaImagen.src = lienzo.toDataURL('image/jpeg', 0.82);
          if (rango && editor.contains(rango.commonAncestorContainer)) rango.insertNode(nuevaImagen);else editor.appendChild(nuevaImagen);
          seleccionarImagen(nuevaImagen);
          guardarContenidoEditor();
          if (!imagenGuardada) {
            setAvisoExportar(tr('La imagen se insertó en el apunte, pero no se guardó por separado. Guarda y exporta un respaldo para conservarla.'));
            setTimeout(() => setAvisoExportar(''), 8000);
          }
        };
        if (typeof lienzo.toBlob === 'function') {
          lienzo.toBlob(blob => insertarBlob(blob).catch(() => {
            setAvisoExportar(tr('No se pudo insertar la imagen. El texto del apunte sigue intacto; comprueba el espacio disponible.'));
            setTimeout(() => setAvisoExportar(''), 8000);
          }), 'image/jpeg', 0.82);
        } else insertarBlob(null).catch(() => {
          setAvisoExportar(tr('No se pudo insertar la imagen. El texto del apunte sigue intacto; comprueba el espacio disponible.'));
          setTimeout(() => setAvisoExportar(''), 8000);
        });
        } catch {
          setAvisoExportar(tr('No se pudo preparar esta imagen. Prueba con otro archivo de imagen.'));
          setTimeout(() => setAvisoExportar(''), 8000);
        }
      };
      imagen.onerror = () => {
        setAvisoExportar(tr('No se pudo leer esta imagen. Comprueba el archivo e inténtalo de nuevo.'));
        setTimeout(() => setAvisoExportar(''), 8000);
      };
      imagen.src = String(lector.result);
    };
    lector.onerror = () => {
      setAvisoExportar(tr('No se pudo leer el archivo de imagen. Comprueba el acceso al archivo e inténtalo de nuevo.'));
      setTimeout(() => setAvisoExportar(''), 8000);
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
    const { filas, columnas } = normalizarDimensionesTabla(filasTabla, columnasTabla);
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
    guardarContenidoEditor();
  };
  const alinearImagen = alineacion => {
    const imagen = imagenActivaRef.current;
    if (!imagen) return;
    imagen.style.float = alineacion === 'left' || alineacion === 'right' ? alineacion : 'none';
    imagen.style.display = alineacion === 'center' ? 'block' : 'inline';
    imagen.style.margin = alineacion === 'left' ? '4px 16px 12px 0' : alineacion === 'right' ? '4px 0 12px 16px' : '14px auto';
    setAlineacionImagen(alineacion);
    guardarContenidoEditor();
  };
  const eliminarImagen = () => {
    imagenActivaRef.current?.remove();
    imagenActivaRef.current = null;
    setImagenActiva(false);
    guardarContenidoEditor();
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
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = `https://${url}`;
    let destino;
    try { destino = new URL(url); } catch { return; }
    if (!['http:', 'https:', 'mailto:'].includes(destino.protocol) || (destino.protocol !== 'mailto:' && !destino.hostname)) return;
    url = destino.href;
    editor.focus();
    restaurarSeleccion();
    const seleccion = window.getSelection();
    if (seleccion?.rangeCount && !seleccion.isCollapsed && editor.contains(seleccion.anchorNode)) {
      document.execCommand('createLink', false, url);
      const enlace = window.getSelection()?.anchorNode?.parentElement?.closest('a');
      if (enlace && editor.contains(enlace)) { enlace.target = '_blank'; enlace.rel = 'noopener noreferrer'; }
    } else {
      const texto = (textoEnlace.trim() || url).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      document.execCommand('insertHTML', false, `<a href="${url.replace(/"/g, '%22')}" target="_blank" rel="noopener noreferrer">${texto}</a>`);
    }
    guardarContenidoEditor();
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
    guardarContenidoEditor();
  };
  const insertarFormula = () => {
    if (!formula.trim()) return;
    const html = htmlFormula(formula.trim());
    const anterior = formulaActivaRef.current;
    if (anterior && editorRef.current?.contains(anterior)) {
      anterior.outerHTML = html;
      formulaActivaRef.current = null;
      formulaSeleccionadaRef.current = null;
      guardarContenidoEditor();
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
      guardarContenidoEditor();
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
    guardarContenidoEditor();
  };
  const iniciarArrastreFormula = evento => {
    const bloque = evento.target.closest?.('.formula-matematica[data-latex]');
    if (!bloque) return;
    formulaArrastradaRef.current = bloque;
    evento.dataTransfer.effectAllowed = 'move';
    evento.dataTransfer.setData('text/plain', bloque.getAttribute('data-latex') || tr('Fórmula matemática'));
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
    guardarContenidoEditor();
  };
  const exportarNota = async formato => {
    if (!formato) return;
    setMenuExportar(false);
    try {
      const html = await incluirImagenesEnHtml(contenidoHtml(), CLAVE_ALMACENAMIENTO);
      const temporal = document.createElement('div');
      temporal.innerHTML = html;
      let contenido, extension;
      let formulaSinEstilos = false;
      if (formato === 'txt') {
        contenido = `${titulo}\n\n${temporal.innerText || temporal.textContent || ''}`;
        extension = 'txt';
      } else if (formato === 'md') {
        contenido = `# ${titulo}\n\n${htmlANotaMarkdown(temporal)}`.trim() + '\n';
        extension = 'md';
      } else {
        const tituloSeguro = String(titulo).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const cssKatex = await obtenerCssKatex();
        formulaSinEstilos = Boolean(temporal.querySelector('.formula-matematica')) && !cssKatex.trim();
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
    .study-mindmap { margin: 18px auto; padding: 18px; border: 1px solid ${T.accent}88; border-radius: 14px; text-align: center; page-break-inside: avoid }
    .study-mindmap-center { display: inline-block; max-width: 90%; padding: 10px 18px; border-radius: 12px; background: ${T.accent}; color: ${T.onAccent}; font-weight: 700 }
    .study-mindmap-branches { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 10px; margin-top: 16px; padding-top: 12px; border-top: 1px solid ${T.accent}88 }
    .study-mindmap-branch { flex: 1 1 120px; min-width: 100px; max-width: 220px; padding: 9px 12px; border: 1px solid #cbd3df; border-radius: 10px; background: #f1f4f8; color: #202838 }
    .study-mindmap-label { display: block; font-weight: 700; overflow-wrap: anywhere }
    .study-mindmap-children { display: flex; flex-direction: column; gap: 5px; margin-top: 8px; padding-top: 7px; border-top: 1px solid #d5dbe5 }
    .study-mindmap-child { padding: 5px 7px; border-radius: 7px; background: #fff; color: #536071; font-size: .88em; overflow-wrap: anywhere }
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
          setAvisoExportar(tr('Nota exportada: {0}{1}', guardado.filePath || nombreSugerido, formulaSinEstilos ? '. No se pudo cargar el estilo de las fórmulas; revisa el archivo exportado.' : ''));
          setTimeout(() => setAvisoExportar(''), 5000);
          return;
        } catch (electronError) {
          console.error('Falló la exportación de la nota en Electron.');
          setAvisoExportar(tr('No se pudo guardar el apunte. Vuelve a intentarlo o revisa el espacio y los permisos de la carpeta elegida.'));
          setTimeout(() => setAvisoExportar(''), 7000);
          return;
        }
      }

      // Fallback web: descarga directa del navegador.
      descargarArchivo(contenido, mimeType, nombreArchivoNota(titulo, extension));
      setAvisoExportar(tr('Nota exportada mediante descarga del navegador.{0}', formulaSinEstilos ? tr(' No se pudo cargar el estilo de las fórmulas; revisa el archivo exportado.') : ''));
      setTimeout(() => setAvisoExportar(''), 5000);
    } catch (error) {
      console.error('No se pudo preparar la exportación del apunte.');
      setAvisoExportar(tr('No se pudo preparar la exportación del apunte. Comprueba su contenido y vuelve a intentarlo.'));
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
    flexDirection: 'column',
    overflow: 'visible',
    backgroundColor: 'transparent'
  }}>
    <View accessibilityRole="toolbar" accessibilityLabel={tr('Formato del apunte')} style={{
      flexShrink: 0,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 1,
      paddingVertical: 3,
      zIndex: 30,
      borderBottomWidth: 1,
      borderBottomColor: T.line
    }}>
        {boton(tr('Deshacer'), Undo2, () => ejecutar('undo'))}{boton(tr('Rehacer'), Redo2, () => ejecutar('redo'))}
        <View style={{
          width: 1,
          height: 20,
          backgroundColor: T.line,
          marginHorizontal: 1
        }} />
        {boton(tr('Negrita'), Bold, () => ejecutar('bold'))}{boton(tr('Cursiva'), Italic, () => ejecutar('italic'))}{boton(tr('Subrayado'), Underline, () => ejecutar('underline'))}
        {boton(tr('Encabezado'), Heading2, () => ejecutar('formatBlock', 'h2'))}
        {boton(tr('Tamaño de texto'), Type, () => {
          guardarSeleccion();
          setMenuTamano(v => !v);
        })}
        {menuTamano && <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6
        }}><input type="range" min="8" max="48" step="1" value={tamanoTexto} aria-label={tr('Tamaño de texto en píxeles')} title={tr('Tamaño de texto')} onChange={evento => aplicarTamano(evento.target.value)} onMouseDown={guardarSeleccion} style={{
            width: 76,
            height: 20,
            boxSizing: 'border-box',
            color: T.text,
            background: T.panel2,
            border: `1px solid ${T.line}`,
            borderRadius: 5,
            fontSize: 12
          }} /><Text style={{
            color: T.muted,
            fontSize: 12
          }}>{tamanoTexto}{' ' + tr('px')}</Text></View>}
        {boton(tr('Lista con viñetas'), List, () => ejecutar('insertUnorderedList'))}{boton(tr('Lista numerada'), ListOrdered, () => ejecutar('insertOrderedList'))}
        {boton(tr('Alineación del párrafo'), AlignLeft, () => setMenuAlineacion(true))}
        {botonTexto(tr('Espaciado entre líneas'), espaciadoParrafo, () => setMenuEspaciado(true))}
        <View style={{
          width: 1,
          height: 20,
          backgroundColor: T.line,
          marginHorizontal: 1
        }} />
        {boton(tr('Insertar enlace'), Link2, abrirEnlace)}{boton(tr('Insertar fórmula matemática'), Sigma, abrirDialogoFormula)}{boton(tr('Insertar tabla'), Table2, abrirDialogoTabla)}{boton(tr('Insertar imagen'), ImagePlus, abrirSelectorImagen)}
        <View style={{ position: 'relative' }}>{boton(tr('Colores de texto'), Palette, () => setMenuColoresTexto(actual => !actual))}{menuColoresTexto && <View style={{ position: 'absolute', zIndex: 30, top: 34, left: 0, flexDirection: 'row', flexWrap: 'wrap', width: 156, gap: 5, padding: 8, borderRadius: 9, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, boxShadow: '0 5px 18px #0006' }}>{['#202838', '#B42318', '#C2410C', '#A16207', '#15803D', '#0E7490', '#1D4ED8', '#7E22CE', '#BE185D'].map(color => <Pressable key={color} onPress={() => { aplicarColorTexto(color); setMenuColoresTexto(false); }} accessibilityRole="button" accessibilityLabel={tr('Aplicar color {0}', color)} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: color, borderWidth: color === '#202838' ? 2 : 1, borderColor: T.line }} />)}<Pressable onPress={() => { setMenuColoresTexto(false); abrirSelectorColor(); }} accessibilityRole="button" accessibilityLabel={tr('Elegir color personalizado')} style={{ paddingHorizontal: 7, justifyContent: 'center', borderRadius: 6, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Personalizado…')}</Text></Pressable></View>}</View>
        <input ref={entradaColorRef} type="color" value={colorTexto} onChange={aplicarColorTexto} aria-label={tr('Elegir color del texto')} title={tr('Color del texto')} style={{ display: 'none' }} />
        {boton(tr('Color de la hoja'), PaintBucket, () => setMenuColorHoja(true))}
        {boton(tr('Exportar nota'), FileDown, () => setMenuExportar(v => !v))}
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
          fontSize: 12,
          fontWeight: '700'
        }}>{tr('Imagen')}</Text><Text style={{
          color: T.text,
          fontSize: 12,
          width: 31
        }}>{anchoImagen}%</Text><input type="range" min="10" max="100" value={anchoImagen} aria-label={tr('Cambiar tamaño de imagen')} title={tr('Cambiar tamaño de imagen')} onChange={evento => cambiarAnchoImagen(evento.target.value)} style={{
          width: 120,
          accentColor: T.accent,
          cursor: 'pointer'
        }} /><View style={{
          width: 1,
          height: 20,
          backgroundColor: T.line,
          marginHorizontal: 2
        }} />{[[AlignLeft, 'left', tr('Alinear imagen a la izquierda')], [AlignCenter, 'center', tr('Centrar imagen')], [AlignRight, 'right', tr('Alinear imagen a la derecha')]].map(([Icono, alineacion, etiqueta]) => <Pressable key={alineacion} onMouseEnter={evento => mostrarTooltip(etiqueta, evento)} onMouseLeave={ocultarTooltip} onMouseDown={evento => evento.preventDefault()} onPress={() => alinearImagen(alineacion)} accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} style={{
          width: 28,
          height: 27,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 6,
          backgroundColor: alineacionImagen === alineacion ? T.accent + '28' : 'transparent'
        }}><Icono size={14} color={alineacionImagen === alineacion ? T.accent : T.text} /></Pressable>)}<Pressable onMouseEnter={evento => mostrarTooltip(tr('Eliminar imagen'), evento)} onMouseLeave={ocultarTooltip} onMouseDown={evento => evento.preventDefault()} onPress={() => { if (window.confirm(tr('¿Quitar esta imagen de la nota? Puedes deshacerlo con Deshacer.'))) eliminarImagen(); }} accessibilityRole="button" accessibilityLabel={tr('Eliminar imagen')} title={tr('Eliminar imagen')} style={{
          width: 28,
          height: 27,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 6
        }}><Trash2 size={14} color="#e34d67" /></Pressable></View>}
    {tooltip && <View pointerEvents="none" style={{
        position: 'absolute',
        top: 6,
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
          fontSize: 12,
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
        <div ref={editorRef} contentEditable suppressContentEditableWarning spellCheck role="textbox" aria-label={tr('Editor de apuntes')} onClick={evento => {
            manejarClicFormula(evento);
            const enlace = evento.target.closest?.('a[href]');
            if (enlace && editorRef.current?.contains(enlace) && !window.getSelection()?.toString()) { evento.preventDefault(); const href = enlace.href; try { const destino = new URL(href); if (['http:', 'https:', 'mailto:'].includes(destino.protocol) && (destino.protocol === 'mailto:' || destino.hostname)) setEnlacePendiente(destino.href); } catch { /* El enlace guardado no es válido; permanece editable en la nota. */ } }
            const imagen = evento.target.closest?.('img');
            if (imagen && editorRef.current?.contains(imagen)) seleccionarImagen(imagen);else if (!evento.target.closest?.('.formula-matematica') && imagenActivaRef.current) {
              imagenActivaRef.current.style.outline = '';
              imagenActivaRef.current = null;
              setImagenActiva(false);
            }
          }} onDoubleClick={editarFormula} onPaste={pegarContenidoSeguro} onKeyDown={manejarTeclaEditor} onDragStart={iniciarArrastreFormula} onDragOver={evento => {
            if (formulaArrastradaRef.current) evento.preventDefault();
          }} onDrop={moverFormula} onDragEnd={() => {
            formulaArrastradaRef.current = null;
          }} onInput={programarGuardadoEditor} onBlur={() => guardarContenidoEditor()} style={{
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
          }}>{tr('Empieza a escribir en tu página…')}</Text>}
      </View>
    </ScrollView>
    </View>
    <Modal transparent animationType="fade" visible={menuAlineacion} onRequestClose={() => setMenuAlineacion(false)}>
      <Pressable onPress={() => setMenuAlineacion(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}>
        <Pressable onPress={evento => evento.stopPropagation()} style={{ width: 300, maxWidth: '100%', padding: 16, gap: 8, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
          <Text style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{tr('Alineación del párrafo')}</Text>
          {[['left', tr('Alinear a la izquierda'), 'justifyLeft'], ['center', tr('Centrar'), 'justifyCenter'], ['right', tr('Alinear a la derecha'), 'justifyRight'], ['justify', tr('Justificar'), 'justifyFull']].map(([idOpcion, etiqueta, comando]) => <Pressable key={idOpcion} onPress={() => { ejecutar(comando); setMenuAlineacion(false); }} accessibilityRole="button" style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{etiqueta}</Text></Pressable>)}
        </Pressable>
      </Pressable>
    </Modal>
    <Modal transparent animationType="fade" visible={menuEspaciado} onRequestClose={() => setMenuEspaciado(false)}>
      <Pressable onPress={() => setMenuEspaciado(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}>
        <Pressable onPress={evento => evento.stopPropagation()} style={{ width: 300, maxWidth: '100%', padding: 16, gap: 8, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
          <Text style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>{tr('Espaciado entre líneas')}</Text>
          {[['1.25', tr('Compacto · 1,25')], ['1.5', tr('Normal · 1,5')], ['1.75', tr('Amplio · 1,75')], ['2', tr('Doble · 2')]].map(([valor, etiqueta]) => <Pressable key={valor} onPress={() => { editorRef.current?.focus(); restaurarSeleccion(); aplicarEspaciadoParrafo(valor); setMenuEspaciado(false); }} accessibilityRole="button" accessibilityState={{ selected: espaciadoParrafo === valor }} aria-pressed={espaciadoParrafo === valor} style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: espaciadoParrafo === valor ? '800' : '500' }}>{etiqueta}</Text>{espaciadoParrafo === valor ? <Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Actual')}</Text> : null}</Pressable>)}
        </Pressable>
      </Pressable>
    </Modal>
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
          borderRadius: 14,
          backgroundColor: T.panel,
          borderWidth: 1,
          borderColor: T.line
        }}>
          <View>
            <Text style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>{tr('Color de la hoja')}</Text>
            <Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Elige un tono para esta nota.')}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {COLORES_HOJA.map(color => <Pressable key={color.id} onPress={() => {
              onColorHojaChange?.(color.id);
              setMenuColorHoja(false);
            }} accessibilityRole="button" accessibilityLabel={tr('Color de hoja: {0}', color.nombre)} title={color.nombre} style={{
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
            }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: color.fondo, borderWidth: 1, borderColor: color.borde }} /><Text numberOfLines={1} style={{ color: T.text, fontSize: 12 }}>{color.nombre}</Text></Pressable>)}
          </View>
          <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setMenuColorHoja(false)} style={{ alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cerrar')}</Text></Pressable>
        </Pressable>
      </Pressable>
    </Modal>
    <DialogoTabla {...propsDialogoTabla} />
    <Modal transparent animationType="fade" visible={Boolean(enlacePendiente)} onRequestClose={() => setEnlacePendiente('')}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}>
        <View style={{ width: '100%', maxWidth: 420, padding: 18, gap: 12, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
          <Text style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>{tr('¿Abrir este enlace?')}</Text>
          <Text selectable style={{ color: T.muted, fontSize: 12 }}>{enlacePendiente}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setEnlacePendiente('')} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Cancelar')}</Text></Pressable>
            <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { const href = enlacePendiente; setEnlacePendiente(''); if (!href) return; if (window.electronAPI?.openExternal) void window.electronAPI.openExternal(href); else window.open(href, '_blank', 'noopener,noreferrer'); }} style={{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 8, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Abrir enlace')}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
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
          fontSize: 12
        }}>{avisoExportar}</Text></View></View> : null}
  </View>;
}
export function EditorNotas(props) {
  return <LimiteErroresEditor key={props.notaId} T={props.T}><ContenidoEditorNotas {...props} /></LimiteErroresEditor>;
}
