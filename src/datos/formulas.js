import { htmlFormula, renderizarLatex } from './latexNotas';
import 'katex/dist/katex.min.css';
const escaparHtml = texto => String(texto || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
const vistaPreviaFormula = (entrada, bloque = true) => {
  try { return renderizarLatex(entrada, bloque); }
  catch { return `<span class="katex-error">${escaparHtml(entrada)}</span>`; }
};

// Dibuja las fórmulas guardadas como LaTeX. Las de versiones anteriores traían
// el dibujo dentro del HTML: se sustituye por uno nuevo.
const pintarFormulas = (raiz, ayuda = '') => raiz.querySelectorAll('.formula-matematica[data-latex]').forEach(nodo => {
  const latex = nodo.getAttribute('data-latex');
  if (nodo.latexPintado === latex) return;
  nodo.latexPintado = latex;
  nodo.removeAttribute('style');
  nodo.setAttribute('contenteditable', 'false');
  nodo.setAttribute('draggable', 'true');
  if (ayuda) nodo.setAttribute('title', ayuda); else nodo.removeAttribute('title');
  nodo.innerHTML = vistaPreviaFormula(latex, !nodo.classList.contains('formula-linea'));
});

// Obtiene el CSS de KaTeX (con sus fuentes incrustadas cuando corre en Electron)
// para que las fórmulas se vean igual en el PDF exportado que en el editor.
const obtenerCssKatex = async () => {
  try {
    if (typeof window !== 'undefined' && window.electronAPI?.katexCss) {
      const css = await window.electronAPI.katexCss();
      if (css) return css;
    }
    if (typeof document === 'undefined') return '';
    const enlace = document.querySelector('link[rel="stylesheet"][href*="katex"]');
    if (enlace?.href) {
      const respuesta = await fetch(enlace.href);
      if (respuesta.ok) return await respuesta.text();
    }
    const reglas = [];
    for (const hoja of Array.from(document.styleSheets)) {
      if (!(hoja.href || '').includes('katex')) continue;
      try {
        reglas.push(...Array.from(hoja.cssRules).map(regla => regla.cssText));
      } catch {
        // Hoja de estilos inaccesible por CORS.
      }
    }
    return reglas.join('\n');
  } catch (error) {
    console.error('No se pudo obtener el estilo de KaTeX.', error?.name || 'Error');
    return '';
  }
};
export { escaparHtml, vistaPreviaFormula, htmlFormula, pintarFormulas, obtenerCssKatex };
