// Ancho de las columnas que se pueden arrastrar. Es una preferencia de este
// equipo y no de los datos: por eso no va en los respaldos.
const CLAVE = 'study-on-anchos-v1';
export const PANELES = {
  navegacion: { inicial: 240, minimo: 180, maximo: 380, fraccion: 0.26 },
  cuadernos: { inicial: 196, minimo: 150, maximo: 340, fraccion: 0.2 },
  materias: { inicial: 210, minimo: 170, maximo: 340, fraccion: 0.22 },
  notas: { inicial: 240, minimo: 190, maximo: 440, fraccion: 0.28 },
  mazos: { inicial: 304, minimo: 230, maximo: 520, fraccion: 0.42 }
};

// La fracción deja siempre sitio al contenido, aunque luego se achique la ventana.
export const limitesPanel = (panel, disponible) => {
  const { minimo, maximo, fraccion } = PANELES[panel];
  const tope = Number(disponible) > 0 ? Math.floor(disponible * fraccion) : maximo;
  return { minimo, maximo: Math.max(minimo, Math.min(maximo, tope)) };
};
export const ajustarAncho = (panel, ancho, disponible) => {
  const { minimo, maximo } = limitesPanel(panel, disponible);
  const valor = Number.isFinite(ancho) ? ancho : PANELES[panel].inicial;
  return Math.round(Math.max(minimo, Math.min(maximo, valor)));
};
export const leerAnchos = almacen => {
  try {
    const guardados = JSON.parse(almacen?.getItem(CLAVE) || '{}');
    return Object.fromEntries(Object.keys(PANELES).filter(panel => Number.isFinite(guardados?.[panel])).map(panel => [panel, guardados[panel]]));
  } catch { return {}; }
};
export const guardarAnchos = (anchos, almacen) => {
  try { almacen?.setItem(CLAVE, JSON.stringify(anchos)); } catch { /* Solo se pierde el ancho elegido. */ }
};
