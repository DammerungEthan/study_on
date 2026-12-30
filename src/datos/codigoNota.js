// Bloques de código del apunte: su texto, la posición del cursor y el color.
import { tokensDeCodigo } from './resaltado';

const TIPOS = ['comentario', 'cadena', 'numero', 'palabra', 'funcion'];
export const SANGRIA = '  ';

// Trozos de texto del bloque en orden; un <br> cuenta como un salto.
const piezasDe = pre => {
  const piezas = [];
  let texto = '';
  const recorrer = nodo => {
    for (const hijo of nodo.childNodes) {
      if (hijo.nodeType === 3) { piezas.push({ nodo: hijo, desde: texto.length, largo: hijo.length }); texto += hijo.data; }
      else if (hijo.nodeName === 'BR') { piezas.push({ nodo: hijo, desde: texto.length, largo: 1 }); texto += '\n'; }
      else recorrer(hijo);
    }
  };
  recorrer(pre);
  return { piezas, texto };
};
export const textoDePre = pre => piezasDe(pre).texto;

export const posicionEn = (pre, contenedor, offset) => {
  const hasta = document.createRange();
  hasta.setStart(pre, 0);
  hasta.setEnd(contenedor, offset);
  const caja = document.createElement('div');
  caja.append(hasta.cloneContents());
  return textoDePre(caja).length;
};
const puntoEn = (pre, piezas, posicion) => {
  for (const pieza of piezas) {
    if (posicion > pieza.desde + pieza.largo) continue;
    if (pieza.nodo.nodeType === 3) return [pieza.nodo, Math.max(0, posicion - pieza.desde)];
    const indice = [...pieza.nodo.parentNode.childNodes].indexOf(pieza.nodo);
    return [pieza.nodo.parentNode, indice + (posicion > pieza.desde ? 1 : 0)];
  }
  return [pre, pre.childNodes.length];
};
export const rangoEnCodigo = (pre, inicio, fin = inicio) => {
  const { piezas } = piezasDe(pre);
  const rango = document.createRange();
  rango.setStart(...puntoEn(pre, piezas, inicio));
  rango.setEnd(...puntoEn(pre, piezas, fin));
  return rango;
};
// Sustituye el contenido y devuelve dónde dejar la selección.
export const escribirCodigo = (pre, texto, inicio, fin = inicio) => {
  // El último salto de un bloque no se dibuja: con el cursor ahí hacen falta dos.
  pre.textContent = texto.endsWith('\n') && fin === texto.length ? `${texto}\n` : texto;
  if (!pre.textContent) pre.append(document.createElement('br'));
  return rangoEnCodigo(pre, inicio, fin);
};

const inicioDeLinea = (texto, posicion) => texto.lastIndexOf('\n', posicion - 1) + 1;
// Tabulador: mete o saca sangría a las líneas elegidas.
export const tabular = (texto, inicio, fin, sentido) => {
  if (sentido > 0 && inicio === fin) return { texto: texto.slice(0, inicio) + SANGRIA + texto.slice(fin), inicio: inicio + 2, fin: inicio + 2 };
  const desde = inicioDeLinea(texto, inicio);
  let primero = 0;
  let total = 0;
  const lineas = texto.slice(desde, fin).split('\n').map((linea, i) => {
    const quitar = sentido > 0 ? 0 : /^( {1,2}|\t)?/.exec(linea)[0].length;
    const cambio = sentido > 0 ? SANGRIA.length : -quitar;
    if (!i) primero = cambio;
    total += cambio;
    return sentido > 0 ? SANGRIA + linea : linea.slice(quitar);
  });
  const nuevoInicio = Math.max(desde, inicio + primero);
  return { texto: texto.slice(0, desde) + lineas.join('\n') + texto.slice(fin), inicio: nuevoInicio, fin: Math.max(nuevoInicio, fin + total) };
};
// Intro: la línea nueva conserva la sangría y la aumenta tras abrir un bloque.
export const nuevaLinea = (texto, inicio, fin, lenguaje) => {
  const linea = texto.slice(inicioDeLinea(texto, inicio), inicio);
  let sangria = /^[ \t]*/.exec(linea)[0];
  if (/[{([]\s*$/.test(linea) || lenguaje === 'python' && /:\s*$/.test(linea)) sangria += SANGRIA;
  const salto = `\n${sangria}`;
  return { texto: texto.slice(0, inicio) + salto + texto.slice(fin), inicio: inicio + salto.length, fin: inicio + salto.length };
};

// «}» en una línea solo con sangría retrocede un nivel.
export const cerrarBloque = (texto, posicion) => {
  const desde = inicioDeLinea(texto, posicion - 1);
  const antes = texto.slice(desde, posicion - 1);
  if (!/^[ \t]+$/.test(antes)) return null;
  const quitar = /( {1,2}|\t)$/.exec(antes)[0].length;
  return { texto: texto.slice(0, posicion - 1 - quitar) + texto.slice(posicion - 1), inicio: posicion - quitar, fin: posicion - quitar };
};

export const resaltarCodigos = raiz => {
  if (typeof CSS === 'undefined' || !CSS.highlights) return;
  const grupos = Object.fromEntries(TIPOS.map(tipo => [tipo, []]));
  raiz?.querySelectorAll('pre[data-lenguaje]').forEach(pre => {
    const { piezas, texto } = piezasDe(pre);
    for (const token of tokensDeCodigo(texto, pre.getAttribute('data-lenguaje'))) {
      const rango = document.createRange();
      rango.setStart(...puntoDentro(pre, piezas, token.inicio));
      rango.setEnd(...puntoEn(pre, piezas, token.fin));
      grupos[token.tipo].push(rango);
    }
  });
  TIPOS.forEach(tipo => {
    if (grupos[tipo].length) CSS.highlights.set(`study-codigo-${tipo}`, new Highlight(...grupos[tipo]));
    else CSS.highlights.delete(`study-codigo-${tipo}`);
  });
};
// Para empezar un color se prefiere el trozo siguiente al final del anterior.
const puntoDentro = (pre, piezas, posicion) => {
  const pieza = piezas.find(p => p.nodo.nodeType === 3 && posicion >= p.desde && posicion < p.desde + p.largo);
  return pieza ? [pieza.nodo, posicion - pieza.desde] : puntoEn(pre, piezas, posicion);
};
export const quitarResaltado = () => TIPOS.forEach(tipo => globalThis.CSS?.highlights?.delete(`study-codigo-${tipo}`));

// El PDF no tiene resaltados del navegador: se envuelve cada trozo.
export const colorearParaImprimir = raiz => raiz.querySelectorAll('pre[data-lenguaje]').forEach(pre => {
  const texto = textoDePre(pre);
  let previo = 0;
  const partes = [];
  for (const token of tokensDeCodigo(texto, pre.getAttribute('data-lenguaje'))) {
    const span = document.createElement('span');
    span.className = `codigo-${token.tipo}`;
    span.textContent = texto.slice(token.inicio, token.fin);
    partes.push(texto.slice(previo, token.inicio), span);
    previo = token.fin;
  }
  pre.replaceChildren(...partes, texto.slice(previo));
});
