// Lista permitida para contenido editable de apuntes. Las fórmulas usan MathML
// generado por KaTeX; no se aceptan SVG, scripts ni elementos personalizados.
const ETIQUETAS_PERMITIDAS = new Set([
  'a', 'b', 'blockquote', 'br', 'caption', 'code', 'col', 'colgroup', 'dd', 'div',
  'dl', 'dt', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'li',
  'math', 'mfrac', 'mi', 'mn', 'mo', 'mrow', 'msqrt', 'mroot', 'msub', 'msup',
  'msubsup', 'mover', 'munder', 'munderover', 'mtext', 'mspace', 'mstyle', 'mtable',
  'mtr', 'mtd', 'semantics', 'annotation', 'ol', 'p', 'pre', 's', 'small', 'span',
  'strike', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead',
  'tr', 'u'
]);

const ATRIBUTOS_PERMITIDOS = new Set([
  'alt', 'aria-hidden', 'class', 'colspan', 'contenteditable', 'data-latex', 'data-mindmap-json',
  'data-salto-pagina', 'data-study-media', 'draggable', 'encoding', 'height',
  'href', 'mathvariant', 'rel', 'rowspan', 'src', 'start', 'style', 'target',
  'title', 'type', 'width', 'xmlns'
]);

const ESTILOS_PERMITIDOS = new Set([
  'background-color', 'border', 'border-radius', 'color', 'cursor', 'display',
  'float', 'font-size', 'font-style', 'font-weight', 'height', 'margin',
  'margin-bottom', 'margin-left', 'margin-right', 'margin-top', 'max-width',
  'min-width', 'overflow-x', 'padding', 'padding-bottom', 'padding-left',
  'padding-right', 'padding-top', 'text-align', 'text-decoration', 'vertical-align',
  'white-space', 'width'
]);

const ESQUEMA = /^[a-z][a-z\d+.-]*:/i;
const limpiarUrl = (valor, tipo) => {
  const url = String(valor || '').replace(/[\u0000-\u0020\u007f]/g, '').trim();
  if (!url) return '';
  if (tipo === 'src' && /^study-on-media:[\w.-]+$/i.test(url)) return url;
  if (tipo === 'src' && /^data:image\/(png|jpe?g|gif|webp|bmp|avif);base64,/i.test(url)) return url;
  if (tipo === 'src' && /^blob:/i.test(url)) return url;
  if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
  if (ESQUEMA.test(url) || url.startsWith('//')) return '';
  return url;
};

const limpiarEstilo = valor => String(valor || '').split(';').map(declaracion => {
  const separador = declaracion.indexOf(':');
  if (separador < 1) return '';
  const propiedad = declaracion.slice(0, separador).trim().toLowerCase();
  const valorSeguro = declaracion.slice(separador + 1).trim();
  if (!ESTILOS_PERMITIDOS.has(propiedad) || !valorSeguro
    || /(url\s*\(|expression\s*\(|javascript:|vbscript:|@import|behavior\s*:|\\)/i.test(valorSeguro)) return '';
  return `${propiedad}: ${valorSeguro}`;
}).filter(Boolean).join('; ');

export const sanitizarHtmlNotas = html => {
  if (typeof html !== 'string' || !html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, '');

  try {
    const documento = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
    const limpiar = nodo => {
      for (const hijo of Array.from(nodo.children)) {
        const etiqueta = hijo.tagName.toLowerCase();
        if (['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'template', 'noscript'].includes(etiqueta)) {
          hijo.remove();
          continue;
        }
        limpiar(hijo);
        if (!ETIQUETAS_PERMITIDAS.has(etiqueta)) {
          hijo.replaceWith(...Array.from(hijo.childNodes));
          continue;
        }
        for (const atributo of Array.from(hijo.attributes)) {
          const nombre = atributo.name.toLowerCase();
          if (nombre.startsWith('on') || !ATRIBUTOS_PERMITIDOS.has(nombre)) {
            hijo.removeAttribute(atributo.name);
            continue;
          }
          if (nombre === 'style') {
            const estilo = limpiarEstilo(atributo.value);
            if (estilo) hijo.setAttribute('style', estilo);
            else hijo.removeAttribute('style');
          }
          if (nombre === 'href' || nombre === 'src') {
            const url = limpiarUrl(atributo.value, nombre);
            if (url) hijo.setAttribute(nombre, url);
            else hijo.removeAttribute(nombre);
          }
          if (nombre === 'data-study-media' && !/^[\w.-]+$/.test(atributo.value)) hijo.removeAttribute(nombre);
          if (nombre === 'data-latex' && atributo.value.length > 10000) hijo.removeAttribute(nombre);
          if (nombre === 'data-mindmap-json') {
            try {
              const mapa = JSON.parse(decodeURIComponent(atributo.value));
              const valido = atributo.value.length <= 150000
                && mapa?.version === 1
                && typeof mapa.centro === 'string'
                && mapa.centro.length <= 120
                && Array.isArray(mapa.ramas)
                && mapa.ramas.length <= 12
                && mapa.ramas.every(rama => typeof rama?.texto === 'string'
                  && rama.texto.length <= 120
                  && Array.isArray(rama.hijos)
                  && rama.hijos.length <= 6
                  && rama.hijos.every(hijo => typeof hijo?.texto === 'string' && hijo.texto.length <= 120));
              if (!valido) hijo.removeAttribute(nombre);
            } catch {
              hijo.removeAttribute(nombre);
            }
          }
        }
        if (etiqueta === 'a' && hijo.getAttribute('target') === '_blank') hijo.setAttribute('rel', 'noopener noreferrer');
      }
    };
    limpiar(documento.body);
    return documento.body.innerHTML;
  } catch {
    return '';
  }
};
