import { tr } from '../i18n';
const LIMITE_RAMA = 12;
const LIMITE_HIJOS = 6;
const LIMITE_TEXTO = 120;
const LIMITE_JSON = 150000;

const nuevoIdMapa = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const textoLimitado = valor => String(valor ?? '').slice(0, LIMITE_TEXTO);

export const mapaMentalVacio = () => ({
  version: 1,
  centro: tr('Tema central'),
  ramas: [
    { id: nuevoIdMapa(), texto: tr('Idea principal 1'), hijos: [] },
    { id: nuevoIdMapa(), texto: tr('Idea principal 2'), hijos: [] },
    { id: nuevoIdMapa(), texto: tr('Idea principal 3'), hijos: [] }
  ]
});

export const validarMapaMental = modelo => {
  if (!modelo || typeof modelo !== 'object' || Array.isArray(modelo)) return tr('El mapa mental no tiene un formato válido.');
  if (modelo.version !== 1) return tr('La versión del mapa mental no es compatible.');
  if (typeof modelo.centro !== 'string' || !modelo.centro.trim()) return tr('Escribe un tema central para el mapa.');
  if (modelo.centro.length > LIMITE_TEXTO) return tr('El tema central no puede superar 120 caracteres.');
  if (!Array.isArray(modelo.ramas) || modelo.ramas.length > LIMITE_RAMA) return tr('El mapa admite hasta 12 ramas.');
  for (const rama of modelo.ramas) {
    if (!rama || typeof rama.texto !== 'string' || rama.texto.length > LIMITE_TEXTO) return tr('Cada idea principal debe tener un texto válido de hasta 120 caracteres.');
    if (!Array.isArray(rama.hijos) || rama.hijos.length > LIMITE_HIJOS) return tr('Cada rama admite hasta 6 subideas.');
    if (rama.hijos.some(hijo => !hijo || typeof hijo.texto !== 'string' || hijo.texto.length > LIMITE_TEXTO)) return tr('Cada subidea debe tener un texto válido de hasta 120 caracteres.');
  }
  return '';
};

export const normalizarMapaMental = modelo => {
  const origen = modelo && typeof modelo === 'object' && !Array.isArray(modelo) ? modelo : {};
  const ids = new Set();
  const idUnico = candidato => {
    let valor = String(candidato || '').slice(0, 40) || nuevoIdMapa();
    while (ids.has(valor)) valor = nuevoIdMapa();
    ids.add(valor);
    return valor;
  };
  const centro = textoLimitado(origen.centro).trim() || tr('Tema central');
  const ramas = (Array.isArray(origen.ramas) ? origen.ramas : []).slice(0, LIMITE_RAMA).map(rama => ({
    id: idUnico(rama?.id),
    texto: textoLimitado(rama?.texto),
    hijos: (Array.isArray(rama?.hijos) ? rama.hijos : []).slice(0, LIMITE_HIJOS).map(hijo => ({
      id: idUnico(hijo?.id),
      texto: textoLimitado(hijo?.texto)
    }))
  }));
  return { version: 1, centro, ramas };
};

export const validarJsonMapaMental = json => {
  if (typeof json !== 'string' || json.length > LIMITE_JSON) return false;
  try {
    return validarMapaMental(JSON.parse(json)) === '';
  } catch {
    return false;
  }
};

const escapar = texto => String(texto || '').replace(/[&<>"']/g, caracter => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[caracter]));

export const crearHtmlMapaMental = modeloEntrada => {
  const modelo = normalizarMapaMental(modeloEntrada);
  const ramasHtml = modelo.ramas.map(rama => `<div class="study-mindmap-branch"><span class="study-mindmap-label">${escapar(rama.texto || tr('Nueva rama'))}</span>${rama.hijos.some(hijo => hijo.texto.trim()) ? `<div class="study-mindmap-children">${rama.hijos.filter(hijo => hijo.texto.trim()).map(hijo => `<span class="study-mindmap-child">${escapar(hijo.texto)}</span>`).join('')}</div>` : ''}</div>`).join('');
  const datos = encodeURIComponent(JSON.stringify(modelo));
  return `<div class="study-mindmap" data-mindmap-json="${datos}"><div class="study-mindmap-center">${escapar(modelo.centro)}</div><div class="study-mindmap-branches">${ramasHtml}</div></div>`;
};

export const decodificarMapaMental = valor => {
  try {
    const codificado = String(valor || '');
    if (codificado.length > LIMITE_JSON * 3) return null;
    const json = decodeURIComponent(codificado);
    if (!validarJsonMapaMental(json)) return null;
    return normalizarMapaMental(JSON.parse(json));
  } catch {
    return null;
  }
};
