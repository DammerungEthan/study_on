export const MAX_BYTES_IMAGEN_TARJETA = 2 * 1024 * 1024;
export const MAX_IMAGENES_POR_LADO_TARJETA = 4;
export const MAX_BYTES_MEDIOS_POR_TARJETA = 8 * 1024 * 1024;
const bytesDeImagen = dataUrl => Math.floor((dataUrl.slice(dataUrl.indexOf(',') + 1).length * 3) / 4);
const esDataUrlImagen = valor => typeof valor === 'string'
  && /^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]*={0,2}$/.test(valor);

export function validarImagenesTarjeta(imagenesPregunta = [], imagenesRespuesta = []) {
  const normalizar = (imagenes, etiqueta) => {
    if (!Array.isArray(imagenes) || imagenes.length > MAX_IMAGENES_POR_LADO_TARJETA) throw new Error(`${etiqueta} supera el máximo de ${MAX_IMAGENES_POR_LADO_TARJETA} imágenes.`);
    for (const imagen of imagenes) {
      if (!esDataUrlImagen(imagen)) throw new Error(`${etiqueta} contiene un formato de imagen no permitido.`);
      if (bytesDeImagen(imagen) > MAX_BYTES_IMAGEN_TARJETA) throw new Error('Cada imagen de tarjeta debe ocupar como máximo 2 MB.');
    }
    return imagenes.slice();
  };
  const pregunta = normalizar(imagenesPregunta, 'La pregunta');
  const respuesta = normalizar(imagenesRespuesta, 'La respuesta');
  const total = [...pregunta, ...respuesta].reduce((bytes, imagen) => bytes + bytesDeImagen(imagen), 0);
  if (total > MAX_BYTES_MEDIOS_POR_TARJETA) throw new Error('Las imágenes de una tarjeta no pueden superar 8 MB en total.');
  return { imagenesPregunta: pregunta, imagenesRespuesta: respuesta };
}

export function normalizarImagenesTarjeta(imagenes) {
  if (!Array.isArray(imagenes)) return [];
  return imagenes.filter(esDataUrlImagen).filter(imagen => bytesDeImagen(imagen) <= MAX_BYTES_IMAGEN_TARJETA).slice(0, MAX_IMAGENES_POR_LADO_TARJETA);
}
