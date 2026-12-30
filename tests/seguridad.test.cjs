const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { cargarModulo } = require('./cargarModulo.cjs');
const { limpiarUrlNotas, sanitizarHtmlNotas } = cargarModulo('src/datos/seguridad.js');

function crearDomDePrueba(html) {
  const crearNodo = (tagName, datos = {}) => {
    const atributos = { ...datos };
    const nodo = {
      tagName: tagName.toUpperCase(),
      hijos: [],
      padre: null,
      get attributes() { return Object.entries(atributos).map(([name, value]) => ({ name, value })); },
      get children() { return this.hijos; },
      get childNodes() { return this.hijos; },
      getAttribute(nombre) { return Object.hasOwn(atributos, nombre) ? atributos[nombre] : null; },
      setAttribute(nombre, valor) { atributos[nombre] = String(valor); },
      removeAttribute(nombre) { delete atributos[nombre]; },
      replaceWith(reemplazo) {
        const indice = this.padre.hijos.indexOf(this);
        reemplazo.padre = this.padre;
        this.padre.hijos.splice(indice, 1, reemplazo);
      },
      remove() {
        const indice = this.padre?.hijos.indexOf(this) ?? -1;
        if (indice >= 0) this.padre.hijos.splice(indice, 1);
      },
      set textContent(valor) { this.texto = String(valor); },
      get textContent() { return this.texto || this.hijos.map(hijo => hijo.textContent).join(''); },
      get innerHTML() {
        if (this.tagName === 'BODY') return this.hijos.map(serialize).join('');
        return this.texto || this.hijos.map(serialize).join('');
      }
    };
    return nodo;
  };
  const escaparAtributo = valor => String(valor).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const serialize = nodo => {
    const atributos = nodo.attributes.map(({ name, value }) => ` ${name}="${escaparAtributo(value)}"`).join('');
    const etiqueta = nodo.tagName.toLowerCase();
    return etiqueta === 'img' ? `<img${atributos}>` : `<${etiqueta}${atributos}>${nodo.innerHTML}</${etiqueta}>`;
  };
  const cuerpo = crearNodo('body');
  const imagen = html.match(/<img\b([^>]*)>/i);
  const atributosImagen = {};
  if (imagen) {
    for (const coincidencia of imagen[1].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/g)) atributosImagen[coincidencia[1]] = coincidencia[3];
    const nodoImagen = crearNodo('img', atributosImagen);
    nodoImagen.padre = cuerpo;
    cuerpo.hijos.push(nodoImagen);
  }
  return {
    body: cuerpo,
    createElement: etiqueta => crearNodo(etiqueta)
  };
}

test('el saneador permite URL web en enlaces y bloquea carga web en imágenes', () => {
  const remota = 'https://example.invalid/imagen.png?ref=nota';
  assert.equal(limpiarUrlNotas(remota, 'href'), remota);
  assert.equal(limpiarUrlNotas('mailto:persona@example.invalid', 'href'), 'mailto:persona@example.invalid');
  assert.equal(limpiarUrlNotas(remota, 'src'), '');
  assert.equal(limpiarUrlNotas('//example.invalid/imagen.png', 'src'), '');
  assert.equal(limpiarUrlNotas('http://example.invalid/imagen.png', 'src'), '');
});

test('las imágenes locales de notas siguen disponibles y se validan sus Data URL', () => {
  assert.equal(limpiarUrlNotas('study-on-media:imagen-1', 'src'), 'study-on-media:imagen-1');
  assert.equal(limpiarUrlNotas('blob:https://app.invalid/imagen-1', 'src'), 'blob:https://app.invalid/imagen-1');
  assert.equal(limpiarUrlNotas('data:image/png;base64,AAAA', 'src'), 'data:image/png;base64,AAAA');
  assert.equal(limpiarUrlNotas('data:image/svg+xml;base64,AAAA', 'src'), '');
  assert.equal(limpiarUrlNotas('data:image/png;base64,A===', 'src'), '');
  assert.equal(limpiarUrlNotas('/imagen.png', 'src'), '');
});

test('una imagen remota se vuelve un enlace explícito y no deja ningún src que el navegador pueda solicitar', () => {
  const ParserAnterior = global.DOMParser;
  global.DOMParser = class DOMParserDePrueba {
    parseFromString(html) { return crearDomDePrueba(html); }
  };
  try {
    const salida = sanitizarHtmlNotas('<img src="https://example.invalid/seguimiento.png" alt="Abrir imagen" onerror="alert(1)">');
    assert.match(salida, /^<a href="https:\/\/example\.invalid\/seguimiento\.png"/);
    assert.match(salida, />Abrir imagen<\/a>$/);
    assert.match(salida, /Imagen remota bloqueada para proteger tu privacidad/);
    assert.doesNotMatch(salida, /<img|src=/i);
  } finally {
    if (ParserAnterior === undefined) delete global.DOMParser;
    else global.DOMParser = ParserAnterior;
  }
});

test('pegado, visualización y restauración usan el mismo saneador antes de presentar HTML', () => {
  const editor = fs.readFileSync('src/componentes/EditorNotas.js', 'utf8');
  const inicio = fs.readFileSync('src/pantallas/Inicio.js', 'utf8');
  const codigoSeguridad = fs.readFileSync('src/datos/seguridad.js', 'utf8');
  assert.match(editor, /insertarHtml\(sanitizarHtmlNotas\(htmlDesdeTexto\(texto\)\)\)/);
  assert.match(editor, /caja\.innerHTML = sanitizarHtmlNotas\(html\);/);
  assert.equal(/execCommand\('insertHTML'/.test(editor), false);
  assert.match(editor, /useMemo\(\(\) => sanitizarHtmlNotas\(esHtml \? valor \|\| '' : escaparHtml\(valor \|\| ''\)\)/);
  assert.match(inicio, /sanearContenidoGuardado = async contenidoOriginal => sanitizarHtmlNotas/);
  assert.match(inicio, /sanitizar: sanitizarHtmlNotas/);
  assert.match(codigoSeguridad, /srcImagenRemota[\s\S]{0,900}Imagen remota bloqueada para proteger tu privacidad/);
});

test('la sincronización explica que el JSON queda legible y exige repositorio privado', () => {
  const panel = fs.readFileSync('src/componentes/PanelConfiguracion.js', 'utf8');
  const principal = fs.readFileSync('electron/main.js', 'utf8');
  assert.match(panel, /El JSON del respaldo no se cifra antes de subirlo/);
  assert.match(panel, /El repositorio debe seguir privado/);
  assert.match(panel, /El token sí se guarda cifrado en este equipo/);
  assert.match(principal, /if \(repo\.private !== true\) throw new Error/);
  assert.match(principal, /github:desconectar[\s\S]{0,400}unlink\(ARCHIVO_TOKEN_GITHUB\(\)\)[\s\S]{0,200}unlink\(ARCHIVO_CONFIG_GITHUB\(\)\)/);
  assert.match(principal, /La copia remota permanece en el repositorio/);
});

test('el saneador admite todo el formato que ofrece la barra de apuntes', () => {
  // Hasta la 1.5 se perdían las viñetas, el subrayado y el tachado al reabrir.
  const codigo = fs.readFileSync('src/datos/seguridad.js', 'utf8');
  const lista = nombre => new Set([...codigo.split(`const ${nombre} = new Set([`)[1].split(']')[0].matchAll(/'([^']+)'/g)].map(([, valor]) => valor));
  const etiquetas = lista('ETIQUETAS_PERMITIDAS');
  const estilos = lista('ESTILOS_PERMITIDOS');
  for (const etiqueta of ['p', 'h1', 'h2', 'h3', 'blockquote', 'pre', 'ul', 'ol', 'li', 'hr', 'a', 'table', 'th', 'td', 'img', 'sub', 'sup']) assert.ok(etiquetas.has(etiqueta), etiqueta);
  for (const estilo of ['font-weight', 'font-style', 'text-decoration-line', 'vertical-align', 'font-size', 'color', 'background-color', 'line-height', 'text-align', 'margin-left', 'width', 'float']) assert.ok(estilos.has(estilo), estilo);
});
