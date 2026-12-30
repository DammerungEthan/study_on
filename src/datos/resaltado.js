// Colorea código sin tocar el documento: solo dice dónde está cada cosa.
import { tr } from '../i18n';

export const LENGUAJES = [
  ['', tr('Texto sin formato')], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['python', 'Python'], ['java', 'Java'], ['c', 'C'], ['cpp', 'C++'],
  ['csharp', 'C#'], ['go', 'Go'], ['rust', 'Rust'], ['php', 'PHP'], ['html', 'HTML'], ['css', 'CSS'], ['sql', 'SQL'], ['bash', 'Bash'], ['json', 'JSON']
];
const ALIAS = { js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', 'c++': 'cpp', 'c#': 'csharp', cs: 'csharp', rs: 'rust', sh: 'bash', shell: 'bash', zsh: 'bash', xml: 'html', golang: 'go' };
export const normalizarLenguaje = valor => {
  const limpio = String(valor || '').trim().toLowerCase();
  const nombre = ALIAS[limpio] || limpio;
  return LENGUAJES.some(([id]) => id === nombre) ? nombre : '';
};

const C = 'auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while include define';
const JS = 'async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield';
const CLAVES = {
  javascript: JS, typescript: `${JS} abstract any as boolean declare enum implements interface keyof namespace never number private protected public readonly string type unknown`,
  python: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self print range len',
  java: 'abstract boolean break byte case catch char class continue default do double else enum extends false final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws true try var void while',
  c: C, cpp: `${C} bool catch class delete false friend namespace new nullptr operator private protected public template this throw true try typename using virtual`,
  csharp: 'abstract as async await base bool break case catch char class const continue decimal default do double else enum false finally float for foreach get if in int interface internal is long namespace new null object out override private protected public readonly ref return set static string struct switch this throw true try using var virtual void while',
  go: 'break case chan const continue default defer else false for func go goto if import interface map nil package range return select struct switch true type var int string bool error float64',
  rust: 'as async await break const continue crate dyn else enum false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while i32 u32 i64 f64 str String Vec',
  php: 'abstract and array as break case catch class clone const continue declare default do echo else elseif extends false final finally fn for foreach function global if implements include interface namespace new null or private protected public require return static switch throw trait true try use var while yield',
  sql: 'add all alter and as asc between by case create delete desc distinct drop else end exists foreign from group having in index inner insert into is join key left like limit not null on or order outer primary references right select set table then union unique update values view when where int varchar text date count sum avg min max',
  bash: 'if then else elif fi for while until do done case esac function in select return local export echo cd ls rm cp mv mkdir grep sed awk cat sudo exit set read',
  json: 'true false null'
};
const PALABRAS = Object.fromEntries(Object.entries(CLAVES).map(([id, lista]) => [id, new Set(lista.split(' '))]));

const CADENA = '"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?';
const comentarios = {
  python: '#[^\\n]*', bash: '(?<![\\w$\\\\])#[^\\n]*', sql: '--[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)', html: '<!--[\\s\\S]*?(?:-->|$)',
  css: '\\/\\*[\\s\\S]*?(?:\\*\\/|$)', json: '(?!)', php: '\\/\\/[^\\n]*|#[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)'
};
const cadenas = {
  python: `"""[\\s\\S]*?(?:"""|$)|'''[\\s\\S]*?(?:'''|$)|${CADENA}`,
  javascript: `\`(?:\\\\.|[^\`\\\\])*\`?|${CADENA}`, typescript: `\`(?:\\\\.|[^\`\\\\])*\`?|${CADENA}`, go: `\`[^\`]*\`?|${CADENA}`
};
const patrones = new Map();
const patronDe = lenguaje => {
  if (!patrones.has(lenguaje)) patrones.set(lenguaje, new RegExp(lenguaje === 'html'
    ? `(${comentarios.html})|("[^"\\n]*"|'[^'\\n]*')(?=[^<>]*>)|((?!)x)|(<\\/?[a-zA-Z!][\\w:-]*|\\/?>)|([a-zA-Z-]+)(?==)`
    : `(${comentarios[lenguaje] || '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|$)'})|(${cadenas[lenguaje] || CADENA})|(\\b(?:0x[\\da-fA-F]+|\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)\\b)|([A-Za-z_À-ÿ$][\\wÀ-ÿ$]*)|((?!))`, 'g'));
  return patrones.get(lenguaje);
};

export const MAX_RESALTADO = 60000;
// [{ inicio, fin, tipo }] con tipo: comentario, cadena, numero, palabra o funcion.
export const tokensDeCodigo = (codigo, lenguaje) => {
  const texto = String(codigo || '');
  if (!lenguaje || texto.length > MAX_RESALTADO) return [];
  const tokens = [];
  const patron = patronDe(lenguaje);
  patron.lastIndex = 0;
  for (let m = patron.exec(texto); m; m = patron.exec(texto)) {
    if (!m[0]) { patron.lastIndex += 1; continue; }
    let tipo = m[1] ? 'comentario' : m[2] ? 'cadena' : m[3] ? 'numero' : '';
    if (lenguaje === 'html') tipo ||= m[4] ? 'palabra' : m[5] ? 'funcion' : '';
    else if (m[4]) {
      const palabra = lenguaje === 'sql' ? m[4].toLowerCase() : m[4];
      tipo = PALABRAS[lenguaje]?.has(palabra) ? 'palabra' : /^\s*\(/.test(texto.slice(m.index + m[4].length, m.index + m[4].length + 3)) ? 'funcion' : lenguaje === 'css' && /^\s*:/.test(texto.slice(patron.lastIndex, patron.lastIndex + 3)) ? 'palabra' : '';
    }
    if (tipo) tokens.push({ inicio: m.index, fin: m.index + m[0].length, tipo });
  }
  return tokens;
};
