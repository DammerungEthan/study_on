const { tr } = require('./i18n.cjs');
const texto = (valor, limite, etiqueta) => {
  if (typeof valor !== 'string' || !valor.trim() || valor.length > limite) throw new Error(tr('{0} no es válido.', etiqueta));
  return valor.trim();
};

function normalizarContextoNotasProyecto(entrada = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error(tr('El contexto de apuntes de proyecto no es válido.'));
  const fuente = entrada.proyecto;
  if (!fuente || typeof fuente !== 'object' || Array.isArray(fuente)) throw new Error(tr('El proyecto ya no está disponible.'));
  const proyectoId = texto(fuente.id, 160, 'El identificador de proyecto');
  const nombre = texto(fuente.nombre, 200, 'El nombre del proyecto');
  const bloques = [];
  const idsBloques = new Set();
  for (const bloque of (Array.isArray(fuente.bloques) ? fuente.bloques : []).slice(0, 2000)) {
    if (!bloque || typeof bloque !== 'object' || Array.isArray(bloque)) continue;
    const id = typeof bloque.id === 'string' && bloque.id.length <= 160 ? bloque.id : '';
    if (!id || idsBloques.has(id)) continue;
    idsBloques.add(id);
    bloques.push({ id, titulo: String(bloque.titulo || bloque.fecha || 'Bloque').slice(0, 200) });
  }
  const notas = [];
  const idsNotas = new Set();
  for (const nota of (Array.isArray(fuente.notas) ? fuente.notas : []).slice(0, 500)) {
    if (!nota || typeof nota !== 'object' || Array.isArray(nota)) continue;
    const id = typeof nota.id === 'string' && nota.id.length <= 160 ? nota.id : '';
    if (!id || idsNotas.has(id) || typeof nota.titulo !== 'string' || nota.titulo.length > 80) continue;
    idsNotas.add(id);
    notas.push({ id, titulo: nota.titulo, bloqueId: idsBloques.has(nota.bloqueId) ? nota.bloqueId : null, colorHoja: typeof nota.colorHoja === 'string' ? nota.colorHoja.slice(0, 30) : 'blanco', actualizadoEn: Number.isFinite(nota.actualizadoEn) ? nota.actualizadoEn : 0 });
  }
  const notaId = notas.some(nota => nota.id === entrada.notaId) ? entrada.notaId : notas[0]?.id || null;
  return {
    proyecto: { id: proyectoId, nombre, bloques, notas }, notaId,
    tema: typeof entrada.tema === 'string' && entrada.tema.length <= 80 ? entrada.tema : 'Violeta nocturno',
    estiloControles: ['clasico', 'plano', 'moderno'].includes(entrada.estiloControles) ? entrada.estiloControles : 'clasico',
    tipografia: ['lato', 'noto-sans', 'academica'].includes(entrada.tipografia) ? entrada.tipografia : 'lato',
    escalaTexto: Math.max(85, Math.min(125, Math.round(Number(entrada.escalaTexto) || 100))), reducirMovimiento: entrada.reducirMovimiento === true
  };
}

module.exports = { normalizarContextoNotasProyecto };
