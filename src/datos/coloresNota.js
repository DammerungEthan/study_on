import { tr } from '../i18n';

export const COLORES_HOJA = [
  { id: 'blanco', nombre: tr('Blanco ejecutivo'), fondo: '#ffffff', tinta: '#202838', borde: '#d5dbe5' },
  { id: 'marfil', nombre: tr('Marfil clásico'), fondo: '#faf7ef', tinta: '#39352e', borde: '#e2ddd1' },
  { id: 'gris', nombre: tr('Gris niebla'), fondo: '#f1f3f5', tinta: '#29313b', borde: '#d7dce2' },
  { id: 'azul', nombre: tr('Azul institucional'), fondo: '#edf3f8', tinta: '#23364a', borde: '#d2dce7' },
  { id: 'arena', nombre: tr('Arena'), fondo: '#f5f0e8', tinta: '#3a332b', borde: '#e0d6c8' },
  { id: 'salvia', nombre: tr('Verde salvia'), fondo: '#edf2ed', tinta: '#2b382f', borde: '#d4ded4' },
  { id: 'noche', nombre: tr('Oscuro grafito'), fondo: '#202329', tinta: '#edf0f5', borde: '#3c424b', oscura: true },
  { id: 'azulNoche', nombre: tr('Azul noche'), fondo: '#172333', tinta: '#e8eef7', borde: '#35465d', oscura: true },
  { id: 'bosque', nombre: tr('Verde bosque oscuro'), fondo: '#1c2924', tinta: '#e7f0ea', borde: '#3a5045', oscura: true }
];

// [nombre, texto en hoja clara, texto en hoja oscura, resaltado en hoja clara, resaltado en hoja oscura]
const MATICES = [
  [tr('Rojo'), '#b42318', '#fda29b', '#fecaca', '#7a271a'],
  [tr('Naranja'), '#b93815', '#fdba74', '#fed7aa', '#7c2d12'],
  [tr('Amarillo'), '#854d0e', '#fde047', '#fef08a', '#713f12'],
  [tr('Verde'), '#166534', '#86efac', '#bbf7d0', '#14532d'],
  [tr('Turquesa'), '#0e7490', '#67e8f9', '#a5f3fc', '#164e63'],
  [tr('Azul'), '#1d4ed8', '#93c5fd', '#bfdbfe', '#1e3a8a'],
  [tr('Morado'), '#7e22ce', '#d8b4fe', '#e9d5ff', '#581c87'],
  [tr('Rosa'), '#be185d', '#f9a8d4', '#fbcfe8', '#831843']
];
export const coloresTexto = oscura => MATICES.map(m => ({ nombre: m[0], valor: m[oscura ? 2 : 1] }));
// Comentarios del código: gris, para que se lean como secundarios.
export const grisCodigo = oscura => oscura ? '#9aa4b2' : '#5f6b7a';
export const coloresResaltado = oscura => MATICES.map(m => ({ nombre: m[0], valor: m[oscura ? 4 : 3] }));
