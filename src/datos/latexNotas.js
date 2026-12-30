// Detecta LaTeX dentro de texto corriente. No toca el DOM.
import katex from 'katex';
import { normalizarLenguaje } from './resaltado';

const ENTORNOS = 'equation|align|aligned|alignat|gather|gathered|multline|eqnarray|split|cases|array|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|smallmatrix';
// El código va primero: lo que hay dentro no se convierte.
const PATRON = new RegExp([
  '(```[\\s\\S]*?```|`[^`\\n]+`)',
  '\\\\\\$',
  '\\$\\$([\\s\\S]+?)\\$\\$',
  '\\\\\\[([\\s\\S]+?)\\\\\\]',
  '\\\\\\(([\\s\\S]+?)\\\\\\)',
  `(\\\\begin\\{(${ENTORNOS})(\\*?)\\}[\\s\\S]+?\\\\end\\{\\6\\7\\})`,
  // Como en Pandoc: «cuesta $5 y $10» no es una fórmula.
  '\\$(?![\\s$])((?:\\\\.|[^$\\n\\\\])+?)(?<!\\s)\\$(?![\\d$])'
].join('|'), 'g');

// KaTeX no conoce estas órdenes, frecuentes en apuntes copiados de un .tex.
export const prepararLatex = latex => String(latex || '').trim()
  .replace(/\\(?:label|nonumber|notag)(?:\{[^}]*\})?/g, '')
  .replace(/\\(begin|end)\{eqnarray(\*?)\}/g, '\\$1{align$2}')
  .replace(/\\(begin|end)\{multline(\*?)\}/g, '\\$1{gather$2}')
  .replace(/\\mbox\{/g, '\\text{');

const recordadas = new Map();
export const renderizarLatex = (latex, bloque = true, estricto = false) => {
  const clave = `${bloque ? 'b' : 'l'}${latex}`;
  if (!estricto && recordadas.has(clave)) return recordadas.get(clave);
  const html = katex.renderToString(prepararLatex(latex) || '\\ ', { displayMode: bloque, throwOnError: estricto, trust: false, strict: 'ignore' });
  if (recordadas.size > 600) recordadas.clear();
  recordadas.set(clave, html);
  return html;
};

// Devuelve el motivo del fallo, o '' si la expresión es correcta.
export const errorLatex = (latex, bloque = true) => {
  try { renderizarLatex(latex, bloque, true); return ''; }
  catch (error) { return String(error?.message || 'Error').replace(/^KaTeX parse error:\s*/, ''); }
};

// «$$x$$», «\[x\]», «$x$»… → la expresión sola y si va centrada.
export const quitarDelimitadores = texto => {
  const limpio = String(texto || '').trim();
  for (const [abre, cierra, bloque] of [['$$', '$$', true], ['\\[', '\\]', true], ['\\(', '\\)', false], ['$', '$', false]]) {
    if (limpio.length > abre.length + cierra.length && limpio.startsWith(abre) && limpio.endsWith(cierra)) {
      return { latex: limpio.slice(abre.length, -cierra.length).trim(), bloque };
    }
  }
  return { latex: limpio, bloque: null };
};

export const dividirFormulas = texto => {
  const partes = [];
  let pendiente = '';
  const soltar = () => { if (pendiente) partes.push({ tipo: 'texto', valor: pendiente }); pendiente = ''; };
  let inicio = 0;
  const entrada = String(texto || '');
  for (const c of entrada.matchAll(PATRON)) {
    pendiente += entrada.slice(inicio, c.index);
    inicio = c.index + c[0].length;
    const centrada = c[2] ?? c[3] ?? c[5];
    const enLinea = c[4] ?? c[8];
    if (c[1]) { soltar(); const lenguaje = normalizarLenguaje(/^```([^\n`]*)\n/.exec(c[1])?.[1]); partes.push({ tipo: 'codigo', valor: c[1].replace(/^```[^\n`]*\n|^`{1,3}|\n?`{1,3}$/g, ''), bloque: c[1].startsWith('```'), ...(lenguaje ? { lenguaje } : {}) }); continue; }
    // Un «$…$» que no es LaTeX correcto se deja como texto.
    if (centrada === undefined && enLinea === undefined || c[8] !== undefined && errorLatex(c[8], false) || !(centrada ?? enLinea).trim()) { pendiente += c[0] === '\\$' ? '$' : c[0]; continue; }
    soltar();
    partes.push({ tipo: 'formula', valor: (centrada ?? enLinea).trim(), bloque: centrada !== undefined });
  }
  pendiente += entrada.slice(inicio);
  soltar();
  return partes;
};

// LaTeX pegado sin ningún delimitador: «\frac{a}{b} = c».
export const pareceLatex = texto => {
  const limpio = String(texto || '').trim();
  if (!limpio || limpio.length > 4000 || /[$`]/.test(limpio) || !/\\[a-zA-Z]+|[\^_]\{/.test(limpio)) return false;
  const palabras = limpio.replace(/\\(?:text|textbf|mathrm|operatorname|mbox|label|begin|end)\*?\{[^}]*\}/g, ' ').replace(/\\[a-zA-Z]+/g, ' ').match(/\p{L}{4,}/gu) || [];
  return palabras.length < 2 && !errorLatex(limpio);
};

const escapar = texto => String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Forma guardada: solo el LaTeX. Se dibuja al abrir la nota.
export const htmlFormula = (latex, bloque = true) => {
  const seguro = escapar(latex);
  return bloque
    ? `<div class="formula-matematica" data-latex="${seguro}" contenteditable="false">$$${seguro}$$</div>`
    : `<span class="formula-matematica formula-linea" data-latex="${seguro}" contenteditable="false">$${seguro}$</span>`;
};

export const htmlDesdeTexto = texto => {
  const entrada = String(texto || '').replace(/\r\n?/g, '\n');
  if (pareceLatex(entrada)) {
    const lineas = entrada.split('\n').filter(linea => linea.trim());
    const sueltas = lineas.length > 1 && !/\\\\|\\begin/.test(entrada) && lineas.every(linea => !errorLatex(linea));
    return (sueltas ? lineas : [entrada.trim()]).map(latex => htmlFormula(latex.trim())).join('');
  }
  const bloques = [];
  let linea = '';
  let hayBloques = false;
  const cerrar = () => {
    const limpia = linea.replace(/^(?:\s|<br>)+|(?:\s|<br>)+$/g, '');
    if (limpia) bloques.push(`<p>${limpia}</p>`);
    linea = '';
  };
  for (const parte of dividirFormulas(entrada)) {
    if (parte.tipo === 'texto') {
      parte.valor.split('\n').forEach((parrafo, indice) => {
        if (indice) { cerrar(); hayBloques = true; }
        linea += escapar(parrafo);
      });
    } else if (parte.bloque) {
      cerrar();
      hayBloques = true;
      bloques.push(parte.tipo === 'codigo' ? `<pre${parte.lenguaje ? ` data-lenguaje="${parte.lenguaje}"` : ''}>${escapar(parte.valor)}</pre>` : htmlFormula(parte.valor));
    } else linea += parte.tipo === 'codigo' ? `<code>${escapar(parte.valor)}</code>` : htmlFormula(parte.valor, false);
  }
  if (!hayBloques) return linea;
  cerrar();
  return bloques.join('');
};
