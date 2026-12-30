export function nombreArchivoNota(titulo, extension) {
  const nombre = (titulo || 'nota').trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '') || 'nota';
  return `${nombre}.${extension}`;
}
export function descargarArchivo(contenido, tipo, nombre) {
  const blob = new Blob([contenido], {
    type: `${tipo};charset=utf-8`
  });
  const enlace = document.createElement('a');
  const url = URL.createObjectURL(blob);
  enlace.href = url;
  enlace.download = nombre;
  enlace.style.display = 'none';
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
// El editor guarda negrita, cursiva y tachado como estilos.
const marcasDeEstilo = (estilo, contenido) => {
  if (!contenido.trim()) return contenido;
  let salida = contenido;
  if (/font-weight:\s*(bold|[6-9]00)/.test(estilo)) salida = `**${salida}**`;
  if (/font-style:\s*italic/.test(estilo)) salida = `*${salida}*`;
  if (/line-through/.test(estilo)) salida = `~~${salida}~~`;
  const altura = /vertical-align:\s*(sub|super)/.exec(estilo)?.[1];
  if (altura) salida = altura === 'sub' ? `<sub>${salida}</sub>` : `<sup>${salida}</sup>`;
  if (/underline/.test(estilo)) salida = `<u>${salida}</u>`;
  return salida;
};
export function htmlANotaMarkdown(nodo) {
  if (nodo.nodeType === Node.TEXT_NODE) return nodo.nodeValue;
  if (nodo.nodeType !== Node.ELEMENT_NODE) return '';
  const etiqueta = nodo.tagName.toLowerCase();
  if (nodo.matches('.formula-matematica[data-latex]')) {
    if (/\bformula-linea\b/.test(nodo.getAttribute('class') || '')) return `$${nodo.getAttribute('data-latex')}$`;
    return `$$\n${nodo.getAttribute('data-latex') || ''}\n$$\n\n`;
  }
  if (etiqueta === 'pre') return `\`\`\`${nodo.getAttribute('data-lenguaje') || ''}\n${nodo.textContent.replace(/\n+$/, '')}\n\`\`\`\n\n`;
  if (etiqueta === 'hr' || nodo.hasAttribute('data-salto-pagina')) return '\n\n---\n\n';
  const contenido = Array.from(nodo.childNodes).map(htmlANotaMarkdown).join('');
  if (etiqueta === 'br') return '\n';
  if (etiqueta === 'strong' || etiqueta === 'b') return `**${contenido}**`;
  if (etiqueta === 'em' || etiqueta === 'i') return `*${contenido}*`;
  if (/^(u|sub|sup)$/.test(etiqueta)) return `<${etiqueta}>${contenido}</${etiqueta}>`;
  if (/^(s|strike|del)$/.test(etiqueta)) return `~~${contenido}~~`;
  if (etiqueta === 'span') return marcasDeEstilo(nodo.getAttribute('style') || '', contenido);
  if (etiqueta === 'code') return `\`${contenido}\``;
  if (etiqueta === 'blockquote') return `${contenido.trim().split('\n').map(linea => `> ${linea}`.trim()).join('\n')}\n\n`;
  if (/^h[1-6]$/.test(etiqueta)) return `${'#'.repeat(Number(etiqueta[1]))} ${contenido.trim()}\n\n`;
  if (etiqueta === 'a') return `[${contenido}](${nodo.getAttribute('href') || ''})`;
  if (etiqueta === 'img') return `![${nodo.alt || 'imagen'}](${nodo.src})`;
  if (etiqueta === 'li') {
    const lista = nodo.parentElement;
    const tarea = lista?.getAttribute?.('data-tareas') ? (nodo.getAttribute('data-hecho') ? '- [x]' : '- [ ]') : '';
    const marca = tarea || (lista?.tagName === 'OL' ? `${[...lista.children].filter(hijo => hijo.tagName === 'LI').indexOf(nodo) + 1}.` : '-');
    return `${marca} ${contenido.trim().replace(/\n/g, '\n   ')}\n`;
  }
  if (etiqueta === 'tr') {
    const celdas = Array.from(nodo.children);
    const fila = `| ${celdas.map(celda => htmlANotaMarkdown(celda).trim().replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|')).join(' | ')} |\n`;
    // Sin la línea de guiones, Markdown no reconoce la tabla.
    const primera = !nodo.previousElementSibling && nodo.parentElement?.tagName !== 'TFOOT' && !nodo.parentElement?.previousElementSibling;
    return primera ? `${fila}|${' --- |'.repeat(celdas.length)}\n` : fila;
  }
  if (etiqueta === 'td' || etiqueta === 'th') return contenido;
  if (etiqueta === 'ul' || etiqueta === 'ol') return `${/^(LI|UL|OL)$/.test(nodo.parentElement?.tagName) ? '\n' : ''}${contenido}\n`;
  if (etiqueta === 'p' || etiqueta === 'div' || etiqueta === 'table') return `${contenido.trim()}\n\n`;
  return contenido;
}
