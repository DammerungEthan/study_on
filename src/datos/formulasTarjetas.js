import katex from 'katex';
import 'katex/dist/katex.min.css';

const escapar = texto => String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function renderizarContenidoTarjeta(texto) {
  const entrada = String(texto || '');
  const patron = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^\n$]+?)\$/g;
  let salida = '';
  let inicio = 0;
  for (const coincidencia of entrada.matchAll(patron)) {
    salida += escapar(entrada.slice(inicio, coincidencia.index)).replace(/\n/g, '<br>');
    const bloque = coincidencia[1] !== undefined || coincidencia[2] !== undefined;
    const latex = coincidencia[1] ?? coincidencia[2] ?? coincidencia[3] ?? coincidencia[4];
    try { salida += katex.renderToString(latex, { displayMode: bloque, throwOnError: false, trust: false, strict: 'ignore' }); }
    catch { salida += `<span class="katex-error">${escapar(latex)}</span>`; }
    inicio = coincidencia.index + coincidencia[0].length;
  }
  return salida + escapar(entrada.slice(inicio)).replace(/\n/g, '<br>');
}
