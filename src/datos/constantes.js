import { tr, locale } from '../i18n';
// Colores, valores iniciales y utilidades compartidas.
import { crearPaletas } from './temas';

export const CLAVE_ALMACENAMIENTO = 'study-on-local-v2';

export const PALETAS = crearPaletas();

const luminanciaRelativa = color => {
  const hex = String(color || '').replace('#', '');
  const lineal = canalHex => {
    const canal = Number.parseInt(canalHex, 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lineal(hex.slice(0, 2)) + 0.7152 * lineal(hex.slice(2, 4)) + 0.0722 * lineal(hex.slice(4, 6));
};
const contrasteRelativo = (colorA, colorB) => {
  const [claro, oscuro] = [luminanciaRelativa(colorA), luminanciaRelativa(colorB)].sort((a, b) => b - a);
  return (claro + 0.05) / (oscuro + 0.05);
};
// Acerca un color a blanco o negro, lo mínimo necesario, hasta que alcance el
// contraste WCAG pedido sobre todos los fondos.
const ajustarContraste = (color, fondos, minimo) => {
  const destino = luminanciaRelativa(fondos[0]) < 0.4 ? 255 : 0;
  const canales = [1, 3, 5].map(indice => Number.parseInt(color.slice(indice, indice + 2), 16));
  for (let paso = 0; paso <= 100; paso += 1) {
    const candidato = `#${canales.map(canal => Math.round(canal + (destino - canal) * paso / 100).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
    if (fondos.every(fondo => contrasteRelativo(candidato, fondo) >= minimo)) return candidato;
  }
  return destino ? '#FFFFFF' : '#000000';
};
for (const tema of Object.values(PALETAS)) {
  const superficies = [tema.bg, tema.panel, tema.panel2, tema.input];
  // `accent`, `danger`, etc. son rellenos e iconos; estas variantes son texto.
  for (const nombre of ['accent', 'accent2', 'orange', 'pink', 'danger']) tema[`${nombre}Text`] = ajustarContraste(tema[nombre], superficies, 4.5);
  tema.muted = ajustarContraste(tema.muted, superficies, 4.5);
  tema.lineField = ajustarContraste(tema.line, superficies, 3);
  tema.onAccent = contrasteRelativo(tema.accent, '#FFFFFF') >= contrasteRelativo(tema.accent, '#000000') ? '#FFFFFF' : '#000000';
  tema.onAccent2 = contrasteRelativo(tema.accent2, '#FFFFFF') >= contrasteRelativo(tema.accent2, '#000000') ? '#FFFFFF' : '#000000';
  tema.onDanger = contrasteRelativo(tema.danger, '#FFFFFF') >= contrasteRelativo(tema.danger, '#000000') ? '#FFFFFF' : '#000000';
}

export const COLORES_PROYECTO = ['accent', 'accent2', 'orange', 'pink'];

export const diaInicial = () => {
  return new Date();
};

export const fechaValida = valor => {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(0);
  fecha.setUTCHours(0, 0, 0, 0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
};

const fechaCivilUtc = valor => {
  if (!fechaValida(valor)) return null;
  const [anio, mes, dia] = valor.split('-').map(Number);
  const fecha = new Date(0);
  fecha.setUTCHours(0, 0, 0, 0);
  fecha.setUTCFullYear(anio, mes - 1, dia);
  return fecha;
};

export const diaDelAnio = (valor, anioDestino) => {
  const fecha = fechaCivilUtc(valor);
  if (!fecha) return 0;
  const anio = Number.isInteger(anioDestino) ? anioDestino : fecha.getUTCFullYear();
  const reemplazada = new Date(0);
  reemplazada.setUTCHours(0, 0, 0, 0);
  reemplazada.setUTCFullYear(anio, fecha.getUTCMonth(), fecha.getUTCDate());
  const inicio = new Date(0);
  inicio.setUTCHours(0, 0, 0, 0);
  inicio.setUTCFullYear(anio, 0, 1);
  return Math.floor((reemplazada.getTime() - inicio.getTime()) / 86400000);
};

export const diasEnAnio = anio => {
  const inicio = new Date(0);
  inicio.setUTCHours(0, 0, 0, 0);
  inicio.setUTCFullYear(anio, 0, 1);
  const siguiente = new Date(0);
  siguiente.setUTCHours(0, 0, 0, 0);
  siguiente.setUTCFullYear(anio + 1, 0, 1);
  return (siguiente.getTime() - inicio.getTime()) / 86400000;
};

export const pad = n => String(n).padStart(2, '0');

export const fechaKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseFecha = s => {
  const [y, m, d] = (s || fechaKey(new Date())).split('-').map(Number);
  return new Date(y, m - 1, d);
};

// «29 de dic»; añade el año solo si no es el actual.
export const fechaCorta = clave => {
  if (!clave) return '';
  const fecha = parseFecha(clave);
  if (Number.isNaN(fecha.getTime())) return '';
  const conAnio = fecha.getFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', ...(conAnio && { year: 'numeric' }) }).format(fecha);
};

export const diasEntre = (a, b) => {
  const inicio = fechaCivilUtc(a);
  const fin = fechaCivilUtc(b);
  return inicio && fin ? Math.max(1, Math.round((fin - inicio) / 86400000) + 1) : 1;
};

export const horaTexto = m => `${pad(Math.floor(Math.min(1439, Math.max(0, m)) / 60))}:${pad(Math.min(59, Math.max(0, m) % 60))}`;

export const formatearSegundos = s => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;

export const id = () => Math.random().toString(36).slice(2, 10);

export const inicial = {
  proyectos: [],
  tareas: [],
  registros: [],
  semestres: [],
  semestreActivoId: null,
  metaMateriasTotal: 0,
  evaluaciones: [],
  mazosEstudio: [],
  preguntasEstudio: [],
  historialRepasosEstudio: [],
  eventosSemana: [],
  tema: 'Violeta nocturno',
  tipografia: 'lato',
  escalaTexto: 100,
  estiloControles: 'clasico',
  paginaInicial: 'inicio',
  paisFestivos: 'auto',
  regionFestivos: '',
  tonoTemporizador: 'suave',
  volumenTemporizador: 45,
  playlistMusicaInicial: 'general',
  volumenMusicaInicial: 45,
  repetirMusica: false,
  aleatorioMusica: false,
  pausarMusicaAlTerminarTemporizador: false,
  mostrarAppAlVencerTemporizador: false,
  reducirMovimiento: false,
  espacioTrabajo: 'ahora',
  distribucion: 'clasica',
  pantalla: tr('Inicio'),
  arrastrarHabilitado: false,
  tamanoHoja: 'carta',
  sincronizacionGithub: true,
  metaSemanalMinutos: 0,
  preferenciasMetricas: {
    orden: ['anio', 'mes', 'semana', 'dia', 'racha'],
    visibles: ['anio', 'mes', 'semana', 'dia', 'racha']
  },
  notasReanudacion: {}
};

export const colorProyecto = (key, T) => T[key] || T.accent;

// `textTransform: capitalize` producía «Diciembre De 2026».
export const tituloMes = fecha => {
  const texto = fecha.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
