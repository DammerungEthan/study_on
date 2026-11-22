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
export function htmlANotaMarkdown(nodo) {
  if (nodo.nodeType === Node.TEXT_NODE) return nodo.nodeValue;
  if (nodo.nodeType !== Node.ELEMENT_NODE) return '';
  const etiqueta = nodo.tagName.toLowerCase();
  if (nodo.matches('.formula-matematica[data-latex]')) {
    return `$$\n${nodo.getAttribute('data-latex') || ''}\n$$\n\n`;
  }
  if (nodo.hasAttribute('data-salto-pagina')) return '\n\n---\n\n';
  const contenido = Array.from(nodo.childNodes).map(htmlANotaMarkdown).join('');
  if (etiqueta === 'br') return '\n';
  if (etiqueta === 'strong' || etiqueta === 'b') return `**${contenido}**`;
  if (etiqueta === 'em' || etiqueta === 'i') return `*${contenido}*`;
  if (etiqueta === 'u') return `<u>${contenido}</u>`;
  if (/^h[1-6]$/.test(etiqueta)) return `${'#'.repeat(Number(etiqueta[1]))} ${contenido.trim()}\n\n`;
  if (etiqueta === 'a') return `[${contenido}](${nodo.getAttribute('href') || ''})`;
  if (etiqueta === 'img') return `![${nodo.alt || 'imagen'}](${nodo.src})`;
  if (etiqueta === 'li') return `- ${contenido.trim()}\n`;
  if (etiqueta === 'tr') return `| ${Array.from(nodo.children).map(celda => celda.textContent.trim()).join(' | ')} |\n`;
  if (etiqueta === 'td' || etiqueta === 'th') return contenido;
  if (etiqueta === 'ul' || etiqueta === 'ol') return `${contenido}\n`;
  if (etiqueta === 'p' || etiqueta === 'div' || etiqueta === 'table') return `${contenido.trim()}\n\n`;
  return contenido;
}
