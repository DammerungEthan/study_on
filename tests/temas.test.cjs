const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { PALETAS } = cargarModulo('src/datos/constantes.js');

const canalLineal = valor => {
  const canal = parseInt(valor, 16) / 255;
  return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
};
const luminancia = color => {
  const rgb = color.slice(1);
  return 0.2126 * canalLineal(rgb.slice(0, 2)) + 0.7152 * canalLineal(rgb.slice(2, 4)) + 0.0722 * canalLineal(rgb.slice(4, 6));
};
const contraste = (a, b) => {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
};

test('incluye dos temas mixtos con campos completos y contraste legible', () => {
  const requeridos = ['bg', 'panel', 'panel2', 'line', 'text', 'muted', 'accent', 'accent2', 'orange', 'pink', 'danger', 'input'];
  for (const nombre of ['Pizarra de luna', 'Tinta y papel']) {
    const tema = PALETAS[nombre];
    assert.ok(tema, `falta el tema ${nombre}`);
    for (const campo of requeridos) assert.match(tema[campo], /^#[0-9A-F]{6}$/i, `${nombre}.${campo}`);
    assert.ok(contraste(tema.text, tema.bg) >= 4.5, `${nombre}: texto principal`);
    assert.ok(contraste(tema.muted, tema.panel) >= 4.5, `${nombre}: texto secundario`);
    assert.ok(contraste(tema.accent, tema.panel) >= 3, `${nombre}: acento`);
  }
});

test('las paletas claras conservan contraste y niveles de mapa de calor distinguibles', () => {
  const nombres = ['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla', 'Tinta y papel'];
  for (const nombre of nombres) {
    const tema = PALETAS[nombre];
    assert.ok(contraste(tema.text, tema.bg) >= 7, `${nombre}: texto/fondo debe ser de alto contraste`);
    assert.ok(contraste(tema.muted, tema.panel) >= 4.5, `${nombre}: texto auxiliar/panel`);
    assert.ok(contraste(tema.line, tema.panel) >= 2, `${nombre}: bordes distinguibles sobre panel`);
    assert.ok(contraste(tema.panel2, tema.panel) >= 1.2, `${nombre}: superficies distinguibles`);
    assert.equal(tema.heatmap.length, 5, `${nombre}: cinco niveles de mapa`);
    assert.equal(new Set(tema.heatmap).size, 5, `${nombre}: colores de mapa distintos`);
    assert.ok(contraste(tema.heatmap[4], tema.panel) >= 3, `${nombre}: actividad máxima visible sobre panel`);
  }
});
