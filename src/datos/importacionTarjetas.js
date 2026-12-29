import { tr } from '../i18n';
export const LIMITE_ARCHIVO_IMPORTACION_TARJETAS = 2 * 1024 * 1024;
export const LIMITE_FILAS_IMPORTACION_TARJETAS = 5000;
export const SEPARADORES_IMPORTACION = [',', ';', '\t', '|'];
const TIPOS_EJERCICIO = ['recordar', 'explicar', 'comparar', 'resolver', 'aplicar'];

export function parsearTextoTabular(contenido, separador = ',') {
  if (typeof contenido !== 'string') throw new Error(tr('El archivo no contiene texto UTF-8 válido.'));
  if (typeof separador !== 'string' || separador.length !== 1 || ['"', '\r', '\n'].includes(separador)) throw new Error(tr('El separador debe ser un carácter.'));
  const texto = contenido.replace(/^\uFEFF/, '');
  const filas = [];
  let fila = [];
  let campo = '';
  let dentroComillas = false;
  let comillaCerrada = false;
  const guardarCampo = () => { fila.push(campo); campo = ''; comillaCerrada = false; };
  const guardarFila = () => {
    guardarCampo();
    const vacia = fila.every(valor => !valor.trim());
    const comentario = (fila[0] || '').trimStart().startsWith('#');
    if (!vacia && !comentario) {
      if (fila.length > 40) throw new Error(tr('Una fila supera el límite de 40 columnas.'));
      filas.push(fila);
      if (filas.length > LIMITE_FILAS_IMPORTACION_TARJETAS) throw new Error(tr('El archivo supera el límite de 5.000 filas.'));
    }
    fila = [];
  };
  for (let indice = 0; indice < texto.length; indice += 1) {
    const caracter = texto[indice];
    if (dentroComillas) {
      if (caracter === '"' && texto[indice + 1] === '"') { campo += '"'; indice += 1; }
      else if (caracter === '"') { dentroComillas = false; comillaCerrada = true; }
      else campo += caracter;
      continue;
    }
    if (comillaCerrada) {
      if (caracter === separador) guardarCampo();
      else if (caracter === '\n' || caracter === '\r') {
        if (caracter === '\r' && texto[indice + 1] === '\n') indice += 1;
        guardarFila();
      } else if (!/\s/.test(caracter)) throw new Error(tr('Hay texto inesperado después de cerrar comillas.'));
      continue;
    }
    if (caracter === '"' && campo.length === 0) dentroComillas = true;
    else if (caracter === '"' ) throw new Error(tr('Hay comillas dentro de un campo sin escapar.'));
    else if (caracter === separador) guardarCampo();
    else if (caracter === '\n' || caracter === '\r') {
      if (caracter === '\r' && texto[indice + 1] === '\n') indice += 1;
      guardarFila();
    } else campo += caracter;
  }
  if (dentroComillas) throw new Error(tr('El archivo termina dentro de un campo entrecomillado.'));
  if (campo.length || fila.length || comillaCerrada) guardarFila();
  return filas;
}

export function detectarSeparadorImportacion(contenido) {
  const puntuaciones = SEPARADORES_IMPORTACION.map(separador => {
    try {
      const filas = parsearTextoTabular(contenido, separador).slice(0, 30);
      const anchos = filas.map(fila => fila.length).filter(ancho => ancho > 1);
      if (!anchos.length) return { separador, puntuacion: 0 };
      const frecuencias = new Map();
      anchos.forEach(ancho => frecuencias.set(ancho, (frecuencias.get(ancho) || 0) + 1));
      const maxFrecuencia = Math.max(...frecuencias.values());
      const consistencia = maxFrecuencia / anchos.length;
      return { separador, puntuacion: anchos.length * 10 * consistencia + (anchos.length === filas.length ? 2 : 0) };
    } catch { return { separador, puntuacion: -1 }; }
  }).sort((a, b) => b.puntuacion - a.puntuacion);
  return {
    separador: puntuaciones[0]?.puntuacion > 0 ? puntuaciones[0].separador : ',',
    ambiguo: !puntuaciones[0] || puntuaciones[0].puntuacion <= 0 || puntuaciones[0].puntuacion === puntuaciones[1]?.puntuacion
  };
}

const normalizarDuplicado = texto => String(texto || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

export function previsualizarImportacionTarjetas({
  filas, encabezado = false, columnas = {}, asignatura, notas = [], preguntasExistentes = [], politica = 'ignorar'
}) {
  if (!Array.isArray(filas) || !asignatura?.id) throw new Error(tr('Selecciona una asignatura antes de previsualizar la importación.'));
  if (!['ignorar', 'actualizar', 'nueva'].includes(politica)) throw new Error(tr('La política de duplicados no es válida.'));
  const inicio = encabezado ? 1 : 0;
  const indicePregunta = Number(columnas.pregunta);
  const indiceRespuesta = Number(columnas.respuesta);
  if (!Number.isInteger(indicePregunta) || !Number.isInteger(indiceRespuesta) || indicePregunta === indiceRespuesta) throw new Error(tr('Selecciona columnas distintas para pregunta y respuesta.'));
  const notaIndice = columnas.nota === '' || columnas.nota === null || columnas.nota === undefined ? null : Number(columnas.nota);
  const indiceTema = columnas.tema === '' || columnas.tema === null || columnas.tema === undefined ? null : Number(columnas.tema);
  const indicePista = columnas.pista === '' || columnas.pista === null || columnas.pista === undefined ? null : Number(columnas.pista);
  const indiceTipo = columnas.tipoEjercicio === '' || columnas.tipoEjercicio === null || columnas.tipoEjercicio === undefined ? null : Number(columnas.tipoEjercicio);
  const existentesPorClave = new Map();
  for (const pregunta of preguntasExistentes) {
    const clave = normalizarDuplicado(pregunta.pregunta);
    if (clave && !existentesPorClave.has(clave)) existentesPorClave.set(clave, pregunta);
  }
  const operaciones = new Map();
  const clavesNuevas = new Map();
  const errores = [];
  let ignoradas = 0;
  const filasMuestra = [];
  for (let indice = inicio; indice < filas.length; indice += 1) {
    const fila = filas[indice];
    const numeroFila = indice + 1;
    const textoPregunta = String(fila[indicePregunta] || '').trim();
    const textoRespuesta = String(fila[indiceRespuesta] || '').trim();
    const pista = indicePista === null ? '' : String(fila[indicePista] || '').trim();
    const valorTipo = indiceTipo === null ? '' : String(fila[indiceTipo] || '').trim().toLocaleLowerCase();
    const tipoEjercicio = valorTipo || 'recordar';
    let nota = null;
    let problema = '';
    if (!textoPregunta || !textoRespuesta) problema = tr('Falta pregunta o respuesta.');
    else if (textoPregunta.length > 10000 || textoRespuesta.length > 20000) problema = tr('Pregunta o respuesta supera el límite de texto.');
    else if (indiceTema !== null && String(fila[indiceTema] || '').trim().length > 200) problema = tr('El tema supera 200 caracteres.');
    else if (pista.length > 1000) problema = tr('La pista supera 1.000 caracteres.');
    else if (!TIPOS_EJERCICIO.includes(tipoEjercicio)) problema = tr('El tipo de ejercicio no es válido; usa recordar, explicar, comparar, resolver o aplicar.');
    if (!problema && notaIndice !== null && String(fila[notaIndice] || '').trim()) {
      const valorNota = String(fila[notaIndice]).trim();
      const candidatas = notas.filter(item => item.id === valorNota || item.titulo.trim().toLocaleLowerCase() === valorNota.toLocaleLowerCase());
      if (candidatas.length !== 1) problema = tr('La nota no existe o el título es ambiguo en esta asignatura.');
      else nota = candidatas[0];
    }
    const registro = {
      numeroFila, pregunta: textoPregunta, respuesta: textoRespuesta,
      tema: indiceTema === null ? '' : String(fila[indiceTema] || '').trim(),
      pista, tipoEjercicio,
      notaId: nota?.id || null, notaTitulo: nota?.titulo || '', problema
    };
    if (!filasMuestra.length || filasMuestra.length < 8) filasMuestra.push(registro);
    if (problema) { errores.push(registro); continue; }
    const clave = normalizarDuplicado(textoPregunta);
    const existente = existentesPorClave.get(clave);
    const operacion = { tipo: existente ? 'actualizar' : 'crear', preguntaId: existente?.id, asignaturaId: asignatura.id, notaId: nota?.id || null, tema: registro.tema, pista, tipoEjercicio, pregunta: textoPregunta, respuesta: textoRespuesta };
    const duplicadoNuevo = clavesNuevas.get(clave);
    registro.duplicado = Boolean(existente || duplicadoNuevo);
    registro.accionDuplicado = !registro.duplicado ? '' : politica === 'ignorar' ? tr('Se ignorará') : politica === 'actualizar' ? tr('Se actualizará conservando el progreso') : tr('Se añadirá como tarjeta nueva');
    const claveOperacion = existente ? 'existente:' + existente.id : duplicadoNuevo || 'nueva:' + numeroFila;
    if ((existente || duplicadoNuevo) && politica === 'ignorar') { ignoradas += 1; continue; }
    if ((existente || duplicadoNuevo) && politica === 'actualizar') {
      const anterior = operaciones.get(claveOperacion);
      operaciones.set(claveOperacion, { ...anterior, ...operacion, tipo: anterior.tipo, preguntaId: anterior.preguntaId });
      continue;
    }
    const llave = 'nueva:' + numeroFila;
    operaciones.set(llave, operacion);
    if (!existente && !clavesNuevas.has(clave)) clavesNuevas.set(clave, llave);
    if (!existente && politica === 'nueva') clavesNuevas.set(clave + '\u0000' + numeroFila, llave);
  }
  const listaOperaciones = [...operaciones.values()];
  return {
    operaciones: listaOperaciones,
    errores,
    muestra: filasMuestra,
    conteo: {
      crear: listaOperaciones.filter(item => item.tipo === 'crear').length,
      actualizar: listaOperaciones.filter(item => item.tipo === 'actualizar').length,
      ignorar: ignoradas,
      errores: errores.length
    }
  };
}
