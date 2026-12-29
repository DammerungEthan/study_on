// El texto en español es la clave: en español no hay nada que buscar.
// El idioma se lee una sola vez, al cargar, y cambia al reiniciar la app;
// así no hay que recargar ventanas con cambios sin guardar.
import en from './en.json';
import pt from './pt.json';
import fr from './fr.json';
import de from './de.json';
import zh from './zh.json';
import ja from './ja.json';

const DICCIONARIOS = { en, pt, fr, de, zh, ja };
// Nombre en su propio idioma, formato regional, iniciales de lunes a domingo
// y aviso al elegirlo, escrito en ese idioma porque aún no está aplicado.
const AJUSTES = {
  es: ['Español', 'es-CO', 'LMXJVSD', 'Reinicia Study On para aplicar el idioma.'],
  en: ['English', 'en-US', 'MTWTFSS', 'Restart Study On to apply the language.'],
  pt: ['Português', 'pt-BR', 'STQQSSD', 'Reinicie o Study On para aplicar o idioma.'],
  fr: ['Français', 'fr-FR', 'LMMJVSD', 'Redémarrez Study On pour appliquer la langue.'],
  de: ['Deutsch', 'de-DE', 'MDMDFSS', 'Starte Study On neu, um die Sprache zu übernehmen.'],
  zh: ['简体中文', 'zh-CN', '一二三四五六日', '重启 Study On 后应用语言。'],
  ja: ['日本語', 'ja-JP', '月火水木金土日', 'Study On を再起動すると言語が切り替わります。']
};
export const IDIOMAS = Object.entries(AJUSTES).map(([valor, [nombre]]) => [valor, nombre]);
export const avisoReinicio = valor => AJUSTES[valor][3];
export const CLAVE_IDIOMA = 'study-on-idioma';

export const idiomaGuardado = () => {
  try {
    const valor = globalThis.localStorage?.getItem(CLAVE_IDIOMA);
    return DICCIONARIOS[valor] ? valor : 'es';
  } catch { return 'es'; }
};
export const guardarIdioma = valor => {
  try { globalThis.localStorage?.setItem(CLAVE_IDIOMA, valor); return true; } catch { return false; }
};

export const idioma = idiomaGuardado();
export const locale = AJUSTES[idioma][1];
export const INICIALES_DIAS = [...AJUSTES[idioma][2]];
// Sin esto, el chino y el japonés pueden dibujarse con la variante de otro idioma.
if (typeof document !== 'undefined') document.documentElement.lang = locale;

export const tr = (texto, ...valores) => {
  const base = DICCIONARIOS[idioma]?.[texto] ?? texto;
  return valores.length ? base.replace(/\{(\d+)\}/g, (_, indice) => String(valores[indice])) : base;
};
