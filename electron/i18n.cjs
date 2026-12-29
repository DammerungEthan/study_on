// Idioma del proceso de escritorio. La interfaz le avisa del idioma guardado al
// cargar; hasta entonces se usa el español, que también es la clave.
const DICCIONARIOS = Object.fromEntries(['en', 'pt', 'fr', 'de', 'zh', 'ja'].map(codigo => [codigo, require(`./idiomas/${codigo}.json`)]));
let idioma = 'es';

const fijarIdioma = valor => { idioma = DICCIONARIOS[valor] ? valor : 'es'; };
const tr = (texto, ...valores) => {
  const base = DICCIONARIOS[idioma]?.[texto] ?? texto;
  return valores.length ? base.replace(/\{(\d+)\}/g, (_, indice) => String(valores[indice])) : base;
};

module.exports = { tr, fijarIdioma };
