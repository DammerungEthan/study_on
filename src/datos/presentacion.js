import { tr } from '../i18n';
export const TIPOGRAFIAS = [
  { id: 'lato', nombre: 'Lato', descripcion: tr('Moderna y nítida'), familia: 'Lato, "Noto Sans", sans-serif' },
  { id: 'noto-sans', nombre: 'Noto Sans', descripcion: tr('Neutra y funcional'), familia: '"Noto Sans", Arial, sans-serif' },
  { id: 'academica', nombre: 'Noto Serif', descripcion: tr('Editorial y académica'), familia: '"Noto Serif", "DejaVu Serif", serif' }
];

export const ESTILOS_CONTROLES = [
  { id: 'clasico', curva: 1, nombre: tr('Clásico'), descripcion: tr('Equilibrado y redondeado'), radioPanel: 16, radioDialogo: 14, radioControl: 10, radioSutil: 11, anchoBorde: 1, bordeAcento: false, sombra: 0.1, radioSombra: 14, elevacion: 2, altoBoton: 36 },
  { id: 'plano', curva: 0, nombre: tr('Plano rectangular'), descripcion: tr('Sin radios, sombras ni bordes marcados'), radioPanel: 0, radioDialogo: 0, radioControl: 0, radioSutil: 0, anchoBorde: 0, bordeAcento: false, sombra: 0, radioSombra: 0, elevacion: 0, altoBoton: 36 },
  { id: 'moderno', curva: 1.5, nombre: tr('Moderno'), descripcion: tr('Curvas amplias y superficies ligeras'), radioPanel: 24, radioDialogo: 20, radioControl: 16, radioSutil: 18, anchoBorde: 1, bordeAcento: false, sombra: 0.16, radioSombra: 20, elevacion: 4, altoBoton: 42 }
];

export const obtenerTipografia = id => TIPOGRAFIAS.find(opcion => opcion.id === id) || TIPOGRAFIAS[0];
export const obtenerEstiloControles = id => ESTILOS_CONTROLES.find(opcion => opcion.id === id) || ESTILOS_CONTROLES[0];

export const calcularAnchoTarjetaUniversidad = (anchoDisponible, cantidad = 6, separacion = 7) => {
  const ancho = Math.max(0, Number(anchoDisponible) || 0);
  const tarjetas = Math.max(1, Math.floor(Number(cantidad) || 1));
  return Math.max(130, Math.min(172, Math.floor((ancho - separacion * (tarjetas - 1)) / tarjetas)));
};
