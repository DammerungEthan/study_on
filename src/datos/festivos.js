// Festivos para los calendarios. El cálculo lo hace el proceso de escritorio.
import { useEffect, useState } from 'react';
import { idioma, locale } from '../i18n';

const api = () => (typeof window !== 'undefined' ? window.electronAPI : null);

export const nombreDePais = codigo => {
  try { return new Intl.DisplayNames([locale], { type: 'region' }).of(codigo); } catch { return codigo; }
};

// `pais` es 'auto', 'no' o un código de dos letras. Devuelve los festivos y el país que se aplicó.
export function useFestivos(pais = 'auto', region = '', anios = []) {
  const [resultado, setResultado] = useState({ pais: '', festivos: [] });
  const clave = [...new Set(anios)].sort().join(',');
  useEffect(() => {
    let vigente = true;
    api()?.festivos?.({ pais, region, anios: clave.split(',').map(Number), idioma })
      .then(siguiente => { if (vigente && siguiente) setResultado(siguiente); })
      .catch(error => console.error('No se pudieron cargar los festivos.', error?.name || 'Error'));
    return () => { vigente = false; };
  }, [pais, region, clave]);
  return resultado;
}
