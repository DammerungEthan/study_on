const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { compilarExpresion, expresionValida } = cargarModulo('src/datos/expresion.js');
const figura = cargarModulo('src/datos/figura.js');
const { tokensDeCodigo, normalizarLenguaje } = cargarModulo('src/datos/resaltado.js');
const atajos = cargarModulo('src/datos/atajosMarkdown.js');

test('las funciones se escriben como en clase', () => {
  const casos = [['x^2', 3, 9], ['y = 2x + 1', 4, 9], ['-x^2', 2, -4], ['2^-x', 1, 0.5], ['3(x+1)', 1, 6], ['(x+1)(x-1)', 3, 8], ['2sen(x)', Math.PI / 2, 2], ['2πx', 1, 2 * Math.PI],
    ['sqrt(x)', 16, 4], ['e^x', 0, 1], ['ln(e)', 0, 1], ['log(100)', 0, 2], ['1,5x', 2, 3], ['f(x) = x²', 5, 25], ['abs(-x)', 3, 3], ['2x^3/4', 2, 4]];
  for (const [texto, x, esperado] of casos) assert.ok(Math.abs(compilarExpresion(texto)(x) - esperado) < 1e-9, texto);
});

test('una expresión incompleta o ajena no se ejecuta', () => {
  for (const texto of ['', '2+', '(x', 'x)', 'sen x', 'alert(1)', 'x;y', 'constructor', '2..3', 'x'.repeat(201), `${'('.repeat(100)}x${')'.repeat(100)}`]) assert.equal(expresionValida(texto), false, texto);
});

const base = () => figura.nuevaFigura('plano', { color: '#202838' });

test('una figura guardada se valida al volver a abrirla', () => {
  const f = base();
  f.elementos = [{ t: 'punto', x: 1, y: 2, n: 'A' }, { t: 'funcion', e: 'x', desde: 0, hasta: 2 }, { t: 'poligono', p: [[0, 0], [1, 0], [0, 1]], c: '#b42318' }];
  assert.deepEqual(figura.normalizarFigura(figura.datosDeFigura(f)), f);
  assert.equal(figura.normalizarFigura('{'), null);
  assert.equal(figura.normalizarFigura({ ...f, base: 'forma:no-existe' }), null);
  assert.equal(figura.normalizarFigura({ ...f, color: 'red" onload="x' }), null);
  assert.equal(figura.normalizarFigura({ ...f, vista: { x0: 1, x1: 1, y0: 0, y1: 1 } }), null);
  const sucia = figura.normalizarFigura({ ...f, elementos: [{ t: 'script' }, { t: 'punto', x: '1', y: 0 }, { t: 'punto', x: 0, y: 0, c: 'url(x)' }] });
  assert.deepEqual(sucia.elementos, [{ t: 'punto', x: 0, y: 0 }]);
  for (const forma of figura.FORMAS) assert.ok(figura.normalizarFigura(figura.nuevaFigura(forma.id, { color: '#202838' })), forma.id);
});

test('el dibujo no interpreta los nombres como SVG', () => {
  const f = base();
  f.elementos = [{ t: 'texto', x: 0, y: 0, n: '<script>&"' }];
  const svg = figura.svgDeFigura(f);
  assert.ok(svg.includes('&lt;script&gt;&amp;&quot;'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
});

test('una asíntota corta la curva y los extremos no válidos no se dibujan', () => {
  const vista = { x0: -5, x1: 5, y0: -5, y1: 5 };
  assert.equal(figura.tramosDe(x => 1 / x, vista).length, 2);
  assert.equal(figura.tramosDe(x => Math.sqrt(x), vista).length, 1);
  assert.equal(figura.tramosDe(x => x, vista).length, 1);
});

test('se puede pulsar y arrastrar lo dibujado', () => {
  const f = base();
  f.elementos = [{ t: 'funcion', e: '0' }, { t: 'segmento', x1: 0, y1: 0, x2: 4, y2: 4 }, { t: 'punto', x: 4, y: 4 }];
  const en = (x, y) => figura.elementoEn(f, ...figura.aPantalla(f.vista, x, y));
  assert.deepEqual([en(4, 4), en(2, 2), en(-3, 0), en(-3, 3)], [2, 1, 0, -1]);
  assert.deepEqual(figura.moverTirador(f.elementos[1], 1, [2, 1]), { t: 'segmento', x1: 0, y1: 0, x2: 2, y2: 1 });
  assert.deepEqual(figura.moverElemento(f.elementos[2], -1, 1), { t: 'punto', x: 3, y: 5 });
  const [px, py] = figura.aPantalla(f.vista, 1.5, -2);
  assert.deepEqual(figura.aMatematicas(f.vista, px, py).map(figura.limpiarNumero), [1.5, -2]);
  assert.equal(figura.pasoDe(16), 1);
  assert.equal(figura.pasoDe(4), 0.5);
});

test('el código se colorea por lenguaje', () => {
  const de = (codigo, lenguaje) => tokensDeCodigo(codigo, lenguaje).map(t => `${t.tipo}:${codigo.slice(t.inicio, t.fin)}`);
  assert.deepEqual(de('const a = suma(1); // fin', 'javascript'), ['palabra:const', 'funcion:suma', 'numero:1', 'comentario:// fin']);
  assert.deepEqual(de('def f(): return "#no" # sí', 'python'), ['palabra:def', 'funcion:f', 'palabra:return', 'cadena:"#no"', 'comentario:# sí']);
  assert.deepEqual(de('SELECT * FROM t -- x', 'sql'), ['palabra:SELECT', 'palabra:FROM', 'comentario:-- x']);
  assert.deepEqual(de('<a href="x">', 'html'), ['palabra:<a', 'funcion:href', 'cadena:"x"', 'palabra:>']);
  assert.deepEqual(de('cualquier cosa', ''), []);
  assert.equal(normalizarLenguaje(' JS '), 'javascript');
  assert.equal(normalizarLenguaje('brainfuck'), '');
});

test('atajos de bloque y de línea', () => {
  assert.deepEqual(['# ', '## ', '- ', '1. ', '> ', '[] ', '[x] '].map(t => atajos.atajoDeBloque(t)?.tipo), ['h1', 'h2', 'vinetas', 'numerada', 'blockquote', 'tarea', 'tarea']);
  assert.equal(atajos.atajoDeBloque('[x] ').hecho, true);
  assert.equal(atajos.atajoDeBloque('#etiqueta '), null);
  assert.deepEqual(atajos.atajoDeLinea('```py'), { tipo: 'codigo', lenguaje: 'py' });
  assert.equal(atajos.atajoDeLinea('---').tipo, 'linea');
  assert.equal(atajos.atajoDeLinea('a ```'), null);
});

test('atajos dentro de la línea, sin tocar fórmulas ni cuentas', () => {
  const de = t => { const a = atajos.atajoEnLinea(t); return a && `${a.tipo}:${a.texto}`; };
  assert.deepEqual(['**ya**', 'muy *bien*', '_así_', '~~no~~', '==ojo==', 'usa `ls`'].map(de), ['negrita:ya', 'cursiva:bien', 'cursiva:así', 'tachado:no', 'resaltado:ojo', 'codigo:ls']);
  assert.equal(de('ver [la web](https://ejemplo.org)'), 'enlace:la web');
  for (const t of ['2*3*', 'a * b *', 'snake_case_', '$a_1 + b_', '**a*', '[x](javascript:alert(1))', 'a == b ==']) assert.equal(de(t), null, t);
  assert.equal(atajos.atajoDeSimbolo('a -> ').texto, '→');
  assert.equal(atajos.atajoDeSimbolo('a->'), null);
});

test('el menú «/» filtra por nombre o palabra clave sin tildes', () => {
  assert.equal(atajos.consultaDeMenu('hola /cod'), 'cod');
  assert.equal(atajos.consultaDeMenu('http://'), null);
  assert.equal(atajos.consultaDeMenu('3/4'), null);
  const comandos = [{ nombre: 'Código', claves: ['code'] }, { nombre: 'Fórmula', claves: ['latex'] }];
  assert.equal(atajos.filtrarComandos(comandos, 'codi')[0].nombre, 'Código');
  assert.equal(atajos.filtrarComandos(comandos, 'late')[0].nombre, 'Fórmula');
});
