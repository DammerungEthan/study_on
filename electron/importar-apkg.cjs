const { tr } = require('./i18n.cjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { inflateRawSync } = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');

const MAX_BYTES_APKG = 75 * 1024 * 1024;
const MAX_ENTRADAS_APKG = 6000;
const MAX_BYTES_EXPANDIDOS = 100 * 1024 * 1024;
const MAX_BYTES_COLECCION = 50 * 1024 * 1024;
const MAX_BYTES_MEDIA_TARJETA = 2 * 1024 * 1024;
const MAX_BYTES_MEDIA_TOTAL = 20 * 1024 * 1024;
const MAX_TARJETAS = 5000;

const crcTabla = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let valor = n;
    for (let bit = 0; bit < 8; bit += 1) valor = valor & 1 ? 0xedb88320 ^ (valor >>> 1) : valor >>> 1;
    tabla[n] = valor >>> 0;
  }
  return tabla;
})();

const crc32 = datos => {
  let crc = 0xffffffff;
  for (const byte of datos) crc = crcTabla[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

function leerEntradasZip(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22 || buffer.length > MAX_BYTES_APKG) throw new Error(tr('El archivo .apkg está vacío o supera el límite de 75 MB.'));
  let eocd = -1;
  for (let indice = buffer.length - 22; indice >= Math.max(0, buffer.length - 65557); indice -= 1) {
    if (buffer.readUInt32LE(indice) === 0x06054b50) { eocd = indice; break; }
  }
  if (eocd < 0) throw new Error(tr('El archivo .apkg no contiene un ZIP válido.'));
  const entradas = buffer.readUInt16LE(eocd + 10);
  const bytesDirectorio = buffer.readUInt32LE(eocd + 12);
  const inicioDirectorio = buffer.readUInt32LE(eocd + 16);
  if (entradas > MAX_ENTRADAS_APKG || inicioDirectorio + bytesDirectorio > eocd) throw new Error(tr('El mazo supera los límites de archivos o tiene un índice dañado.'));
  const salida = new Map();
  let cursor = inicioDirectorio;
  let bytesExpand = 0;
  for (let indice = 0; indice < entradas; indice += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error(tr('El índice del mazo está dañado.'));
    const metodo = buffer.readUInt16LE(cursor + 10);
    const crcEsperado = buffer.readUInt32LE(cursor + 16);
    const bytesComprimidos = buffer.readUInt32LE(cursor + 20);
    const bytesOriginales = buffer.readUInt32LE(cursor + 24);
    const largoNombre = buffer.readUInt16LE(cursor + 28);
    const largoExtra = buffer.readUInt16LE(cursor + 30);
    const largoComentario = buffer.readUInt16LE(cursor + 32);
    const inicioLocal = buffer.readUInt32LE(cursor + 42);
    const finRegistro = cursor + 46 + largoNombre + largoExtra + largoComentario;
    if (finRegistro > buffer.length) throw new Error(tr('El índice del mazo está incompleto.'));
    const nombre = buffer.subarray(cursor + 46, cursor + 46 + largoNombre).toString('utf8');
    cursor = finRegistro;
    if (!nombre || nombre.includes('\\') || nombre.startsWith('/') || nombre.split('/').includes('..')) throw new Error(tr('El mazo contiene una ruta de archivo no permitida.'));
    if (bytesOriginales > MAX_BYTES_EXPANDIDOS || bytesComprimidos > buffer.length || bytesExpand + bytesOriginales > MAX_BYTES_EXPANDIDOS) throw new Error(tr('El contenido expandido del mazo supera 100 MB.'));
    bytesExpand += bytesOriginales;
    if (nombre.endsWith('/')) continue;
    if (metodo !== 0 && metodo !== 8) throw new Error(tr('El mazo usa un método de compresión no compatible.'));
    if (inicioLocal + 30 > buffer.length || buffer.readUInt32LE(inicioLocal) !== 0x04034b50) throw new Error(tr('Un archivo interno del mazo está dañado.'));
    const nombreLocal = buffer.readUInt16LE(inicioLocal + 26);
    const extraLocal = buffer.readUInt16LE(inicioLocal + 28);
    const inicioDatos = inicioLocal + 30 + nombreLocal + extraLocal;
    const finDatos = inicioDatos + bytesComprimidos;
    if (finDatos > buffer.length) throw new Error(tr('Un archivo interno del mazo está incompleto.'));
    const comprimido = buffer.subarray(inicioDatos, finDatos);
    const datos = metodo === 0 ? Buffer.from(comprimido) : inflateRawSync(comprimido, { maxOutputLength: bytesOriginales });
    if (datos.length !== bytesOriginales || crc32(datos) !== crcEsperado) throw new Error(tr('Un archivo interno del mazo no superó la comprobación de integridad.'));
    salida.set(nombre, datos);
  }
  return salida;
}

const mimeImagen = buffer => {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 6 && /^GIF8[79]a$/.test(buffer.subarray(0, 6).toString('ascii'))) return 'image/gif';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
};

const htmlAtexto = html => String(html || '')
  .replace(/<(script|style|iframe|object|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
  .replace(/<img\b[^>]*>/gi, ' ')
  .replace(/<br\s*\/?>|<\/(?:div|p|li|tr|h[1-6])\s*>/gi, '\n')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;|&#160;/gi, ' ')
  .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&amp;/gi, '&')
  .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();

function extraerOclusiones(html, orden) {
  const resultado = [];
  const patron = /\{\{c(\d+)::image-occlusion:(rect|ellipse|polygon|text):([^}]*)\}\}/gi;
  for (const [, numero, tipo, datos] of String(html || '').matchAll(patron)) {
    if (Number(numero) !== orden + 1 || resultado.length >= 100) continue;
    const valores = Object.fromEntries(datos.split(/(?<!\\):/).map(par => {
      const separador = par.indexOf('=');
      return separador < 0 ? ['', ''] : [par.slice(0, separador), par.slice(separador + 1)];
    }));
    const numeroSeguro = (clave, defecto = 0) => {
      const valor = Number(valores[clave]);
      return Number.isFinite(valor) ? Math.max(0, Math.min(1, valor)) : defecto;
    };
    const top = numeroSeguro('top');
    const left = numeroSeguro('left');
    let width = numeroSeguro('width');
    let height = numeroSeguro('height');
    const rx = numeroSeguro('rx');
    const ry = numeroSeguro('ry');
    if (tipo === 'ellipse') { width ||= Math.min(1 - left, rx * 2); height ||= Math.min(1 - top, ry * 2); }
    const points = tipo === 'polygon'
      ? String(valores.points || '').trim().split(/\s+/).slice(0, 200).map(par => {
        const [x, y] = par.split(',').map(Number);
        return Number.isFinite(x) && Number.isFinite(y) ? { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) } : null;
      }).filter(Boolean)
      : [];
    const angle = Number(valores.angle);
    if (tipo === 'polygon' && points.length >= 3) {
      const minX = Math.min(...points.map(p => p.x)); const maxX = Math.max(...points.map(p => p.x));
      const minY = Math.min(...points.map(p => p.y)); const maxY = Math.max(...points.map(p => p.y));
      width ||= maxX - minX; height ||= maxY - minY;
    }
    resultado.push({ tipo, top, left, width, height, rx, ry, points, angle: Number.isFinite(angle) ? Math.max(-360, Math.min(360, angle)) : 0, texto: String(valores.text || '').replace(/\\:/g, ':').slice(0, 300) });
  }
  return resultado;
}

function extraerImagenes(html, media, consumo) {
  const imagenes = [];
  const omitidas = [];
  const vistasLado = new Set();
  const expresion = /<img\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1[^>]*>/gi;
  for (const coincidencia of String(html || '').matchAll(expresion)) {
    const nombre = coincidencia[2].split(/[?#]/, 1)[0].replace(/^\.\//, '');
    if (!nombre || nombre.includes('..') || nombre.includes('\\')) { omitidas.push('ruta'); continue; }
    const bytes = media.get(nombre);
    const mime = bytes && mimeImagen(bytes);
    if (!bytes || !mime || bytes.length > MAX_BYTES_MEDIA_TARJETA || consumo.bytes + bytes.length > MAX_BYTES_MEDIA_TOTAL || imagenes.length >= 4) {
      omitidas.push(!mime ? 'formato' : 'límite');
      continue;
    }
    if (vistasLado.has(nombre)) continue;
    vistasLado.add(nombre);
    consumo.bytes += bytes.length;
    imagenes.push(`data:${mime};base64,${bytes.toString('base64')}`);
  }
  return { imagenes, omitidas };
}

function importarApkg(buffer, { directorioTemporal = os.tmpdir(), crearBase = archivo => new DatabaseSync(archivo, { readOnly: true }) } = {}) {
  const entradas = leerEntradasZip(buffer);
  const archivoColeccion = entradas.get('collection.anki21') || entradas.get('collection.anki2');
  if (!archivoColeccion || archivoColeccion.length > MAX_BYTES_COLECCION) throw new Error(tr('El .apkg no incluye una colección Anki compatible o supera 50 MB.'));
  const entradaMedia = entradas.get('media');
  if (!entradaMedia || entradaMedia.length > 5 * 1024 * 1024) throw new Error(tr('El .apkg no tiene un índice de medios válido.'));
  let mapaMedia;
  try { mapaMedia = JSON.parse(entradaMedia.toString('utf8')); } catch { throw new Error(tr('El índice de medios del .apkg está dañado.')); }
  if (!mapaMedia || typeof mapaMedia !== 'object' || Array.isArray(mapaMedia) || Object.keys(mapaMedia).length > 5000) throw new Error(tr('El índice de medios supera el límite permitido.'));
  const media = new Map();
  for (const [id, nombre] of Object.entries(mapaMedia)) {
    if (!/^\d{1,10}$/.test(id) || typeof nombre !== 'string' || nombre.length > 300 || nombre.includes('..') || nombre.includes('\\')) continue;
    const archivo = entradas.get(id);
    if (archivo) media.set(nombre, archivo);
  }

  let carpetaTemporal;
  let db;
  try {
    carpetaTemporal = fs.mkdtempSync(path.join(directorioTemporal, 'study-on-apkg-'));
    fs.chmodSync(carpetaTemporal, 0o700);
    const archivo = path.join(carpetaTemporal, 'collection.sqlite');
    fs.writeFileSync(archivo, archivoColeccion, { mode: 0o600, flag: 'wx' });
    db = crearBase(archivo);
    db.exec('PRAGMA query_only=ON;');
    const filaCol = db.prepare('SELECT models FROM col LIMIT 1').get();
    const modelos = JSON.parse(filaCol?.models || '{}');
    const notas = db.prepare('SELECT id, mid, flds, tags FROM notes ORDER BY id DESC LIMIT ?').all(MAX_TARJETAS + 1);
    if (notas.length > MAX_TARJETAS) throw new Error(tr('El mazo supera el límite de 5.000 notas; divídelo antes de importarlo.'));
    const consultaTarjetas = db.prepare('SELECT DISTINCT ord FROM cards WHERE nid=? ORDER BY ord');
    const consumo = { bytes: 0 };
    const tarjetas = [];
    const mediosOmitidos = new Set();
    let notasOmitidas = 0;
    for (const nota of notas) {
      const modelo = modelos[String(nota.mid)];
      const campos = Array.isArray(modelo?.flds) ? modelo.flds.map(campo => String(campo.name || '')) : [];
      const valores = String(nota.flds || '').split('\x1f');
      const indiceOclusion = valores.findIndex(valor => /image-occlusion:/i.test(valor));
      const oclusionNativa = indiceOclusion >= 0;
      const indicePregunta = campos.findIndex(nombre => /^(front|question|pregunta|text)$/i.test(nombre));
      const indiceRespuesta = campos.findIndex(nombre => /^(back|answer|respuesta|extra)$/i.test(nombre));
      const indiceImagen = campos.findIndex((nombre, indice) => indice !== indiceOclusion && /^(image|picture|imagen)$/i.test(nombre) && /<img\b/i.test(valores[indice] || ''));
      const idxP = oclusionNativa ? indiceOclusion : indicePregunta >= 0 ? indicePregunta : 0;
      const idxR = indiceRespuesta >= 0 && indiceRespuesta !== idxP ? indiceRespuesta : (idxP === 0 ? 1 : 0);
      if (!modelo || valores.length < 2 || (!oclusionNativa && (!String(valores[idxP] || '').trim() || !String(valores[idxR] || '').trim()))) { notasOmitidas += 1; continue; }
      let ordenes = [];
      try { ordenes = consultaTarjetas.all(nota.id).map(fila => Number(fila.ord)).filter(Number.isInteger); } catch {}
      if (!ordenes.length) ordenes = [0];
      for (const orden of ordenes) {
        if (tarjetas.length >= MAX_TARJETAS) throw new Error(tr('El mazo genera más de 5.000 tarjetas; divídelo antes de importarlo.'));
        const oclusionesPregunta = oclusionNativa ? extraerOclusiones(valores[idxP], orden) : [];
        let preguntaHtml = oclusionNativa ? (indiceImagen >= 0 ? valores[indiceImagen] : valores[idxR] || '') : valores[idxP];
        let respuestaHtml = oclusionNativa ? `${valores[idxR] || ''}${indiceImagen >= 0 ? valores[indiceImagen] : ''}` : valores[idxR];
        if (oclusionNativa) {
          preguntaHtml = `${preguntaHtml}<p>Identifica lo que cubre cada zona marcada.</p>`;
          const textos = oclusionesPregunta.map(item => item.texto).filter(Boolean);
          respuestaHtml = `${respuestaHtml}<p>${textos.length ? textos.join(' · ') : 'Comprueba la región marcada en la imagen original.'}</p>`;
        }
        if (Number(modelo.type) === 1) {
          const cloze = new RegExp(`\\{\\{c${orden + 1}::([\\s\\S]*?)(?:::[\\s\\S]*?)?\\}\\}`, 'g');
          const respuestaCloze = preguntaHtml.replace(cloze, '$1');
          preguntaHtml = preguntaHtml.replace(cloze, '[…]');
          respuestaHtml = `${respuestaHtml}\n${respuestaCloze}`;
        }
        const pImgs = extraerImagenes(preguntaHtml, media, consumo);
        const rImgs = extraerImagenes(respuestaHtml, media, consumo);
        [...pImgs.omitidas, ...rImgs.omitidas].forEach(valor => mediosOmitidos.add(valor));
        let bytesTarjeta = [...pImgs.imagenes, ...rImgs.imagenes].reduce((total, src) => total + Math.floor((src.slice(src.indexOf(',') + 1).length * 3) / 4), 0);
        while (bytesTarjeta > 8 * 1024 * 1024 && rImgs.imagenes.length) {
          const removida = rImgs.imagenes.pop();
          bytesTarjeta -= Math.floor((removida.slice(removida.indexOf(',') + 1).length * 3) / 4);
          mediosOmitidos.add('límite de imágenes por tarjeta');
        }
        const pregunta = htmlAtexto(preguntaHtml);
        const respuesta = htmlAtexto(respuestaHtml);
        if (!pregunta || !respuesta || pregunta.length > 10000 || respuesta.length > 20000) { notasOmitidas += 1; continue; }
        tarjetas.push({
          pregunta, respuesta,
          tema: String(nota.tags || '').trim().split(/\s+/).slice(0, 6).join(' ').slice(0, 200),
          pista: '', tipoEjercicio: 'recordar',
          imagenesPregunta: pImgs.imagenes, imagenesRespuesta: rImgs.imagenes,
          oclusionesPregunta,
          etiquetaAnki: modelo.name ? String(modelo.name).slice(0, 80) : ''
        });
      }
    }
    if (!tarjetas.length) throw new Error(tr('No se encontraron tarjetas compatibles con pregunta y respuesta en el .apkg.'));
    return { tarjetas, notasOmitidas, mediosOmitidos: [...mediosOmitidos], nombreMazo: 'Mazo Anki' };
  } finally {
    try { db?.close(); } catch {}
    if (carpetaTemporal) try { fs.rmSync(carpetaTemporal, { recursive: true, force: true }); } catch {}
  }
}

module.exports = { importarApkg, leerEntradasZip, htmlAtexto, mimeImagen, extraerOclusiones, MAX_BYTES_APKG, MAX_BYTES_MEDIA_TARJETA, MAX_TARJETAS };
