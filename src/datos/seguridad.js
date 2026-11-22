// Saneamiento del HTML de las notas. El editor usa contentEditable e innerHTML,
// así que eliminamos etiquetas y atributos capaces de ejecutar código o cargar
// contenido peligroso antes de mostrarlo o de importar datos externos.
const ETIQUETAS_PELIGROSAS = new Set([
  'script', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet',
  'link', 'meta', 'base', 'form', 'input', 'button', 'textarea', 'select',
  'option', 'style', 'template', 'noscript'
]);

const ATRIBUTOS_PELIGROSOS = /^(on|srcdoc$|formaction$|xlink:href$)/i;
const ESQUEMA_PELIGROSO = /^\s*(javascript|vbscript|data:text\/html|data:application\/xhtml)/i;
const DATA_IMAGEN_SEGURA = /^data:image\/(png|jpe?g|gif|webp|bmp|avif);/i;

const urlSegura = (valor, permitirDataImagen) => {
  const limpio = String(valor || '').trim();
  if (!limpio) return true;
  if (ESQUEMA_PELIGROSO.test(limpio)) return false;
  if (/^data:/i.test(limpio)) return permitirDataImagen && DATA_IMAGEN_SEGURA.test(limpio);
  return true;
};

export const sanitizarHtmlNotas = html => {
  if (typeof html !== 'string' || !html) return '';
  if (typeof DOMParser === 'undefined') return html;

  try {
    const documento = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');

    const limpiar = nodo => {
      for (const hijo of Array.from(nodo.children)) {
        const etiqueta = hijo.tagName.toLowerCase();
        if (ETIQUETAS_PELIGROSAS.has(etiqueta)) {
          hijo.remove();
          continue;
        }

        for (const atributo of Array.from(hijo.attributes)) {
          const nombre = atributo.name.toLowerCase();
          if (ATRIBUTOS_PELIGROSOS.test(nombre)) {
            hijo.removeAttribute(atributo.name);
            continue;
          }
          if ((nombre === 'href' || nombre === 'src' || nombre === 'xlink:href')
            && !urlSegura(atributo.value, nombre === 'src')) {
            hijo.removeAttribute(atributo.name);
            continue;
          }
          if (nombre === 'style'
            && /(expression\s*\(|javascript:|url\s*\(\s*['"]?\s*javascript:)/i.test(atributo.value)) {
            hijo.removeAttribute(atributo.name);
          }
        }

        limpiar(hijo);
      }
    };

    limpiar(documento.body);
    return documento.body.innerHTML;
  } catch {
    return '';
  }
};
