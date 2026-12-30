// Operaciones sobre el documento de un apunte: bloques, posición del cursor,
// tablas, pegado y búsqueda. Reciben el nodo editable y no guardan estado.
import { dividirFormulas, htmlFormula } from './latexNotas';
import { normalizarLenguaje } from './resaltado';

const BLOQUES = 'p,h1,h2,h3,h4,h5,h6,blockquote,pre,li,td,th,div';
const DE_BLOQUE = /^(P|H[1-6]|BLOCKQUOTE|PRE|LI|UL|OL|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH|DIV|HR|DL|DT|DD)$/;
const esBloque = nodo => nodo?.nodeType === 1 && DE_BLOQUE.test(nodo.tagName);
const FORMULA = '.formula-matematica';

const desdeHtml = html => { const caja = document.createElement('div'); caja.innerHTML = html; return [...caja.childNodes]; };
export const elementoDe = nodo => nodo?.nodeType === 1 ? nodo : nodo?.parentElement || null;
export const cercano = (nodo, selector, raiz) => {
  const hallado = elementoDe(nodo)?.closest(selector);
  return hallado && hallado !== raiz && raiz.contains(hallado) ? hallado : null;
};
export const bloqueDe = (nodo, raiz) => cercano(nodo, BLOQUES, raiz);

export const bloquesSeleccionados = (rango, raiz) => {
  if (rango.collapsed) return [bloqueDe(rango.startContainer, raiz)].filter(Boolean);
  const dentro = [...raiz.querySelectorAll(BLOQUES)].filter(b => {
    if (b.closest(FORMULA) || !rango.intersectsNode(b)) return false;
    // Un elemento de lista con otra lista dentro cuenta solo si se tocó su propio texto.
    if (![...b.children].some(hijo => esBloque(hijo) && !hijo.matches(FORMULA))) return true;
    return [...b.childNodes].some(hijo => (hijo.nodeType === 3 ? hijo.data.trim() : !esBloque(hijo) && hijo.nodeName !== 'BR') && rango.intersectsNode(hijo));
  });
  // Arrastrar hasta el principio de una línea no incluye esa línea.
  const ultimo = dentro.at(-1);
  if (dentro.length > 1 && rango.endOffset === 0 && ultimo.contains(rango.endContainer)) {
    const antes = document.createRange();
    antes.setStart(ultimo, 0);
    antes.setEnd(rango.endContainer, 0);
    if (!antes.toString()) dentro.pop();
  }
  return dentro;
};

// --- Posición del cursor, para poder restaurarla al deshacer ---
const caminoDe = (nodo, raiz) => {
  const camino = [];
  for (let actual = nodo; actual !== raiz; actual = actual.parentNode) {
    if (!actual?.parentNode) return null;
    camino.unshift([...actual.parentNode.childNodes].indexOf(actual));
  }
  return camino;
};
export const guardarCursor = (rango, raiz) => {
  if (!rango || !raiz.contains(rango.startContainer) || !raiz.contains(rango.endContainer)) return null;
  const inicio = caminoDe(rango.startContainer, raiz);
  const fin = caminoDe(rango.endContainer, raiz);
  return inicio && fin ? [inicio, rango.startOffset, fin, rango.endOffset] : null;
};
export const recuperarCursor = (cursor, raiz) => {
  const punto = (camino, posicion) => {
    let nodo = raiz;
    for (const indice of camino) {
      if (!nodo.childNodes.length || nodo.nodeType === 1 && nodo.matches(FORMULA)) break;
      nodo = nodo.childNodes[Math.min(indice, nodo.childNodes.length - 1)];
    }
    return [nodo, Math.min(posicion, nodo.nodeType === 3 ? nodo.length : nodo.childNodes.length)];
  };
  const rango = document.createRange();
  rango.selectNodeContents(raiz);
  rango.collapse(false);
  if (!cursor) return rango;
  try {
    rango.setStart(...punto(cursor[0], cursor[1]));
    rango.setEnd(...punto(cursor[2], cursor[3]));
  } catch { /* La estructura cambió: queda al final. */ }
  return rango;
};

// Ejecuta un cambio de estructura sin perder la selección. `cambios` anota qué
// elemento sustituye a cuál; los nodos de texto se mueven, no se recrean.
export const conservandoSeleccion = (rango, raiz, accion) => {
  const bajar = (nodo, posicion) => {
    while (nodo.nodeType === 1 && nodo.childNodes.length && !nodo.matches(FORMULA)) {
      const hijo = nodo.childNodes[Math.min(posicion, nodo.childNodes.length - 1)];
      const pasado = posicion >= nodo.childNodes.length;
      if (hijo.nodeName === 'BR' || hijo.nodeName === 'IMG' || hijo.nodeType === 1 && hijo.matches(FORMULA)) break;
      nodo = hijo;
      posicion = pasado ? (nodo.nodeType === 3 ? nodo.length : nodo.childNodes.length) : 0;
    }
    return [nodo, posicion];
  };
  const puntos = [bajar(rango.startContainer, rango.startOffset), rango.collapsed ? null : bajar(rango.endContainer, rango.endOffset)];
  const cambios = new Map();
  accion(cambios);
  const resolver = punto => {
    if (!punto) return null;
    let [nodo, posicion] = punto;
    while (cambios.has(nodo)) nodo = cambios.get(nodo);
    return raiz.contains(nodo) ? [nodo, Math.min(posicion, nodo.nodeType === 3 ? nodo.length : nodo.childNodes.length)] : null;
  };
  const nuevo = document.createRange();
  const inicio = resolver(puntos[0]);
  const fin = resolver(puntos[1]);
  if (inicio) nuevo.setStart(...inicio); else nuevo.selectNodeContents(raiz);
  nuevo.collapse(Boolean(inicio));
  if (inicio && fin) nuevo.setEnd(...fin);
  return nuevo;
};

// --- Estilos de párrafo y listas ---
// Se hacen aquí porque las órdenes del navegador meten unos bloques dentro de
// otros (<h2><p>, <p><ul>) y ese documento ya no se puede corregir con la barra.
const vacioConSalto = nodo => { if (!nodo.hasChildNodes()) nodo.append(document.createElement('br')); return nodo; };
const renombrar = (viejo, etiqueta, cambios) => {
  if (viejo.tagName.toLowerCase() === etiqueta) return viejo;
  const nuevo = document.createElement(etiqueta);
  if (viejo.getAttribute('style')) nuevo.setAttribute('style', viejo.getAttribute('style'));
  nuevo.append(...viejo.childNodes);
  viejo.replaceWith(nuevo);
  cambios.set(viejo, nuevo);
  return vacioConSalto(nuevo);
};
// Saca `nodo` de `padre` y parte `padre` en lo de antes y lo de después.
const partir = (padre, nodo) => {
  const resto = padre.cloneNode(false);
  while (nodo.nextSibling) resto.append(nodo.nextSibling);
  padre.after(nodo);
  if (resto.childNodes.length) nodo.after(resto);
  if (!padre.childNodes.length) padre.remove();
};
const esLista = nodo => /^(UL|OL)$/.test(nodo?.tagName);
export const sangrarElemento = (elemento, sentido, cambios = new Map()) => {
  const lista = elemento.parentElement;
  if (sentido > 0) {
    const previo = elemento.previousElementSibling;
    if (!previo) return;
    if (esLista(previo)) { previo.append(elemento); return; }
    let dentro = previo.lastElementChild;
    if (!esLista(dentro)) { dentro = lista.cloneNode(false); previo.append(dentro); }
    dentro.append(elemento);
    return;
  }
  const abuelo = lista.parentElement;
  if (abuelo?.tagName !== 'LI' && !esLista(abuelo)) { sacarDeLista(elemento, cambios); return; }
  if (abuelo.tagName !== 'LI') { partir(lista, elemento); return; }
  if (elemento.nextSibling) {
    let dentro = elemento.lastElementChild;
    if (!esLista(dentro)) { dentro = lista.cloneNode(false); elemento.append(dentro); }
    while (elemento.nextSibling) dentro.append(elemento.nextSibling);
  }
  abuelo.after(elemento);
  if (!lista.childNodes.length) lista.remove();
};
const sacarDeLista = (elemento, cambios) => {
  while (elemento.parentElement.parentElement?.tagName === 'LI' || esLista(elemento.parentElement.parentElement)) sangrarElemento(elemento, -1, cambios);
  partir(elemento.parentElement, elemento);
  const listas = [...elemento.children].filter(esLista);
  listas.reverse().forEach(lista => elemento.after(lista));
  if ([...elemento.children].some(esBloque)) {
    envolverTextoSuelto(elemento);
    const primero = [...elemento.children].find(hijo => /^(P|H[1-6])$/.test(hijo.tagName));
    elemento.replaceWith(...elemento.childNodes);
    return primero;
  }
  return renombrar(elemento, 'p', cambios);
};
// Deja cada bloque como párrafo suelto, fuera de citas, código y listas.
const aParrafos = (bloque, cambios) => {
  if (bloque.tagName === 'LI') return [sacarDeLista(bloque, cambios)];
  if (bloque.tagName === 'BLOCKQUOTE' && [...bloque.children].some(esBloque)) {
    envolverTextoSuelto(bloque);
    const partes = [...bloque.children];
    bloque.replaceWith(...partes);
    return partes.filter(parte => /^(P|H[1-6])$/.test(parte.tagName)).map(parte => vacioConSalto(renombrar(parte, 'p', cambios)));
  }
  if (bloque.matches('td,th') && [...bloque.children].some(esBloque)) {
    envolverTextoSuelto(bloque);
    return [...bloque.children].filter(parte => /^(P|H[1-6])$/.test(parte.tagName)).map(parte => renombrar(parte, 'p', cambios));
  }
  if (bloque.matches('td,th,blockquote')) {
    const parrafo = document.createElement('p');
    parrafo.append(...bloque.childNodes);
    bloque.append(vacioConSalto(parrafo));
    cambios.set(bloque, parrafo);
    bloque = parrafo;
  }
  const cita = bloque.parentElement?.closest('blockquote,pre');
  if (cita && cita === bloque.parentElement) partir(cita, bloque);
  if (bloque.tagName !== 'PRE') return [renombrar(bloque, 'p', cambios)];
  const lineas = [document.createElement('p')];
  const visor = document.createTreeWalker(bloque, NodeFilter.SHOW_TEXT);
  for (let nodo = visor.nextNode(); nodo; nodo = visor.nextNode()) {
    const salto = nodo.data.indexOf('\n');
    if (salto >= 0 && salto < nodo.length - 1) nodo.splitText(salto + 1);
  }
  for (const nodo of [...bloque.childNodes]) {
    lineas.at(-1).append(nodo);
    if (nodo.nodeName !== 'BR' && !nodo.textContent.endsWith('\n')) continue;
    if (nodo.nodeType === 3) nodo.data = nodo.data.slice(0, -1); else if (nodo.nodeName === 'BR') nodo.remove();
    lineas.push(document.createElement('p'));
  }
  if (lineas.length > 1 && !lineas.at(-1).textContent) lineas.pop();
  lineas.forEach(vacioConSalto);
  bloque.replaceWith(...lineas);
  cambios.set(bloque, lineas[0]);
  return lineas;
};
export const aplicarEstiloParrafo = (bloques, etiqueta, cambios) => {
  const parrafos = bloques.filter(bloque => bloque.isConnected && !(etiqueta === 'p' && bloque.tagName === 'LI')).flatMap(bloque => aParrafos(bloque, cambios));
  if (/^h[1-3]$/.test(etiqueta)) { parrafos.forEach(parrafo => renombrar(parrafo, etiqueta, cambios)); return; }
  if (etiqueta !== 'blockquote' && etiqueta !== 'pre') return;
  let grupo = null;
  for (const parrafo of parrafos) {
    if (!grupo || grupo.nextElementSibling !== parrafo) { grupo = document.createElement(etiqueta); parrafo.before(grupo); }
    if (etiqueta === 'blockquote') { grupo.append(parrafo); continue; }
    if (grupo.hasChildNodes()) grupo.append('\n');
    parrafo.querySelectorAll(`${FORMULA}[data-latex]`).forEach(nodo => nodo.replaceWith(`$${nodo.getAttribute('data-latex')}$`));
    parrafo.querySelectorAll('br').forEach(salto => { if (salto.nextSibling) salto.replaceWith('\n'); else salto.remove(); });
    grupo.append(...parrafo.childNodes);
    cambios.set(parrafo, grupo);
    parrafo.remove();
  }
  if (grupo) vacioConSalto(grupo);
};
export const alternarLista = (bloques, etiqueta, cambios) => {
  const mayus = etiqueta.toUpperCase();
  const elementos = bloques.filter(bloque => bloque.tagName === 'LI' || bloque.parentElement?.tagName === 'LI').map(bloque => bloque.closest('li'));
  const listas = new Set(elementos.map(elemento => elemento.parentElement));
  // Una lista de tareas pasa a viñetas o números sin salir de la lista.
  if (elementos.length === bloques.length && elementos.length && [...listas].every(esDeTareas)) {
    listas.forEach(lista => { lista.removeAttribute('data-tareas'); [...lista.children].forEach(hijo => hijo.removeAttribute('data-hecho')); renombrar(lista, etiqueta, cambios); });
    return;
  }
  if (elementos.length === bloques.length && elementos.every(elemento => elemento.parentElement.tagName === mayus)) {
    [...new Set(elementos)].forEach(elemento => sacarDeLista(elemento, cambios));
    return;
  }
  new Set(elementos.map(elemento => elemento.parentElement)).forEach(lista => renombrar(lista, etiqueta, cambios));
  for (const bloque of bloques) {
    if (bloque.closest('li') || cambios.has(bloque)) continue;
    for (const parrafo of aParrafos(bloque, cambios)) {
      let lista = parrafo.previousElementSibling;
      if (lista?.tagName !== mayus || esDeTareas(lista)) { lista = document.createElement(etiqueta); parrafo.before(lista); }
      lista.append(renombrar(parrafo, 'li', cambios));
      if (lista.nextElementSibling?.tagName === mayus && !esDeTareas(lista.nextElementSibling)) { const siguiente = lista.nextElementSibling; lista.append(...siguiente.childNodes); siguiente.remove(); }
    }
  }
};

// --- Listas de tareas ---
const esDeTareas = nodo => nodo?.tagName === 'UL' && nodo.hasAttribute('data-tareas');
export const alternarTareas = (bloques, cambios) => {
  const elementos = bloques.map(bloque => bloque.closest('li'));
  if (elementos.every(elemento => esDeTareas(elemento?.parentElement))) {
    [...new Set(elementos)].forEach(elemento => { elemento.removeAttribute('data-hecho'); sacarDeLista(elemento, cambios); });
    return;
  }
  for (const bloque of bloques) {
    if (!bloque.isConnected || cambios.has(bloque) || esDeTareas(bloque.closest('li')?.parentElement)) continue;
    for (const parrafo of aParrafos(bloque, cambios)) {
      let lista = parrafo.previousElementSibling;
      if (!esDeTareas(lista)) { lista = document.createElement('ul'); lista.setAttribute('data-tareas', 'true'); parrafo.before(lista); }
      lista.append(renombrar(parrafo, 'li', cambios));
      if (esDeTareas(lista.nextElementSibling)) { const siguiente = lista.nextElementSibling; lista.append(...siguiente.childNodes); siguiente.remove(); }
    }
  }
};
export const marcarTarea = elemento => { if (elemento.hasAttribute('data-hecho')) elemento.removeAttribute('data-hecho'); else elemento.setAttribute('data-hecho', 'true'); };

// --- Forma del documento ---
// Un bloque no puede vivir dentro de un párrafo: se parte el párrafo a su alrededor.
export const sacarBloquesDeParrafos = raiz => {
  raiz.querySelectorAll(`p ${FORMULA}:not(.formula-linea),h1 ${FORMULA}:not(.formula-linea),h2 ${FORMULA}:not(.formula-linea),h3 ${FORMULA}:not(.formula-linea),span ${FORMULA}:not(.formula-linea),b ${FORMULA}:not(.formula-linea),strong ${FORMULA}:not(.formula-linea),i ${FORMULA}:not(.formula-linea),em ${FORMULA}:not(.formula-linea),p>hr`).forEach(nodo => {
    while (nodo.parentElement !== raiz && /^(P|H[1-6]|SPAN|B|STRONG|I|EM|U)$/.test(nodo.parentElement.tagName)) {
      const padre = nodo.parentElement;
      const resto = padre.cloneNode(false);
      while (nodo.nextSibling) resto.append(nodo.nextSibling);
      padre.after(nodo);
      if (resto.textContent.trim() || resto.querySelector(`img,${FORMULA}`)) nodo.after(resto);
      if (!padre.textContent.trim() && !padre.querySelector(`img,${FORMULA}`)) padre.remove();
    }
  });
};

// Texto suelto de notas antiguas → párrafos.
export const envolverTextoSuelto = raiz => {
  let parrafo = null;
  for (const nodo of [...raiz.childNodes]) {
    if (esBloque(nodo)) { parrafo = null; continue; }
    if (nodo.nodeType === 3 && !parrafo && !nodo.data.trim()) { nodo.remove(); continue; }
    if (nodo.nodeName === 'BR') {
      if (parrafo) { nodo.remove(); parrafo = null; }
      else { const vacio = document.createElement('p'); nodo.before(vacio); vacio.append(nodo); }
      continue;
    }
    if (!parrafo) { parrafo = document.createElement('p'); nodo.before(parrafo); }
    parrafo.append(nodo);
  }
  // Después de una fórmula, tabla o línea final tiene que poderse seguir escribiendo.
  const ultimo = raiz.lastElementChild;
  if (!ultimo || ultimo.matches(`${FORMULA},table,hr,.study-mindmap`)) {
    const vacio = document.createElement('p');
    vacio.append(document.createElement('br'));
    raiz.append(vacio);
  }
};

// Un extremo de la selección dentro de una fórmula la abarca entera.
const ajustarAFormulas = (rango, raiz) => {
  const inicio = cercano(rango.startContainer, FORMULA, raiz);
  const fin = cercano(rango.endContainer, FORMULA, raiz);
  if (inicio) rango.setStartBefore(inicio);
  if (fin) rango.setEndAfter(fin);
  return rango;
};
const sinContenido = nodo => !nodo.textContent.replace(/\u200b/g, '') && !nodo.querySelector(`img,table,hr,li,${FORMULA}`);
const quitarHuecos = nodo => [...nodo.childNodes].forEach(hijo => { if (hijo.nodeType === 3 && !hijo.data) hijo.remove(); });

// Borra la selección y une el bloque inicial con el final.
export const borrarSeleccion = (rango, raiz) => {
  ajustarAFormulas(rango, raiz);
  if (rango.collapsed) return rango;
  const inicio = bloqueDe(rango.startContainer, raiz);
  const fin = bloqueDe(rango.endContainer, raiz);
  const celdaFinal = cercano(rango.endContainer, 'td,th', raiz);
  const [nodoInicial, posicionInicial] = [rango.startContainer, rango.startOffset];
  rango.deleteContents();
  // Al cruzar bloques, el navegador deja el cursor entre ellos y no en el texto.
  if (raiz.contains(nodoInicial)) {
    rango.setStart(nodoInicial, Math.min(posicionInicial, nodoInicial.nodeType === 3 ? nodoInicial.length : nodoInicial.childNodes.length));
    rango.collapse(true);
  }
  if (inicio && fin && inicio !== fin && raiz.contains(inicio) && raiz.contains(fin) && !fin.contains(inicio) && !inicio.contains(fin) && cercano(inicio, 'td,th', raiz) === celdaFinal && !inicio.matches('td,th') && !fin.matches('td,th')) {
    const padre = fin.parentElement;
    const marca = document.createTextNode('');
    // Lo que sea bloque dentro del final (una lista, una fórmula) no cabe en un párrafo.
    const bloques = [...fin.childNodes].filter(esBloque);
    bloques.forEach(nodo => nodo.remove());
    inicio.append(marca, ...fin.childNodes);
    if (inicio.tagName === 'LI') inicio.append(...bloques); else inicio.after(...bloques);
    fin.remove();
    if (padre !== raiz && padre.matches('ul,ol,blockquote') && !padre.children.length) padre.remove();
    rango.setStart(marca, 0);
    rango.collapse(true);
  }
  raiz.querySelectorAll('ul:empty,ol:empty,blockquote:empty').forEach(nodo => nodo.remove());
  const bloque = bloqueDe(rango.startContainer, raiz);
  if (!raiz.firstElementChild) envolverTextoSuelto(raiz);
  if (bloque && sinContenido(bloque) && !bloque.querySelector('br')) { bloque.replaceChildren(document.createElement('br')); rango.setStart(bloque, 0); rango.collapse(true); }
  return rango;
};

// Inserta html ya saneado en el cursor y devuelve dónde seguir escribiendo.
export const insertarFragmento = (rango, raiz, html) => {
  borrarSeleccion(rango, raiz);
  const caja = document.createElement('div');
  caja.innerHTML = html;
  const contenedor = nodo => nodo.tagName === 'DIV' && !nodo.matches(`${FORMULA},.study-mindmap`);
  for (let hallado = [...caja.children].find(contenedor); hallado; hallado = [...caja.children].find(contenedor)) {
    if ([...hallado.children].some(esBloque)) hallado.replaceWith(...hallado.childNodes); else renombrar(hallado, 'p', new Map());
  }
  sacarBloquesDeParrafos(caja);
  const final = document.createRange();
  const alFinalDe = nodo => { final.selectNodeContents(nodo); final.collapse(false); return final; };
  let nodos = [...caja.childNodes].filter(nodo => nodo.nodeType !== 3 || nodo.data.trim() || ![...caja.children].some(esBloque));
  if (nodos.length === 1 && nodos[0].tagName === 'P') nodos = [...nodos[0].childNodes];
  if (!nodos.length) return rango;
  let bloque = bloqueDe(rango.startContainer, raiz);
  if (!bloque) {
    envolverTextoSuelto(raiz);
    bloque = bloqueDe(rango.startContainer, raiz) || raiz.children[Math.min(rango.startOffset, raiz.children.length - 1)];
    if (!bloque.contains(rango.startContainer)) rango.setStart(bloque.matches(`${FORMULA},table,hr`) ? raiz.lastElementChild : bloque, 0);
    rango.collapse(true);
    bloque = bloqueDe(rango.startContainer, raiz) || raiz.lastElementChild;
  }
  if (!nodos.some(esBloque)) {
    const fragmento = document.createDocumentFragment();
    fragmento.append(...nodos);
    const ultimo = fragmento.lastChild;
    if (sinContenido(bloque)) { bloque.querySelectorAll('br').forEach(salto => salto.remove()); }
    rango.insertNode(fragmento);
    quitarHuecos(bloque);
    if (ultimo.nodeType === 3) final.setStart(ultimo, ultimo.length); else final.setStartAfter(ultimo);
    final.collapse(true);
    return final;
  }
  // Lo suelto entre bloques pasa a párrafos.
  caja.replaceChildren(...nodos);
  envolverTextoSuelto(caja);
  nodos = [...caja.children];
  if (nodos.length > 1 && sinContenido(nodos.at(-1)) && nodos.at(-2).matches(`${FORMULA},table,hr`)) nodos.pop();
  if (bloque.matches('td,th') && [...bloque.children].some(esBloque)) {
    const celda = bloque;
    const directo = rango.startContainer === celda ? celda.childNodes[rango.startOffset] || null : undefined;
    if (directo !== undefined) {
      // Entre dos bloques de la celda: se abre un párrafo justo ahí.
      const nuevo = vacioConSalto(document.createElement('p'));
      celda.insertBefore(nuevo, directo);
      rango.setStart(nuevo, 0);
    } else {
      const punto = [rango.startContainer, rango.startOffset];
      envolverTextoSuelto(celda);
      rango.setStart(...punto);
    }
    rango.collapse(true);
    bloque = bloqueDe(rango.startContainer, raiz);
  } else if (bloque.matches('td,th')) {
    const parrafo = document.createElement('p');
    const cambios = new Map([[bloque, parrafo]]);
    const nuevo = conservandoSeleccion(rango, raiz, mapa => { cambios.forEach((valor, clave) => mapa.set(clave, valor)); parrafo.append(...bloque.childNodes); bloque.append(vacioConSalto(parrafo)); });
    rango = nuevo;
    bloque = parrafo;
  }
  const despues = bloque.cloneNode(false);
  const resto = document.createRange();
  resto.selectNodeContents(bloque);
  resto.setStart(rango.startContainer, rango.startOffset);
  despues.append(resto.extractContents());
  if (bloque.tagName === 'LI') {
    nodos = nodos.flatMap(nodo => /^(UL|OL)$/.test(nodo.tagName) ? [...nodo.children] : [nodo]).map(nodo => {
      if (nodo.tagName === 'LI') return nodo;
      const elemento = document.createElement('li');
      elemento.append(...(/^(P|H[1-6])$/.test(nodo.tagName) ? nodo.childNodes : [nodo]));
      return elemento;
    });
  }
  bloque.after(...nodos, despues);
  [bloque, despues].forEach(nodo => { if (sinContenido(nodo)) nodo.querySelectorAll('br').forEach(salto => salto.remove()); quitarHuecos(nodo); });
  const mismoTipo = nodo => /^(P|LI)$/.test(nodo.tagName);
  let ultimo = nodos.at(-1);
  if (sinContenido(bloque)) bloque.remove();
  else if (mismoTipo(nodos[0]) && !sinContenido(nodos[0])) { bloque.append(...nodos[0].childNodes); nodos[0].remove(); if (ultimo === nodos[0]) ultimo = bloque; }
  if (mismoTipo(ultimo) || esLista(ultimo) || ultimo.matches('h1,h2,h3,h4,h5,h6,blockquote,pre')) {
    const destino = esLista(ultimo) ? ultimo.lastElementChild || ultimo : ultimo;
    const ultimoTexto = destino.lastChild;
    if (!sinContenido(despues) && mismoTipo(ultimo)) { ultimo.append(...despues.childNodes); despues.remove(); }
    else if (sinContenido(despues)) despues.remove();
    if (!ultimoTexto) return alFinalDe(destino);
    if (ultimoTexto.nodeType === 3) final.setStart(ultimoTexto, ultimoTexto.length); else final.setStartAfter(ultimoTexto);
    final.collapse(true);
    return final;
  }
  if (sinContenido(despues) && despues.nextElementSibling && !despues.nextElementSibling.matches(`${FORMULA},table,hr`)) { const siguiente = despues.nextElementSibling; despues.remove(); final.setStart(siguiente, 0); }
  else final.setStart(vacioConSalto(despues), 0);
  final.collapse(true);
  return final;
};

export const estaVacio = raiz => !raiz.querySelector(`img,table,hr,li,${FORMULA}`) && !/[^\s\u200b]/.test(raiz.textContent);

// Copia sin el dibujo de las fórmulas, que es con mucho lo que más pesa.
const copiaLigera = nodo => {
  if (nodo.nodeType !== 1) return nodo.cloneNode(false);
  if (nodo.matches('.formula-matematica[data-latex]')) return desdeHtml(htmlFormula(nodo.getAttribute('data-latex'), !nodo.classList.contains('formula-linea')))[0];
  const copia = nodo.cloneNode(false);
  copia.removeAttribute('data-activa');
  copia.removeAttribute('data-larga');
  if (nodo.matches('hr[data-salto-pagina]')) copia.removeAttribute('style');
  if (copia.getAttribute('style') === '') copia.removeAttribute('style');
  if (nodo.tagName === 'IMG' && nodo.hasAttribute('data-study-media')) copia.setAttribute('src', `study-on-media:${nodo.getAttribute('data-study-media')}`);
  if (nodo.matches('.study-mindmap')) copia.removeAttribute('contenteditable');
  for (const hijo of nodo.childNodes) copia.append(copiaLigera(hijo));
  // Al leer HTML, un salto justo después de <pre> se ignora: se guarda como <br>.
  if (nodo.tagName === 'PRE' && copia.textContent.startsWith('\n')) {
    const texto = document.createTreeWalker(copia, NodeFilter.SHOW_TEXT);
    let primero = texto.nextNode();
    while (primero && !primero.data) primero = texto.nextNode();
    if (primero && !copia.querySelector('br')) { primero.deleteData(0, 1); copia.prepend(document.createElement('br')); }
  }
  return copia;
};
export const serializarNota = raiz => {
  const copia = document.createElement('div');
  for (const hijo of raiz.childNodes) copia.append(copiaLigera(hijo));
  return copia.innerHTML;
};
// Vuelve a un estado guardado tocando solo los bloques que cambian.
export const montarNota = (raiz, html) => {
  const caja = document.createElement('div');
  caja.innerHTML = html;
  const nuevos = [...caja.childNodes];
  const actuales = [...raiz.childNodes];
  const iguales = (a, b) => serializarNota({ childNodes: [a] }) === serializarNota({ childNodes: [b] });
  let inicio = 0;
  while (inicio < nuevos.length && inicio < actuales.length && iguales(nuevos[inicio], actuales[inicio])) inicio += 1;
  let fin = 0;
  while (fin < nuevos.length - inicio && fin < actuales.length - inicio && iguales(nuevos.at(-1 - fin), actuales.at(-1 - fin))) fin += 1;
  const siguiente = actuales[actuales.length - fin] || null;
  actuales.slice(inicio, actuales.length - fin).forEach(nodo => nodo.remove());
  const fragmento = document.createDocumentFragment();
  fragmento.append(...nuevos.slice(inicio, nuevos.length - fin));
  raiz.insertBefore(fragmento, siguiente);
};

export const contarPalabras = raiz => {
  let total = 0;
  const visor = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, nodo => nodo.parentElement.closest(FORMULA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (visor.nextNode()) total += (visor.currentNode.data.match(/[\p{L}\p{N}]+(?:['’.,-][\p{L}\p{N}]+)*/gu) || []).length;
  return total;
};

// --- Fórmulas ---

// Convierte en fórmulas el LaTeX que haya escrito como texto. Devuelve cuántas.
export const convertirLatex = raiz => {
  let total = 0;
  const cambiar = (nodo, latex, bloque) => { nodo.replaceWith(...desdeHtml(htmlFormula(latex, bloque))); total += 1; };
  // Fórmulas ya dibujadas por otra página (KaTeX, Wikipedia…): traen el LaTeX dentro.
  raiz.querySelectorAll('annotation[encoding="application/x-tex"]').forEach(nota => {
    const propia = nota.closest(FORMULA);
    if (propia) return;
    const exterior = nota.closest('.katex-display') || nota.closest('.mwe-math-element') || nota.closest('.katex') || nota.closest('math');
    if (exterior && raiz.contains(exterior)) cambiar(exterior, nota.textContent.trim().replace(/^\{\\displaystyle\s([\s\S]*)\}$/, '$1'), exterior.matches('.katex-display') || Boolean(exterior.querySelector('math[display="block"]')));
  });
  // Delimitadores en párrafos separados: «$$», fórmula, «$$».
  for (const [abre, cierra] of [['$$', '$$'], ['\\[', '\\]']]) {
    for (const primero of [...raiz.querySelectorAll('p,div')]) {
      if (!raiz.contains(primero) || primero.closest(`${FORMULA},pre,code`) || primero.textContent.trim() !== abre) continue;
      const medio = [];
      let actual = primero.nextElementSibling;
      while (actual && medio.length < 40 && actual.textContent.trim() !== cierra) { medio.push(actual); actual = actual.nextElementSibling; }
      const latex = medio.map(nodo => nodo.textContent).join('\n').trim();
      if (!actual || actual.textContent.trim() !== cierra || !latex) continue;
      [...medio, actual].forEach(nodo => nodo.remove());
      cambiar(primero, latex, true);
    }
  }
  const hayLatex = texto => /\$|\\[[(]|\\begin\{/.test(texto);
  // Fórmulas partidas en varias líneas dentro del mismo párrafo.
  for (const bloque of [raiz, ...raiz.querySelectorAll(BLOQUES)]) {
    if (!bloque.querySelector(':scope > br') || bloque.closest(`${FORMULA},pre`) || [...bloque.childNodes].some(hijo => hijo.nodeType !== 3 && hijo.nodeName !== 'BR')) continue;
    const texto = [...bloque.childNodes].map(hijo => hijo.nodeType === 3 ? hijo.data : '\n').join('');
    if (!hayLatex(texto) || !dividirFormulas(texto).some(parte => parte.tipo === 'formula' && parte.valor.includes('\n'))) continue;
    bloque.replaceChildren(document.createTextNode(texto));
  }
  const textos = [];
  const visor = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, nodo => nodo.parentElement.closest(`${FORMULA},pre,code`) || !hayLatex(nodo.data) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (visor.nextNode()) textos.push(visor.currentNode);
  for (const nodo of textos) {
    const partes = dividirFormulas(nodo.data);
    if (!partes.some(parte => parte.tipo === 'formula')) continue;
    nodo.replaceWith(...partes.flatMap(parte => {
      if (parte.tipo === 'formula') { total += 1; return desdeHtml(htmlFormula(parte.valor, parte.bloque)); }
      const lineas = (parte.tipo === 'codigo' ? `\`${parte.valor}\`` : parte.valor).split('\n');
      return lineas.flatMap((linea, i) => i ? [document.createElement('br'), document.createTextNode(linea)] : [document.createTextNode(linea)]);
    }));
  }
  if (total) sacarBloquesDeParrafos(raiz);
  return total;
};

// Lo copiado de otra app conserva la estructura, no su maquetación:
// un texto negro o un fondo ajeno sería ilegible en una hoja oscura.
const ESTILOS_AJENOS = ['color', 'background-color', 'line-height', 'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'width', 'min-width', 'max-width', 'height', 'white-space', 'display', 'cursor', 'float', 'border', 'border-radius', 'font-size', 'overflow-x'];
export const limpiarPegado = (caja, propio) => {
  if (!propio) {
    // El código de una web llega envuelto en spans: queda solo su texto y el lenguaje.
    caja.querySelectorAll('pre').forEach(pre => {
      const marca = [pre, ...pre.querySelectorAll('code')].map(nodo => /(?:language|lang)-([\w#+-]+)/.exec(nodo.getAttribute('class') || '')?.[1]).find(Boolean);
      const lenguaje = normalizarLenguaje(marca);
      pre.querySelectorAll('br').forEach(salto => salto.replaceWith('\n'));
      pre.textContent = pre.textContent.replace(/\n$/, '');
      if (lenguaje) pre.setAttribute('data-lenguaje', lenguaje);
    });
    const textos = [];
    const visor = document.createTreeWalker(caja, NodeFilter.SHOW_TEXT);
    while (visor.nextNode()) textos.push(visor.currentNode);
    textos.forEach(nodo => {
      if (nodo.parentElement.closest(`pre,${FORMULA},annotation`)) return;
      nodo.data = nodo.data.replace(/[ \t\r\n]+/g, ' ');
      if (nodo.data === ' ' && (esBloque(nodo.previousSibling) || esBloque(nodo.nextSibling) || !nodo.previousSibling && esBloque(nodo.parentElement))) nodo.remove();
    });
    caja.querySelectorAll('[style]').forEach(nodo => {
      ESTILOS_AJENOS.forEach(propiedad => nodo.style.removeProperty(propiedad));
      if (!nodo.getAttribute('style')) nodo.removeAttribute('style');
    });
    // Google Docs envuelve todo en una negrita que no lo es.
    caja.querySelectorAll('b[style*="font-weight: normal"],b[style*="font-weight:normal"]').forEach(nodo => nodo.replaceWith(...nodo.childNodes));
    caja.querySelectorAll('[class]').forEach(nodo => { if (!nodo.closest(`${FORMULA},.study-mindmap,.katex,.katex-display,.mwe-math-element`)) nodo.removeAttribute('class'); });
  }
  convertirLatex(caja);
  caja.querySelectorAll('span:not([style]):not([class])').forEach(nodo => { if (!nodo.closest(FORMULA)) nodo.replaceWith(...nodo.childNodes); });
  return caja;
};

// Fórmulas como $LaTeX$ para copiar y para crear tarjetas.
export const textoConFormulas = fragmento => {
  const caja = document.createElement('div');
  caja.append(fragmento.cloneNode(true));
  caja.querySelectorAll(FORMULA).forEach(nodo => {
    const marca = nodo.classList.contains('formula-linea') ? '$' : '$$';
    nodo.replaceWith(`${marca}${nodo.getAttribute('data-latex') || ''}${marca}${marca === '$$' ? '\n' : ''}`);
  });
  caja.querySelectorAll('li').forEach(elemento => {
    const lista = elemento.parentElement;
    let nivel = 0;
    for (let padre = lista?.parentElement; padre; padre = padre.parentElement) if (padre.tagName === 'LI') nivel += 1;
    const tarea = lista?.hasAttribute('data-tareas') ? (elemento.hasAttribute('data-hecho') ? '[x]' : '[ ]') : '';
    elemento.prepend(`${nivel ? '\n' : ''}${'  '.repeat(nivel)}${tarea || (lista?.tagName === 'OL' ? `${[...lista.children].indexOf(elemento) + 1}.` : '•')} `);
  });
  caja.querySelectorAll('td,th').forEach(celda => celda.append('\t'));
  caja.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6,tr,pre,blockquote').forEach(bloque => bloque.nodeName === 'BR' ? bloque.replaceWith('\n') : bloque.append('\n'));
  return caja.textContent.replace(/[ \t]*\n/g, '\n').replace(/\n+(?=[ ]*(?:•|\d+\.) )/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
};

// --- Tablas ---
const nuevaCelda = modelo => { const celda = document.createElement(modelo?.tagName === 'TH' ? 'th' : 'td'); celda.append(document.createElement('br')); return celda; };
// Devuelve la celda donde debe quedar el cursor, o null si la tabla desapareció.
export const operarTabla = (celda, orden) => {
  const fila = celda.closest('tr');
  const tabla = celda.closest('table');
  const filas = [...tabla.rows];
  const columna = celda.cellIndex;
  if (orden === 'filaArriba' || orden === 'filaAbajo') {
    const nueva = document.createElement('tr');
    [...fila.cells].forEach(() => nueva.append(nuevaCelda()));
    if (orden === 'filaArriba') fila.before(nueva); else fila.after(nueva);
    return nueva.cells[columna];
  }
  if (orden === 'columnaIzquierda' || orden === 'columnaDerecha') {
    filas.forEach(f => {
      const modelo = f.cells[Math.min(columna, f.cells.length - 1)];
      const nueva = nuevaCelda(modelo);
      if (!modelo) f.append(nueva); else if (orden === 'columnaIzquierda') modelo.before(nueva); else modelo.after(nueva);
    });
    return fila.cells[orden === 'columnaIzquierda' ? columna : columna + 1];
  }
  if (orden === 'quitarFila' && filas.length > 1) {
    const vecina = filas[filas.indexOf(fila) + 1] || filas[filas.indexOf(fila) - 1];
    fila.remove();
    return vecina.cells[Math.min(columna, vecina.cells.length - 1)];
  }
  if (orden === 'quitarColumna' && fila.cells.length > 1) {
    filas.forEach(f => f.cells[columna]?.remove());
    return fila.cells[Math.min(columna, fila.cells.length - 1)];
  }
  if (orden === 'encabezado') {
    const poner = filas[0].cells[0]?.tagName !== 'TH';
    let destino = celda;
    [...filas[0].cells].forEach(c => {
      const otra = document.createElement(poner ? 'th' : 'td');
      for (const atributo of c.attributes) otra.setAttribute(atributo.name, atributo.value);
      otra.append(...c.childNodes);
      c.replaceWith(otra);
      if (c === celda) destino = otra;
    });
    return destino;
  }
  tabla.remove();
  return null;
};
export const celdaVecina = (celda, sentido) => {
  const celdas = [...celda.closest('table').querySelectorAll('td,th')];
  return celdas[celdas.indexOf(celda) + sentido] || null;
};

// --- Buscar ---
const base = letra => letra.normalize('NFD')[0].toLowerCase()[0] || letra;
const plano = texto => Array.from({ length: texto.length }, (_, i) => base(texto[i])).join('');
export const buscarEnNota = (raiz, consulta) => {
  const buscado = plano(consulta);
  if (!buscado) return [];
  const grupos = [];
  const visor = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, nodo => nodo.parentElement.closest(FORMULA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (visor.nextNode()) {
    const nodo = visor.currentNode;
    const bloque = bloqueDe(nodo, raiz) || raiz;
    if (grupos.at(-1)?.bloque !== bloque) grupos.push({ bloque, nodos: [], texto: '' });
    const grupo = grupos.at(-1);
    grupo.nodos.push([nodo, grupo.texto.length]);
    grupo.texto += plano(nodo.data);
  }
  const rangos = [];
  for (const { nodos, texto } of grupos) {
    for (let i = texto.indexOf(buscado); i >= 0 && rangos.length < 1000; i = texto.indexOf(buscado, i + buscado.length)) {
      const punto = (posicion, final) => { const [nodo, inicio] = nodos.findLast(([, desde]) => final ? desde < posicion : desde <= posicion); return [nodo, posicion - inicio]; };
      const rango = document.createRange();
      rango.setStart(...punto(i, false));
      rango.setEnd(...punto(i + buscado.length, true));
      rangos.push(rango);
    }
  }
  return rangos;
};
