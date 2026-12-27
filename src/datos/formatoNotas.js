// El editor guarda siempre HTML. Las notas creadas antes de marcar `formato`
// se reconocen por las etiquetas o entidades que produce el propio editor.
const MARCAS_EDITOR = /<\/?(a|b|blockquote|br|code|div|em|font|h[1-6]|i|img|li|ol|p|pre|span|strong|sub|sup|table|tbody|td|th|tr|u|ul)(\s[^<>]*)?\/?>|&(nbsp|lt|gt|amp|quot);/i;

export const esNotaHtml = nota => nota?.formato === 'html' || MARCAS_EDITOR.test(String(nota?.contenido || ''));
