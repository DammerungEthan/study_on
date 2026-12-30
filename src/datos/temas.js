// Las paletas se generan con una sola receta en CIELAB (L*, croma, tono). L* es
// la claridad percibida: al fijarla por función, todos los temas tienen la misma
// jerarquía y el mismo contraste, y solo cambia el tono.
//
// Criterios: WCAG 2.2 1.4.3 (texto 4,5:1) y 1.4.11 (elementos gráficos 3:1);
// mapa de calor de un solo tono y claridad siempre creciente o decreciente
// (Crameri et al., 2020), que se sigue leyendo con daltonismo. No se atribuye a
// ningún color un efecto sobre la concentración o la memoria.

export const CLARIDAD = {
  oscuro: { bg: 6, input: 8, panel: 10, panel2: 15, line: 25, muted: 73, text: 95, accent: 49, danger: 49, accent2: 63, orange: 66, pink: 63, heatmap: [18, 33, 49, 66, 84] },
  claro: { bg: 93, input: 99, panel: 98, panel2: 89, line: 71, muted: 40, text: 17, accent: 42, danger: 42, accent2: 42, orange: 44, pink: 42, heatmap: [91, 77, 62, 46, 30] }
};

const linealAsRgb = valor => {
  const canal = valor <= 0.0031308 ? 12.92 * valor : 1.055 * valor ** (1 / 2.4) - 0.055;
  return Math.round(Math.max(0, Math.min(1, canal)) * 255);
};

const labARgbLineal = (l, a, b) => {
  const fy = (l + 16) / 116;
  const inverso = t => t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29);
  const x = 0.95047 * inverso(fy + a / 500);
  const y = inverso(fy);
  const z = 1.08883 * inverso(fy - b / 200);
  return [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.2040 * y + 1.0570 * z];
};

// Si el color no existe en pantalla se baja el croma, nunca la claridad.
export const colorLch = (l, croma, tono) => {
  const radianes = tono * Math.PI / 180;
  let c = croma;
  let rgb = labARgbLineal(l, c * Math.cos(radianes), c * Math.sin(radianes));
  while (c > 0 && rgb.some(v => v < -0.0005 || v > 1.0005)) {
    c = Math.max(0, c - 0.5);
    rgb = labARgbLineal(l, c * Math.cos(radianes), c * Math.sin(radianes));
  }
  return `#${rgb.map(v => linealAsRgb(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
};

// modo, [tono y croma de las superficies], [tono y croma del acento]
const SEMILLAS = {
  'Violeta nocturno': ['oscuro', [290, 8], [305, 55]],
  'Lavanda': ['claro', [300, 5], [305, 52]],
  'Océano profundo': ['oscuro', [215, 14], [208, 34]],
  'Bosque': ['oscuro', [155, 13], [153, 46]],
  'Atardecer': ['oscuro', [22, 11], [30, 52]],
  'Azul hielo': ['claro', [232, 8], [243, 40]],
  'Rosa cuarzo': ['claro', [0, 6], [355, 44]],
  'Menta': ['claro', [160, 6], [165, 36]],
  'Grafito': ['oscuro', [265, 0], [265, 7]],
  'Citrus': ['claro', [105, 8], [112, 40]],
  'Medianoche azul': ['oscuro', [280, 20], [278, 52]],
  'Pizarra azul': ['oscuro', [252, 8], [252, 30]],
  'Bosque apagado': ['oscuro', [125, 6], [122, 26]],
  'Ciruela nocturna': ['oscuro', [345, 13], [342, 44]],
  'Arena nocturna': ['oscuro', [72, 11], [66, 40]],
  'Arcilla': ['claro', [65, 6], [48, 42]],
  'Pizarra de luna': ['oscuro', [262, 9], [98, 32]],
  'Tinta y papel': ['claro', [85, 5], [285, 62]]
};

// El segundo color es verde azulado salvo en los temas verdes, donde sería igual
// al acento. Peligro, aviso y rosa tienen el mismo tono en todos.
const tonoSecundario = acento => Math.abs(acento - 172) <= 45 ? 255 : 172;

export const crearPaleta = (modo, [tonoBase, cromaBase], [tonoAcento, cromaAcento]) => {
  const L = CLARIDAD[modo];
  const superficie = (nombre, factor = 1) => colorLch(L[nombre], cromaBase * factor, tonoBase);
  const picos = modo === 'oscuro' ? [0.35, 0.6, 0.95, 0.95, 0.75] : [0.2, 0.45, 0.75, 1, 1];
  return {
    bg: superficie('bg'), panel: superficie('panel'), panel2: superficie('panel2'), input: superficie('input'),
    line: superficie('line', 1.2), muted: superficie('muted'), text: superficie('text', 0.4),
    accent: colorLch(L.accent, cromaAcento, tonoAcento),
    accent2: colorLch(L.accent2, 34, tonoSecundario(tonoAcento)),
    orange: colorLch(L.orange, 46, 70),
    pink: colorLch(L.pink, 42, 352),
    danger: colorLch(L.danger, 56, 25),
    heatmap: L.heatmap.map((claridad, nivel) => colorLch(claridad, cromaAcento * picos[nivel], tonoAcento))
  };
};

export const crearPaletas = () => Object.fromEntries(Object.entries(SEMILLAS).map(([nombre, semilla]) => [nombre, crearPaleta(...semilla)]));
