const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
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

test('todas las paletas eligen texto de acción con contraste suficiente sobre el acento', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    assert.match(tema.onAccent, /^#[0-9A-F]{6}$/i, `${nombre}: color de texto para acciones`);
    assert.ok(contraste(tema.onAccent, tema.accent) >= 4.5, `${nombre}: texto/acento`);
    assert.ok(contraste(tema.onAccent2, tema.accent2) >= 4.5, `${nombre}: texto/acento secundario`);
    assert.ok(contraste(tema.onDanger, tema.danger) >= 4.5, `${nombre}: texto/peligro`);
  }
});

test('los botones con color de acento no fijan texto blanco que falle en temas claros', () => {
  for (const carpeta of ['src/componentes', 'src/pantallas']) {
    for (const archivo of fs.readdirSync(carpeta).filter(nombre => nombre.endsWith('.js'))) {
      const lineas = fs.readFileSync(path.join(carpeta, archivo), 'utf8').split('\n');
      lineas.forEach((linea, indice) => {
        if (/background(?:Color)?:\s*(?:T\.accent\b|\$\{T\.accent\})/.test(linea) && /color:\s*['\"]#(?:fff|ffffff)\b/i.test(linea)) {
          assert.fail(`${carpeta}/${archivo}:${indice + 1} fija texto blanco sobre el color de acento`);
        }
      });
    }
  }
});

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
    assert.ok(contraste(tema.line, tema.panel) >= 1.9, `${nombre}: bordes distinguibles sobre panel`);
    assert.ok(contraste(tema.panel2, tema.panel) >= 1.2, `${nombre}: superficies distinguibles`);
    assert.equal(tema.heatmap.length, 5, `${nombre}: cinco niveles de mapa`);
    assert.equal(new Set(tema.heatmap).size, 5, `${nombre}: colores de mapa distintos`);
    assert.ok(contraste(tema.heatmap[4], tema.panel) >= 3, `${nombre}: actividad máxima visible sobre panel`);
  }
});

test('cada tema tiene una escala propia de mapa de calor con cinco niveles diferenciados', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    assert.equal(tema.heatmap?.length, 5, `${nombre}: falta la escala propia de calor`);
    assert.equal(new Set(tema.heatmap).size, 5, `${nombre}: hay niveles repetidos`);
    assert.ok(contraste(tema.heatmap[4], tema.panel) >= 2.2, `${nombre}: actividad máxima poco visible`);
    assert.ok(contraste(tema.heatmap[0], tema.panel) >= 1.15, `${nombre}: celda vacía poco distinguible`);
  }
});

test('todas las paletas cumplen contraste de lectura y separan superficies sin blanco/negro extremos', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    assert.ok(contraste(tema.text, tema.bg) >= 7, `${nombre}: texto principal`);
    assert.ok(contraste(tema.muted, tema.panel) >= 4.5, `${nombre}: texto secundario`);
    assert.ok(contraste(tema.panel2, tema.panel) >= 1.1, `${nombre}: superficies`);
    if (['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla', 'Tinta y papel'].includes(nombre)) {
      assert.notEqual(tema.panel, '#FFFFFF', `${nombre}: panel claro suavizado`);
    }
  }
});

test('los estilos de borde no fuerzan radios sobre cada elemento interno de las ventanas', () => {
  const estilos = fs.readFileSync('src/datos/estilosWeb.js', 'utf8');
  const presentacion = fs.readFileSync('src/datos/presentacion.js', 'utf8');
  assert.doesNotMatch(estilos, /#root\s+\*\s*\{\s*border-radius/);
  assert.match(estilos, /border-radius:\s*\$\{controles\.radioControl\}px/);
  assert.match(estilos, /input, textarea/);
  assert.doesNotMatch(presentacion, /radioGlobal/);
  for (const ventana of ['Inicio', 'VentanaConfiguracion', 'VentanaEstudioActivo', 'VentanaNotasProyecto']) {
    const codigo = fs.readFileSync(`src/pantallas/${ventana}.js`, 'utf8');
    assert.match(codigo, /crearEstilosGlobales\(/, `${ventana} debe usar las mismas reglas globales`);
  }
});

test('el color usado como texto y los bordes de campo cumplen WCAG en todas las superficies', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    for (const fondo of ['bg', 'panel', 'panel2', 'input']) {
      for (const color of ['accentText', 'accent2Text', 'orangeText', 'pinkText', 'dangerText', 'muted']) {
        assert.ok(contraste(tema[color], tema[fondo]) >= 4.5, `${nombre}: ${color}/${fondo}`);
      }
      assert.ok(contraste(tema.lineField, tema[fondo]) >= 3, `${nombre}: borde de campo/${fondo}`);
    }
  }
});

test('el mapa de calor cambia de luminosidad siempre en la misma dirección', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    const pasos = tema.heatmap.slice(1).map((color, i) => luminancia(color) - luminancia(tema.heatmap[i]));
    assert.ok(pasos.every(paso => paso > 0) || pasos.every(paso => paso < 0), `${nombre}: niveles desordenados`);
  }
});

const claridad = color => { const y = luminancia(color); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
const lab = ([r, g, b]) => {
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
// Matrices de Machado et al. (2009) para deuteranopía, protanopía y tritanopía.
const VISION = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  deuteranopia: [[0.367, 0.861, -0.228], [0.280, 0.673, 0.047], [-0.012, 0.043, 0.969]],
  protanopia: [[0.152, 1.053, -0.205], [0.115, 0.786, 0.099], [-0.004, -0.048, 1.052]],
  tritanopia: [[1.256, -0.077, -0.179], [-0.078, 0.931, 0.148], [0.005, 0.691, 0.304]]
};
const simular = (color, matriz) => {
  const lineal = [1, 3, 5].map(i => canalLineal(color.slice(i, i + 2)));
  return lab(matriz.map(fila => Math.max(0, Math.min(1, fila[0] * lineal[0] + fila[1] * lineal[1] + fila[2] * lineal[2]))));
};

test('todos los temas del mismo modo comparten la misma claridad en cada función', () => {
  const temas = Object.entries(PALETAS);
  const oscuros = temas.filter(([, t]) => claridad(t.bg) < 50);
  const claros = temas.filter(([, t]) => claridad(t.bg) >= 50);
  assert.equal(oscuros.length + claros.length, 18);
  for (const grupo of [oscuros, claros]) {
    for (const campo of ['bg', 'panel', 'panel2', 'line', 'text', 'muted', 'accent', 'accent2', 'orange', 'pink', 'danger']) {
      const valores = grupo.map(([, t]) => claridad(t[campo]));
      assert.ok(Math.max(...valores) - Math.min(...valores) <= 1.5, `${campo} no es uniforme: ${Math.min(...valores)}–${Math.max(...valores)}`);
    }
  }
});

test('los acentos se distinguen de cualquier superficie como elemento gráfico', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    for (const color of ['accent', 'accent2', 'orange', 'pink', 'danger']) {
      for (const fondo of ['bg', 'panel', 'panel2']) assert.ok(contraste(tema[color], tema[fondo]) >= 3, `${nombre}: ${color}/${fondo} ${contraste(tema[color], tema[fondo]).toFixed(2)}`);
    }
  }
});

test('los niveles del mapa de calor se distinguen también con daltonismo', () => {
  for (const [nombre, tema] of Object.entries(PALETAS)) {
    for (const [vision, matriz] of Object.entries(VISION)) {
      for (let nivel = 1; nivel < 5; nivel += 1) {
        const a = simular(tema.heatmap[nivel - 1], matriz), b = simular(tema.heatmap[nivel], matriz);
        const distancia = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        assert.ok(distancia >= 12, `${nombre}/${vision}: niveles ${nivel - 1}-${nivel} ${distancia.toFixed(1)}`);
      }
    }
  }
});
