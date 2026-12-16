import katex from 'katex';
import 'katex/dist/katex.min.css';
const escaparHtml = texto => String(texto || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
const vistaPreviaFormula = entrada => {
  try {
    return katex.renderToString(entrada || '\\ ', {
      displayMode: true,
      throwOnError: false,
      trust: false,
      strict: 'ignore'
    });
  } catch {
    return `<span class="katex-error" title="La expresión todavía está incompleta">${escaparHtml(entrada || '')}</span>`;
  }
};
const htmlFormula = latex => {
  const seguro = String(latex || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<div class="formula-matematica" data-latex="${seguro}" contenteditable="false" draggable="true" title="Arrastra para mover · clic para seleccionar · doble clic para editar" style="display:block;max-width:100%;overflow-x:auto;text-align:center;margin:6px 0;padding:3px 2px;cursor:grab">${vistaPreviaFormula(latex)}</div>`;
};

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
export { escaparHtml, vistaPreviaFormula, htmlFormula, obtenerCssKatex };
