// Reconoce lo que se escribe al estilo Markdown. No toca el documento.

// Al principio de una línea, seguido de un espacio.
export const atajoDeBloque = texto => {
  const marca = /^(#{1,3}|[-*•]|1[.)]|>|\[[ xX]?\]|[-*] \[[ xX]?\])[ \u00a0]$/.exec(texto)?.[1];
  if (!marca) return null;
  if (marca[0] === '#') return { tipo: `h${marca.length}` };
  if (marca === '>') return { tipo: 'blockquote' };
  if (marca.includes('[')) return { tipo: 'tarea', hecho: /x/i.test(marca) };
  return { tipo: /\d/.test(marca) ? 'numerada' : 'vinetas' };
};

// Una línea entera, al pulsar Intro.
export const atajoDeLinea = texto => {
  const codigo = /^```[ \u00a0]*([\w#+-]{0,20})$/.exec(texto);
  if (codigo) return { tipo: 'codigo', lenguaje: codigo[1] };
  if (/^(-{3,}|\*{3,}|_{3,}|—-+)$/.test(texto)) return { tipo: 'linea' };
  if (texto === '$$') return { tipo: 'formula' };
  return null;
};

const interior = marca => `([^${marca}\\s](?:[^${marca}]*[^${marca}\\s])?)`;
const EN_LINEA = [
  ['negrita', new RegExp(`(^|[^*\\\\])\\*\\*${interior('*')}\\*\\*$`)],
  ['negrita', new RegExp(`(^|[^\\w_\\\\])__${interior('_')}__$`)],
  ['cursiva', new RegExp(`(^|[^*\\w\\\\])\\*${interior('*')}\\*$`)],
  ['cursiva', new RegExp(`(^|[^\\w_\\\\])_${interior('_')}_$`)],
  ['tachado', new RegExp(`(^|[^~\\\\])~~${interior('~')}~~$`)],
  ['resaltado', new RegExp(`(^|[^=\\\\])==${interior('=')}==$`)],
  ['codigo', /(^|[^`\\])`([^`]+)`$/]
];
const ENLACE = /(^|[^!\\])\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s()]+)\)$/;

// Al cerrar la marca: cuántos caracteres sustituir y por qué.
export const atajoEnLinea = texto => {
  // Dentro de una fórmula sin cerrar, * y _ son matemáticas.
  const dentroDeFormula = inicio => (texto.slice(0, inicio).replace(/\\\$/g, '').match(/\$/g) || []).length % 2 === 1;
  const enlace = ENLACE.exec(texto);
  if (enlace) { const inicio = enlace.index + enlace[1].length; return dentroDeFormula(inicio) ? null : { tipo: 'enlace', largo: texto.length - inicio, texto: enlace[2], url: enlace[3] }; }
  for (const [tipo, patron] of EN_LINEA) {
    const hallado = patron.exec(texto);
    if (!hallado) continue;
    const inicio = hallado.index + hallado[1].length;
    if (dentroDeFormula(inicio)) return null;
    return { tipo, largo: texto.length - inicio, texto: hallado[2] };
  }
  return null;
};

const SIMBOLOS = { '->': '→', '<-': '←', '<->': '↔', '=>': '⇒', '<=': '≤', '>=': '≥', '!=': '≠', '+-': '±' };
// «a -> » escribe la flecha; el espacio ya está puesto.
export const atajoDeSimbolo = texto => {
  const hallado = /(?:^|[\s\u00a0])(<->|->|<-|=>|<=|>=|!=|\+-)[ \u00a0]$/.exec(texto);
  return hallado ? { largo: hallado[1].length + 1, texto: SIMBOLOS[hallado[1]] } : null;
};

// «/» al principio o tras un espacio abre el menú; lo escrito después filtra.
export const consultaDeMenu = texto => {
  const hallado = /(?:^|[\s\u00a0])\/([^/\s\u00a0]{0,20})$/.exec(texto);
  return hallado ? hallado[1] : null;
};
const plano = texto => String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const filtrarComandos = (comandos, consulta) => {
  const buscado = plano(consulta);
  if (!buscado) return comandos;
  const empieza = comando => plano(comando.nombre).startsWith(buscado) || comando.claves.some(clave => plano(clave).startsWith(buscado));
  const contiene = comando => plano(`${comando.nombre} ${comando.claves.join(' ')}`).includes(buscado);
  return [...comandos.filter(empieza), ...comandos.filter(c => !empieza(c) && contiene(c))];
};
