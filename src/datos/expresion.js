// Lee funciones escritas como en clase («2x^2 - sen(x)») sin usar eval.
const FUNCIONES = {
  sin: Math.sin, sen: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan, asin: Math.asin, asen: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, raiz: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
  ln: Math.log, log: Math.log10, floor: Math.floor, ceil: Math.ceil
};
const CONSTANTES = { pi: Math.PI, e: Math.E };
const NOMBRES = [...Object.keys(FUNCIONES), ...Object.keys(CONSTANTES), 'x', 't'].sort((a, b) => b.length - a.length);
export const MAX_EXPRESION = 200;

const normalizar = texto => String(texto || '').toLowerCase()
  .replace(/^\s*(y|[fgh]\s*\(\s*[xt]\s*\))\s*=/, '')
  .replace(/π/g, 'pi').replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, 'sqrt')
  .replace(/(\d),(\d)/g, '$1.$2');

const fragmentar = texto => {
  const piezas = [];
  for (let i = 0; i < texto.length;) {
    const resto = texto.slice(i);
    const numero = /^(\d+(\.\d*)?|\.\d+)/.exec(resto);
    const nombre = NOMBRES.find(n => resto.startsWith(n));
    if (/^\s/.test(resto)) i += 1;
    else if (numero) { piezas.push({ n: Number(numero[0]) }); i += numero[0].length; }
    else if (nombre) { piezas.push({ i: nombre }); i += nombre.length; }
    else if ('+-*/^()'.includes(resto[0])) { piezas.push({ s: resto[0] }); i += 1; }
    else throw new Error(resto[0]);
  }
  return piezas;
};

// Devuelve f(x) o lanza un error si la expresión está incompleta o no se entiende.
export const compilarExpresion = entrada => {
  if (String(entrada || '').length > MAX_EXPRESION) throw new Error('larga');
  const piezas = fragmentar(normalizar(entrada));
  let p = 0;
  let nivel = 0;
  const simbolo = s => piezas[p]?.s === s && ++p > 0;
  const exigir = s => { if (!simbolo(s)) throw new Error(s); };
  const suma = () => {
    if (++nivel > 40) throw new Error('profunda');
    let valor = producto();
    for (;;) {
      const a = valor;
      if (simbolo('+')) { const b = producto(); valor = x => a(x) + b(x); }
      else if (simbolo('-')) { const b = producto(); valor = x => a(x) - b(x); }
      else { nivel -= 1; return valor; }
    }
  };
  const producto = () => {
    let valor = factor();
    for (;;) {
      const a = valor;
      const siguiente = piezas[p];
      if (simbolo('*')) { const b = factor(); valor = x => a(x) * b(x); }
      else if (simbolo('/')) { const b = factor(); valor = x => a(x) / b(x); }
      // «2x», «3(x+1)», «2 sen(x)»
      else if (siguiente && (siguiente.i || siguiente.s === '(')) { const b = potencia(); valor = x => a(x) * b(x); }
      else return valor;
    }
  };
  const factor = () => {
    if (simbolo('-')) { const a = factor(); return x => -a(x); }
    if (simbolo('+')) return factor();
    return potencia();
  };
  const potencia = () => {
    const base = primario();
    if (!simbolo('^')) return base;
    const exponente = factor();
    return x => base(x) ** exponente(x);
  };
  const primario = () => {
    const pieza = piezas[p++];
    if (!pieza) throw new Error('incompleta');
    if (pieza.n !== undefined) return () => pieza.n;
    if (pieza.s === '(') { const dentro = suma(); exigir(')'); return dentro; }
    if (pieza.i === 'x' || pieza.i === 't') return x => x;
    if (pieza.i in CONSTANTES) return () => CONSTANTES[pieza.i];
    if (pieza.i) { const f = FUNCIONES[pieza.i]; exigir('('); const dentro = suma(); exigir(')'); return x => f(dentro(x)); }
    throw new Error(pieza.s);
  };
  const resultado = suma();
  if (p < piezas.length) throw new Error('sobra');
  return resultado;
};

export const expresionValida = texto => { try { compilarExpresion(texto); return true; } catch { return false; } };
