import { tr } from '../i18n';

// Formas que se insertan como imagen en apuntes y tarjetas. Se dibujan en SVG
// con el color elegido y se convierten a PNG, así viajan en los respaldos.
export const ANCHO_FORMA = 240;
export const ALTO_FORMA = 180;

const texto = (x, y, t) => `<text x="${x}" y="${y}" fill="C" stroke="none" font-family="Arial, sans-serif" font-size="13" text-anchor="middle">${t}</text>`;
const punta = (x1, y1, x2, y2, t = 9) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = d => `${(x2 - t * Math.cos(a + d)).toFixed(1)},${(y2 - t * Math.sin(a + d)).toFixed(1)}`;
  return `<polygon points="${x2},${y2} ${p(0.45)} ${p(-0.45)}" fill="C" stroke="none"/>`;
};
const linea = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
const flecha = (x1, y1, x2, y2) => linea(x1, y1, x2, y2) + punta(x1, y1, x2, y2);
const poligono = puntos => `<polygon points="${puntos}" fill="F"/>`;
const regular = (lados, r = 75, cx = 120, cy = 90) => poligono(Array.from({ length: lados }, (_, i) => {
  const a = -Math.PI / 2 + i * 2 * Math.PI / lados;
  return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
}).join(' '));
const curvaDe = (f, desde, hasta) => `<polyline fill="none" points="${Array.from({ length: 81 }, (_, i) => { const x = desde + (hasta - desde) * i / 80; return `${x.toFixed(1)},${f(x).toFixed(1)}`; }).join(' ')}"/>`;
const ejes = flecha(20, 90, 228, 90) + flecha(120, 170, 120, 10) + texto(225, 107, 'x') + texto(135, 18, 'y');
const rejilla = () => `<g stroke-width="0.6" opacity="0.3">${[40, 60, 80, 100, 140, 160, 180, 200].map(x => linea(x, 20, x, 160)).join('')}${[30, 50, 70, 110, 130, 150].map(y => linea(28, y, 212, y)).join('')}</g>`;

export const CATEGORIAS_FORMA = [
  { id: 'matematicas', nombre: tr('Matemáticas'), formas: [
    ['plano', tr('Plano cartesiano'), rejilla() + ejes + texto(110, 105, '0')],
    ['cuadrante', tr('Primer cuadrante'), flecha(30, 150, 228, 150) + flecha(30, 150, 30, 12) + texto(222, 168, 'x') + texto(18, 20, 'y') + texto(20, 165, '0')],
    ['recta', tr('Recta numérica'), flecha(120, 90, 232, 90) + flecha(120, 90, 8, 90) + [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(n => linea(120 + n * 24, 83, 120 + n * 24, 97) + texto(120 + n * 24, 115, n)).join('')],
    ['parabola', tr('Parábola'), ejes + curvaDe(x => 90 - ((x - 120) ** 2 / 55 - 45), 48, 192)],
    ['seno', tr('Onda seno'), ejes + curvaDe(x => 90 - 50 * Math.sin((x - 120) / 30), 26, 214)],
    ['exponencial', tr('Exponencial'), ejes + curvaDe(x => 90 - Math.exp((x - 120) / 30) * 8, 24, 190)],
    ['unitaria', tr('Circunferencia unitaria'), flecha(30, 90, 214, 90) + flecha(120, 176, 120, 6) + '<circle cx="120" cy="90" r="66" fill="F"/>' + linea(120, 90, 167, 43) + '<path d="M140 90 A20 20 0 0 0 134 76" fill="none"/>' + texto(151, 82, 'θ') + texto(194, 105, '1') + texto(180, 40, '(x, y)')],
    ['rectangulo-triangulo', tr('Triángulo rectángulo'), poligono('45,145 205,145 45,35') + '<path d="M45 131 H59 V145" fill="none"/>' + texto(125, 164, 'a') + texto(32, 95, 'b') + texto(134, 82, 'c')],
    ['triangulo', tr('Triángulo'), poligono('30,145 215,145 150,30') + texto(20, 160, 'A') + texto(226, 160, 'B') + texto(150, 20, 'C')],
    ['radio', tr('Círculo con radio'), '<circle cx="120" cy="90" r="72" fill="F"/>' + linea(120, 90, 192, 90) + '<circle cx="120" cy="90" r="3" fill="C" stroke="none"/>' + texto(156, 82, 'r') + texto(110, 105, 'O')],
    ['angulo', tr('Ángulo'), flecha(40, 145, 215, 145) + flecha(40, 145, 180, 35) + '<path d="M90 145 A50 50 0 0 0 79 114" fill="none"/>' + texto(103, 128, 'θ')],
    ['vectores', tr('Suma de vectores'), flecha(30, 150, 140, 130) + flecha(140, 130, 200, 40) + flecha(30, 150, 200, 40) + texto(92, 156, 'a') + texto(185, 97, 'b') + texto(95, 82, 'a + b')],
    ['venn', tr('Diagrama de Venn'), '<circle cx="92" cy="90" r="62" fill="F"/><circle cx="148" cy="90" r="62" fill="F"/>' + texto(62, 95, 'A') + texto(178, 95, 'B') + texto(120, 95, 'A∩B')],
    ['paralelogramo', tr('Paralelogramo'), poligono('65,45 215,45 175,140 25,140')],
    ['trapecio', tr('Trapecio'), poligono('75,45 165,45 215,140 25,140')],
    ['pentagono', tr('Pentágono'), regular(5)],
    ['hexagono', tr('Hexágono'), regular(6)],
    ['cubo', tr('Cubo'), poligono('55,65 145,65 145,155 55,155') + poligono('55,65 95,30 185,30 145,65') + poligono('145,65 185,30 185,120 145,155')],
    ['cilindro', tr('Cilindro'), '<path d="M60 40 V140 A60 18 0 0 0 180 140 V40" fill="F"/><ellipse cx="120" cy="40" rx="60" ry="18" fill="F"/><path d="M60 140 A60 18 0 0 1 180 140" fill="none" stroke-dasharray="5 4"/>'],
    ['cono', tr('Cono'), '<path d="M55 140 L120 18 L185 140 A65 18 0 0 1 55 140 Z" fill="F"/><path d="M55 140 A65 18 0 0 1 185 140" fill="none" stroke-dasharray="5 4"/>'],
    ['esfera', tr('Esfera'), '<circle cx="120" cy="90" r="72" fill="F"/><path d="M48 90 A72 22 0 0 0 192 90" fill="none"/><path d="M48 90 A72 22 0 0 1 192 90" fill="none" stroke-dasharray="5 4"/>'],
    ['piramide', tr('Pirámide'), poligono('40,135 150,155 120,20') + poligono('150,155 205,115 120,20') + '<path d="M40 135 L95 100 L205 115 M95 100 L120 20" fill="none" stroke-dasharray="5 4"/>']
  ] },
  { id: 'basicas', nombre: tr('Formas básicas'), formas: [
    ['lienzo', tr('Lienzo en blanco'), '<rect x="20" y="20" width="200" height="140" fill="none" stroke-dasharray="6 5"/>' + linea(120, 70, 120, 110) + linea(100, 90, 140, 90)],
    ['rectangulo', tr('Rectángulo'), '<rect x="30" y="40" width="180" height="100" fill="F"/>'],
    ['redondeado', tr('Rectángulo redondeado'), '<rect x="30" y="40" width="180" height="100" rx="22" fill="F"/>'],
    ['cuadrado', tr('Cuadrado'), '<rect x="50" y="20" width="140" height="140" fill="F"/>'],
    ['circulo', tr('Círculo'), '<circle cx="120" cy="90" r="72" fill="F"/>'],
    ['elipse', tr('Elipse'), '<ellipse cx="120" cy="90" rx="95" ry="58" fill="F"/>'],
    ['rombo', tr('Rombo'), poligono('120,15 215,90 120,165 25,90')],
    ['estrella', tr('Estrella'), poligono('120,14 138,68 196,69 150,103 167,159 120,126 73,159 90,103 44,69 102,68')],
    ['bocadillo', tr('Globo de texto'), '<path d="M40 30 H200 Q215 30 215 45 V110 Q215 125 200 125 H110 L68 160 L76 125 H40 Q25 125 25 110 V45 Q25 30 40 30 Z" fill="F"/>'],
    ['linea', tr('Línea'), linea(20, 90, 220, 90)],
    ['flecha', tr('Flecha'), flecha(20, 90, 222, 90)],
    ['flecha-doble', tr('Flecha doble'), flecha(120, 90, 222, 90) + flecha(120, 90, 18, 90)],
    ['flecha-curva', tr('Flecha curva'), '<path d="M30 140 Q115 0 205 120" fill="none"/>' + punta(175, 80, 207, 123, 14)],
    ['flecha-bloque', tr('Flecha gruesa'), poligono('25,68 140,68 140,35 215,90 140,145 140,112 25,112')],
    ['llave', tr('Llave'), '<path d="M150 15 Q115 15 115 45 V70 Q115 90 90 90 Q115 90 115 110 V135 Q115 165 150 165" fill="none"/>'],
    ['visto', tr('Marca de correcto'), '<path d="M45 95 L95 145 L198 40" fill="none" stroke-width="9"/>'],
    ['equis', tr('Marca de error'), '<path d="M60 35 L180 145 M180 35 L60 145" fill="none" stroke-width="9"/>']
  ] }
].map(categoria => ({ ...categoria, formas: categoria.formas.map(([id, nombre, dibujo]) => ({ id, nombre, dibujo })) }));

export const svgDeForma = (forma, { color, relleno = false, fondo = '' } = {}) => {
  const cuerpo = forma.dibujo.replace(/fill="F"/g, relleno ? 'fill="C" fill-opacity="0.18"' : 'fill="none"').replace(/"C"/g, `"${color}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO_FORMA * 2}" height="${ALTO_FORMA * 2}" viewBox="0 0 ${ANCHO_FORMA} ${ALTO_FORMA}">${fondo ? `<rect width="100%" height="100%" fill="${fondo}"/>` : ''}<g stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">${cuerpo}</g></svg>`;
};

export const archivoDeForma = (forma, opciones) => new Promise((resolver, rechazar) => {
  const imagen = new Image();
  imagen.onload = () => {
    const lienzo = document.createElement('canvas');
    lienzo.width = ANCHO_FORMA * 2;
    lienzo.height = ALTO_FORMA * 2;
    lienzo.getContext('2d').drawImage(imagen, 0, 0);
    lienzo.toBlob(blob => blob ? resolver(new File([blob], `${forma.id}.png`, { type: 'image/png' })) : rechazar(new Error('png')), 'image/png');
  };
  imagen.onerror = () => rechazar(new Error('svg'));
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgDeForma(forma, opciones))}`;
});
