// Búsqueda en todos los apuntes, sin dependencias y sin tocar el DOM.
const ENTIDADES = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

export const textoPlanoDeNota = html => String(html || '')
  .replace(/<span class="katex[\s\S]*?<\/math><\/span>/g, ' ')
  .replace(/<span class="katex-html"[\s\S]*?(?=<\/div>|<\/p>|$)/g, ' ')
  .replace(/<\/(p|div|li|h[1-6]|tr|td)>|<br\s*\/?>/gi, ' ')
  .replace(/<[^>]*>/g, '')
  .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, entidad => ENTIDADES[entidad])
  .replace(/\s+/g, ' ')
  .trim();

// Sin tildes ni mayúsculas: «calculo» encuentra «Cálculo».
export const plegar = texto => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Convertir el HTML de cada nota es lo caro: se recuerda mientras no cambie.
const recordados = new Map();
const prepararTexto = (id, html) => {
  let previo = recordados.get(id);
  if (!previo || previo.html !== html) {
    const texto = textoPlanoDeNota(html);
    previo = { html, texto, plegado: plegar(texto) };
    recordados.set(id, previo);
  }
  return previo;
};

export const reunirNotas = (semestres = [], proyectos = [], contenidos = {}) => {
  const notas = [];
  const agregar = (nota, origen) => {
    const { texto, plegado } = prepararTexto(nota.id, contenidos[nota.id] ?? nota.contenido ?? '');
    const titulo = nota.titulo || 'Sin título';
    notas.push({
      ...origen, id: nota.id, titulo, texto, plegado,
      indice: `${plegar(titulo)} ${plegar(origen.origen)} ${plegado}`,
      carpetaId: nota.carpetaId || null,
      fecha: Number(nota.actualizadoEn) || Number(nota.creadoEn) || 0
    });
  };
  for (const semestre of semestres) for (const asignatura of semestre.asignaturas || []) {
    const origen = { tipo: 'asignatura', asignaturaId: asignatura.id, origen: asignatura.nombre };
    const lista = Array.isArray(asignatura.notas) ? asignatura.notas
      : asignatura.apuntes ? [{ id: 'nota-anterior', titulo: 'Apuntes', contenido: asignatura.apuntes }] : [];
    lista.forEach(nota => agregar(nota, origen));
  }
  for (const proyecto of proyectos) for (const nota of proyecto.notas || []) {
    agregar(nota, { tipo: 'proyecto', proyectoId: proyecto.id, origen: proyecto.nombre });
  }
  return notas.sort((a, b) => b.fecha - a.fecha);
};

const fragmento = (nota, palabra) => {
  // Plegar no cambia la longitud en español, así que las posiciones coinciden.
  const posicion = palabra ? nota.plegado.indexOf(palabra) : -1;
  const inicio = Math.max(0, posicion - 40);
  const recorte = nota.texto.slice(inicio, inicio + 140);
  return `${inicio ? '…' : ''}${recorte}${nota.texto.length > inicio + 140 ? '…' : ''}`;
};

// Todas las palabras deben aparecer; las coincidencias en el título van primero.
export const buscarNotas = (notas, consulta = '') => {
  const palabras = plegar(consulta).split(/\s+/).filter(Boolean);
  const halladas = notas.filter(nota => palabras.every(palabra => nota.indice.includes(palabra)));
  if (palabras.length) {
    const enTitulo = nota => palabras.every(palabra => plegar(nota.titulo).includes(palabra)) ? 1 : 0;
    halladas.sort((a, b) => enTitulo(b) - enTitulo(a));
  }
  return halladas.map(nota => ({ ...nota, fragmento: fragmento(nota, palabras.find(palabra => nota.plegado.includes(palabra))) }));
};
