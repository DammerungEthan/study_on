// Figuras editables: un fondo (plano, recta o forma del catálogo) y lo que se
// dibuja encima, en coordenadas matemáticas. La imagen del apunte se genera a
// partir de esta descripción, que viaja con ella para poder volver a editarla.
import { CATEGORIAS_FORMA } from './formas';
import { compilarExpresion, MAX_EXPRESION } from './expresion';

export const ANCHO = 480;
export const ALTO = 360;
export const MAX_ELEMENTOS = 60;
export const MAX_VERTICES = 24;
export const MAX_DATOS_FIGURA = 20000;
export const VISTAS = { plano: { x0: -8, x1: 8, y0: -6, y1: 6 }, cuadrante: { x0: -1, x1: 15, y0: -1, y1: 11 }, recta: { x0: -8, x1: 8, y0: -6, y1: 6 } };
export const FORMAS = CATEGORIAS_FORMA.flatMap(categoria => categoria.formas);
const formaDe = base => base.startsWith('forma:') ? FORMAS.find(forma => forma.id === base.slice(6)) : null;
export const tieneEjes = figura => figura.base === 'plano' || figura.base === 'cuadrante';

// Las gráficas del catálogo se abren como planos con la función ya puesta.
const PLANTILLAS = {
  plano: { base: 'plano' }, cuadrante: { base: 'cuadrante' }, recta: { base: 'recta' },
  lienzo: { base: 'vacio' },
  parabola: { base: 'plano', elementos: [{ t: 'funcion', e: 'x^2/2 - 3' }] },
  seno: { base: 'plano', elementos: [{ t: 'funcion', e: '3sen(x)' }] },
  exponencial: { base: 'plano', elementos: [{ t: 'funcion', e: 'exp(x/2)' }] },
  unitaria: { base: 'plano', vista: { x0: -2, x1: 2, y0: -1.5, y1: 1.5 }, elementos: [{ t: 'circulo', x: 0, y: 0, r: 1 }, { t: 'vector', x1: 0, y1: 0, x2: Math.SQRT1_2, y2: Math.SQRT1_2 }, { t: 'punto', x: Math.SQRT1_2, y: Math.SQRT1_2, n: '(cos θ, sen θ)' }] }
};
export const esPlantillaEditable = idForma => Object.hasOwn(PLANTILLAS, idForma);

export const nuevaFigura = (idForma, { color, relleno = false } = {}) => {
  const plantilla = PLANTILLAS[idForma] || { base: `forma:${idForma}` };
  return {
    v: 1, base: plantilla.base, vista: { ...(plantilla.vista || VISTAS[plantilla.base] || VISTAS.plano) }, rejilla: true, color, relleno,
    elementos: (plantilla.elementos || []).map(elemento => ({ ...elemento }))
  };
};

const esColor = valor => /^#[0-9a-f]{6}$/i.test(valor || '');
const numero = valor => typeof valor === 'number' && Number.isFinite(valor) && Math.abs(valor) <= 1e6;
const rotulo = valor => String(valor ?? '').slice(0, 60);
const CAMPOS = { punto: ['x', 'y'], texto: ['x', 'y'], circulo: ['x', 'y', 'r'], segmento: ['x1', 'y1', 'x2', 'y2'], vector: ['x1', 'y1', 'x2', 'y2'], poligono: [], funcion: [] };

const normalizarElemento = e => {
  if (!e || !Object.hasOwn(CAMPOS, e.t) || !CAMPOS[e.t].every(campo => numero(e[campo]))) return null;
  const limpio = { t: e.t };
  CAMPOS[e.t].forEach(campo => { limpio[campo] = e[campo]; });
  if (e.t === 'circulo' && !(limpio.r > 0)) return null;
  if (e.t === 'poligono') {
    if (!Array.isArray(e.p) || e.p.length < 3 || e.p.length > MAX_VERTICES || !e.p.every(q => Array.isArray(q) && numero(q[0]) && numero(q[1]))) return null;
    limpio.p = e.p.map(q => [q[0], q[1]]);
  }
  if (e.t === 'funcion') {
    if (typeof e.e !== 'string' || e.e.length > MAX_EXPRESION) return null;
    limpio.e = e.e;
    if (numero(e.desde) && numero(e.hasta)) { limpio.desde = e.desde; limpio.hasta = e.hasta; }
  }
  if (e.n) limpio.n = rotulo(e.n);
  if (esColor(e.c)) limpio.c = e.c;
  return limpio;
};

// Acepta el texto guardado o el objeto; devuelve null si no es una figura válida.
export const normalizarFigura = entrada => {
  let figura = entrada;
  if (typeof entrada === 'string') {
    if (entrada.length > MAX_DATOS_FIGURA) return null;
    try { figura = JSON.parse(entrada); } catch { return null; }
  }
  if (!figura || figura.v !== 1 || typeof figura.base !== 'string') return null;
  if (!VISTAS[figura.base] && figura.base !== 'vacio' && !formaDe(figura.base)) return null;
  const { x0, x1, y0, y1 } = figura.vista || {};
  if (![x0, x1, y0, y1].every(numero) || !(x1 - x0 >= 0.01) || !(y1 - y0 >= 0.01) || !esColor(figura.color)) return null;
  const salida = {
    v: 1, base: figura.base, vista: { x0, x1, y0, y1 }, rejilla: figura.rejilla !== false, color: figura.color, relleno: figura.relleno === true,
    elementos: (Array.isArray(figura.elementos) ? figura.elementos : []).slice(0, MAX_ELEMENTOS).map(normalizarElemento).filter(Boolean)
  };
  if (figura.ejeX) salida.ejeX = rotulo(figura.ejeX).slice(0, 20);
  if (figura.ejeY) salida.ejeY = rotulo(figura.ejeY).slice(0, 20);
  return salida;
};

export const aPantalla = (vista, x, y) => [(x - vista.x0) / (vista.x1 - vista.x0) * ANCHO, ALTO - (y - vista.y0) / (vista.y1 - vista.y0) * ALTO];
export const aMatematicas = (vista, px, py) => [vista.x0 + px / ANCHO * (vista.x1 - vista.x0), vista.y0 + (ALTO - py) / ALTO * (vista.y1 - vista.y0)];

// Separación de la cuadrícula: 1, 2 o 5 por una potencia de diez.
export const pasoDe = amplitud => {
  const bruto = amplitud / 16;
  const base = 10 ** Math.floor(Math.log10(bruto));
  return base * [1, 2, 5, 10].find(factor => factor * base >= bruto - 1e-9);
};
export const limpiarNumero = valor => Number(Number(valor).toPrecision(10));
export const ajustar = (valor, vista) => { const paso = pasoDe(vista.x1 - vista.x0) / 2; return limpiarNumero(Math.round(valor / paso) * paso); };

export const escalarVista = (vista, factor) => {
  const cx = (vista.x0 + vista.x1) / 2;
  const cy = (vista.y0 + vista.y1) / 2;
  const ancho = Math.max(0.02, Math.min(100000, (vista.x1 - vista.x0) * factor));
  const alto = ancho * (vista.y1 - vista.y0) / (vista.x1 - vista.x0);
  return { x0: limpiarNumero(cx - ancho / 2), x1: limpiarNumero(cx + ancho / 2), y0: limpiarNumero(cy - alto / 2), y1: limpiarNumero(cy + alto / 2) };
};
export const desplazarVista = (vista, dx, dy) => ({ x0: limpiarNumero(vista.x0 + dx), x1: limpiarNumero(vista.x1 + dx), y0: limpiarNumero(vista.y0 + dy), y1: limpiarNumero(vista.y1 + dy) });

// Tramos continuos de la función dentro de la vista (las asíntotas la cortan).
export const tramosDe = (f, vista, desde = vista.x0, hasta = vista.x1, muestras = 600) => {
  const tramos = [];
  let tramo = [];
  const alto = vista.y1 - vista.y0;
  let previa = null;
  const cerrar = () => { if (tramo.length > 1) tramos.push(tramo); tramo = []; };
  for (let i = 0; i <= muestras; i += 1) {
    const x = desde + (hasta - desde) * i / muestras;
    const y = f(x);
    if (!Number.isFinite(y)) { cerrar(); previa = null; continue; }
    const acotada = Math.max(vista.y0 - alto, Math.min(vista.y1 + alto, y));
    if (previa !== null && Math.abs(y - previa) > alto && (y - (vista.y0 + alto / 2)) * (previa - (vista.y0 + alto / 2)) < 0) cerrar();
    tramo.push([x, acotada]);
    previa = y;
  }
  cerrar();
  return tramos;
};

const escapar = texto => String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r1 = valor => Math.round(valor * 10) / 10;
const texto = (x, y, t, color, ancla = 'middle', tamano = 15) => `<text x="${r1(x)}" y="${r1(y)}" fill="${color}" stroke="none" font-family="Arial, sans-serif" font-size="${tamano}" text-anchor="${ancla}">${escapar(t)}</text>`;
const linea = (a, b, color, extra = '') => `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${color}"${extra}/>`;
const punta = (a, b, color, t = 12) => {
  const angulo = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lado = d => `${r1(b[0] - t * Math.cos(angulo + d))},${r1(b[1] - t * Math.sin(angulo + d))}`;
  return `<polygon points="${r1(b[0])},${r1(b[1])} ${lado(0.42)} ${lado(-0.42)}" fill="${color}" stroke="none"/>`;
};
const marcas = (desde, hasta, paso) => {
  const lista = [];
  for (let n = Math.ceil(desde / paso); n * paso <= hasta + paso * 1e-6 && lista.length < 80; n += 1) lista.push(limpiarNumero(n * paso));
  return lista;
};

const fondoDe = figura => {
  const { vista, color } = figura;
  const forma = formaDe(figura.base);
  if (forma) {
    const cuerpo = forma.dibujo.replace(/fill="F"/g, figura.relleno ? 'fill="C" fill-opacity="0.18"' : 'fill="none"').replace(/"C"/g, `"${color}"`);
    return `<g transform="scale(2)" stroke="${color}" stroke-width="2.4" fill="none">${cuerpo}</g>`;
  }
  if (figura.base === 'vacio') return '';
  const paso = pasoDe(vista.x1 - vista.x0);
  const cero = aPantalla(vista, 0, 0);
  const ejeX = Math.max(14, Math.min(ALTO - 22, cero[1]));
  const ejeY = Math.max(24, Math.min(ANCHO - 14, cero[0]));
  const xs = marcas(vista.x0, vista.x1, paso);
  if (figura.base === 'recta') {
    const medio = aPantalla(vista, 0, 0)[1];
    return linea([4, medio], [ANCHO - 4, medio], color, ' stroke-width="2.4"') + punta([0, medio], [ANCHO - 2, medio], color) + punta([ANCHO, medio], [2, medio], color)
      + xs.map(x => { const [px] = aPantalla(vista, x, 0); return px < 14 || px > ANCHO - 14 ? '' : linea([px, medio - 8], [px, medio + 8], color, ' stroke-width="2"') + texto(px, medio + 27, x, color); }).join('');
  }
  const ys = marcas(vista.y0, vista.y1, paso);
  const rejilla = figura.rejilla ? `<g opacity="0.22" stroke-width="1">${xs.map(x => linea(aPantalla(vista, x, vista.y0), aPantalla(vista, x, vista.y1), color)).join('')}${ys.map(y => linea(aPantalla(vista, vista.x0, y), aPantalla(vista, vista.x1, y), color)).join('')}</g>` : '';
  const numeros = xs.filter(x => x !== 0).map(x => { const px = aPantalla(vista, x, 0)[0]; return px < 10 || px > ANCHO - 24 ? '' : linea([px, ejeX - 4], [px, ejeX + 4], color, ' stroke-width="1.4"') + texto(px, ejeX + 18, x, color, 'middle', 13); }).join('')
    + ys.filter(y => y !== 0).map(y => { const py = aPantalla(vista, 0, y)[1]; return py < 24 || py > ALTO - 10 ? '' : linea([ejeY - 4, py], [ejeY + 4, py], color, ' stroke-width="1.4"') + texto(ejeY - 7, py + 4.5, y, color, 'end', 13); }).join('');
  return rejilla + linea([0, ejeX], [ANCHO - 6, ejeX], color, ' stroke-width="2"') + punta([0, ejeX], [ANCHO - 1, ejeX], color) + linea([ejeY, ALTO], [ejeY, 6], color, ' stroke-width="2"') + punta([ejeY, ALTO], [ejeY, 1], color)
    + numeros + texto(ejeY - 7, ejeX + 17, '0', color, 'end', 12) + texto(ANCHO - 6, ejeX - 9, figura.ejeX || 'x', color, 'end') + texto(ejeY + 9, 14, figura.ejeY || 'y', color, 'start');
};

const dibujoDe = (figura, e) => {
  const { vista } = figura;
  const color = e.c || figura.color;
  const p = (x, y) => aPantalla(vista, x, y);
  const relleno = figura.relleno ? ` fill="${color}" fill-opacity="0.18"` : ' fill="none"';
  const etiqueta = (x, y, ancla) => e.n ? texto(x, y, e.n, color, ancla) : '';
  if (e.t === 'punto') { const [x, y] = p(e.x, e.y); return `<circle cx="${r1(x)}" cy="${r1(y)}" r="5" fill="${color}" stroke="none"/>` + etiqueta(x + 8, y - 8, 'start'); }
  if (e.t === 'texto') { const [x, y] = p(e.x, e.y); return etiqueta(x, y + 5); }
  if (e.t === 'circulo') {
    const [x, y] = p(e.x, e.y);
    const rx = e.r / (vista.x1 - vista.x0) * ANCHO;
    const ry = e.r / (vista.y1 - vista.y0) * ALTO;
    return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(rx)}" ry="${r1(ry)}" stroke="${color}"${relleno}/>` + etiqueta(x, y - ry - 8);
  }
  if (e.t === 'segmento' || e.t === 'vector') {
    const a = p(e.x1, e.y1);
    const b = p(e.x2, e.y2);
    const largo = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // El nombre va a un lado de la línea, no encima.
    return linea(a, b, color) + (e.t === 'vector' ? punta(a, b, color) : '') + etiqueta((a[0] + b[0]) / 2 + (b[1] - a[1]) / largo * 14, (a[1] + b[1]) / 2 - (b[0] - a[0]) / largo * 14 + 5);
  }
  if (e.t === 'poligono') {
    const puntos = e.p.map(([x, y]) => p(x, y));
    return `<polygon points="${puntos.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" stroke="${color}"${relleno}/>`
      + etiqueta(puntos.reduce((s, q) => s + q[0], 0) / puntos.length, puntos.reduce((s, q) => s + q[1], 0) / puntos.length + 5);
  }
  let f;
  try { f = compilarExpresion(e.e); } catch { return ''; }
  const trazo = tramo => tramo.map(([x, y]) => p(x, y).map(r1).join(',')).join(' ');
  const area = e.desde === undefined || e.desde === e.hasta ? '' : tramosDe(f, vista, Math.min(e.desde, e.hasta), Math.max(e.desde, e.hasta), 300)
    .map(tramo => `<polygon points="${p(tramo[0][0], 0).map(r1).join(',')} ${trazo(tramo)} ${p(tramo.at(-1)[0], 0).map(r1).join(',')}" fill="${color}" fill-opacity="0.22" stroke="none"/>`).join('');
  const tramos = tramosDe(f, vista);
  const visible = tramos.flat().filter(([x, y]) => y < vista.y1 - (vista.y1 - vista.y0) * 0.08 && y > vista.y0 && x < vista.x1 - (vista.x1 - vista.x0) * 0.08).at(-1);
  return area + tramos.map(tramo => `<polyline points="${trazo(tramo)}" fill="none" stroke="${color}"/>`).join('') + (visible ? etiqueta(p(...visible)[0], p(...visible)[1] - 10) : '');
};

// Puntos que se pueden arrastrar de un elemento.
export const tiradores = e => e.t === 'punto' || e.t === 'texto' ? [[e.x, e.y]]
  : e.t === 'circulo' ? [[e.x, e.y], [e.x + e.r, e.y]]
    : e.t === 'segmento' || e.t === 'vector' ? [[e.x1, e.y1], [e.x2, e.y2]]
      : e.t === 'poligono' ? e.p : [];

export const moverTirador = (e, indice, [x, y]) => {
  if (e.t === 'punto' || e.t === 'texto') return { ...e, x, y };
  if (e.t === 'circulo') return indice ? { ...e, r: limpiarNumero(Math.hypot(x - e.x, y - e.y)) || e.r } : { ...e, x, y };
  if (e.t === 'poligono') return { ...e, p: e.p.map((q, i) => i === indice ? [x, y] : q) };
  return indice ? { ...e, x2: x, y2: y } : { ...e, x1: x, y1: y };
};
export const moverElemento = (e, dx, dy) => {
  const x = v => limpiarNumero(v + dx);
  const y = v => limpiarNumero(v + dy);
  if (e.t === 'funcion') return e;
  if (e.t === 'poligono') return { ...e, p: e.p.map(([a, b]) => [x(a), y(b)]) };
  if (e.t === 'segmento' || e.t === 'vector') return { ...e, x1: x(e.x1), y1: y(e.y1), x2: x(e.x2), y2: y(e.y2) };
  return { ...e, x: x(e.x), y: y(e.y) };
};

const aSegmento = (q, a, b) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy);
};
// Qué hay bajo el puntero (en píxeles del lienzo): el último dibujado gana.
export const elementoEn = (figura, px, py, margen = 10) => {
  const q = [px, py];
  const p = ([x, y]) => aPantalla(figura.vista, x, y);
  for (let i = figura.elementos.length - 1; i >= 0; i -= 1) {
    const e = figura.elementos[i];
    let distancia = Infinity;
    if (e.t === 'punto') distancia = aSegmento(q, p([e.x, e.y]), p([e.x, e.y]));
    else if (e.t === 'texto') { const c = p([e.x, e.y]); distancia = Math.abs(py - c[1]) < 12 && Math.abs(px - c[0]) < Math.max(12, (e.n || '').length * 4.5) ? 0 : Infinity; }
    else if (e.t === 'segmento' || e.t === 'vector') distancia = aSegmento(q, p([e.x1, e.y1]), p([e.x2, e.y2]));
    else if (e.t === 'circulo') { const c = p([e.x, e.y]); distancia = Math.min(Math.abs(Math.hypot(px - c[0], py - c[1]) - e.r / (figura.vista.x1 - figura.vista.x0) * ANCHO), Math.hypot(px - c[0], py - c[1])); }
    else if (e.t === 'poligono') distancia = Math.min(...e.p.map((v, j) => aSegmento(q, p(v), p(e.p[(j + 1) % e.p.length]))));
    else {
      try {
        const [x] = aMatematicas(figura.vista, px, py);
        const y = compilarExpresion(e.e)(x);
        if (Number.isFinite(y)) distancia = Math.abs(p([x, y])[1] - py);
      } catch { /* Expresión a medias: no se puede pulsar. */ }
    }
    if (distancia <= margen) return i;
  }
  return -1;
};

export const svgDeFigura = (figura, { seleccionado = -1, borrador = null, escala = 1, acento = '' } = {}) => {
  const marcasSeleccion = seleccionado >= 0 && figura.elementos[seleccionado]
    ? tiradores(figura.elementos[seleccionado]).map(q => { const [x, y] = aPantalla(figura.vista, ...q); return `<circle cx="${r1(x)}" cy="${r1(y)}" r="7" fill="${acento}" fill-opacity="0.35" stroke="${acento}" stroke-width="2"/>`; }).join('') : '';
  const enCurso = borrador?.length ? `<polyline points="${borrador.map(q => aPantalla(figura.vista, ...q).map(r1).join(',')).join(' ')}" fill="none" stroke="${acento}" stroke-width="2" stroke-dasharray="6 4"/>`
    + borrador.map(q => { const [x, y] = aPantalla(figura.vista, ...q); return `<circle cx="${r1(x)}" cy="${r1(y)}" r="5" fill="${acento}" stroke="none"/>`; }).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO * escala}" height="${ALTO * escala}" viewBox="0 0 ${ANCHO} ${ALTO}"><g stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">${fondoDe(figura)}${figura.elementos.map(e => dibujoDe(figura, e)).join('')}${marcasSeleccion}${enCurso}</g></svg>`;
};

export const datosDeFigura = figura => JSON.stringify(normalizarFigura(figura));

export const archivoDeFigura = (figura, { fondo = '', nombre = 'figura' } = {}) => new Promise((resolver, rechazar) => {
  const imagen = new Image();
  imagen.onload = () => {
    const lienzo = document.createElement('canvas');
    lienzo.width = ANCHO * 2;
    lienzo.height = ALTO * 2;
    const contexto = lienzo.getContext('2d');
    if (fondo) { contexto.fillStyle = fondo; contexto.fillRect(0, 0, lienzo.width, lienzo.height); }
    contexto.drawImage(imagen, 0, 0);
    lienzo.toBlob(blob => blob ? resolver(new File([blob], `${nombre}.png`, { type: 'image/png' })) : rechazar(new Error('png')), 'image/png');
  };
  imagen.onerror = () => rechazar(new Error('svg'));
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDeFigura(figura, { escala: 2 }))}`;
});
