// Esquinas proporcionales al estilo elegido en «Bordes y botones».
// La hoja global define --curva (0 plano, 1 clásico, 1,5 moderno).
export const curva = radio => `calc(${radio}px * var(--curva, 1))`;
