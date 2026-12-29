import { tr } from '../i18n';

// Respaldo protegido con contraseña: AES-256-GCM con clave derivada por PBKDF2.
// El campo «formato» hace que las versiones antiguas lo rechacen sin tocar nada.
export const FORMATO_CIFRADO = 'study-on-cifrado';
export const MIN_CLAVE_RESPALDO = 8;
export const MAX_CLAVE_RESPALDO = 200;
const ITERACIONES = 600000;

const aBase64 = bytes => {
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(binario);
};
const deBase64 = texto => Uint8Array.from(atob(texto), letra => letra.charCodeAt(0));

const derivar = async (clave, sal, iteraciones, uso) => {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteraciones }, base, { name: 'AES-GCM', length: 256 }, false, [uso]);
};

export const esRespaldoCifrado = texto => typeof texto === 'string' && texto.startsWith(`{"formato":"${FORMATO_CIFRADO}"`);

export const cifrarRespaldo = async (contenido, clave) => {
  if (typeof clave !== 'string' || clave.length < MIN_CLAVE_RESPALDO || clave.length > MAX_CLAVE_RESPALDO) {
    throw new Error(tr('La contraseña debe tener entre 8 y 200 caracteres.'));
  }
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const llave = await derivar(clave, sal, ITERACIONES, 'encrypt');
  const datos = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, new TextEncoder().encode(contenido)));
  return JSON.stringify({ formato: FORMATO_CIFRADO, version: 1, iteraciones: ITERACIONES, sal: aBase64(sal), iv: aBase64(iv), datos: aBase64(datos) });
};

export const descifrarRespaldo = async (texto, clave) => {
  try {
    const paquete = JSON.parse(texto);
    const { formato, version, iteraciones } = paquete;
    // El límite evita que un archivo manipulado deje la app calculando sin fin.
    if (formato !== FORMATO_CIFRADO || version !== 1 || !Number.isInteger(iteraciones) || iteraciones < 100000 || iteraciones > 2000000) throw new Error('formato');
    const llave = await derivar(clave, deBase64(paquete.sal), iteraciones, 'decrypt');
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deBase64(paquete.iv) }, llave, deBase64(paquete.datos));
    return new TextDecoder().decode(plano);
  } catch {
    throw new Error(tr('No se pudo abrir el respaldo. Comprueba la contraseña; si es correcta, el archivo está dañado.'));
  }
};
