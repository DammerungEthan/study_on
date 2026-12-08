export const MAX_FILAS_TABLA_NOTA = 30;
export const MAX_COLUMNAS_TABLA_NOTA = 12;
export const MAX_CELDAS_TABLA_NOTA = 120;

export function normalizarDimensionesTabla(filas, columnas) {
  const parsear = valor => Number.parseInt(String(valor ?? ''), 10) || 1;
  const filasSeguras = Math.max(1, Math.min(MAX_FILAS_TABLA_NOTA, parsear(filas)));
  const columnasSeguras = Math.max(1, Math.min(MAX_COLUMNAS_TABLA_NOTA, parsear(columnas)));
  const celdas = filasSeguras * columnasSeguras;
  if (celdas <= MAX_CELDAS_TABLA_NOTA) return { filas: filasSeguras, columnas: columnasSeguras, celdas };
  return { filas: Math.max(1, Math.floor(MAX_CELDAS_TABLA_NOTA / columnasSeguras)), columnas: columnasSeguras, celdas: Math.max(1, Math.floor(MAX_CELDAS_TABLA_NOTA / columnasSeguras)) * columnasSeguras };
}
