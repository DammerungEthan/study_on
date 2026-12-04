// Colores, valores iniciales y utilidades compartidas.
export const CLAVE_ALMACENAMIENTO = 'study-on-local-v2';

export const PALETAS = {
  'Violeta nocturno': {
    bg: '#10121B', panel: '#171A26', panel2: '#202433', line: '#30364A',
    text: '#F4F5FA', muted: '#A9B0C0', accent: '#765CC0', accent2: '#42A68D',
    orange: '#C7833A', pink: '#B96083', danger: '#D85B69', input: '#141722'
  },
  'Lavanda': {
    bg: '#F3F1F7', panel: '#FFFFFF', panel2: '#EAE7F0', line: '#D9D5E2',
    text: '#292735', muted: '#625E70', accent: '#684BA9', accent2: '#287963',
    orange: '#965B20', pink: '#9F496D', danger: '#B43E52', input: '#FAF9FC'
  },
  'Océano profundo': {
    bg: '#101A21', panel: '#172630', panel2: '#20343F', line: '#344A55',
    text: '#EDF4F6', muted: '#A5B5BC', accent: '#267D8D', accent2: '#429478',
    orange: '#B77A37', pink: '#AA6689', danger: '#D45E68', input: '#131F27'
  },
  'Bosque': {
    bg: '#141B18', panel: '#1C2621', panel2: '#27342D', line: '#3A4940',
    text: '#F0F4F0', muted: '#AAB7AD', accent: '#477957', accent2: '#7A9B55',
    orange: '#B47A3D', pink: '#A9687D', danger: '#D65E66', input: '#18211C'
  },
  'Atardecer': {
    bg: '#1D1719', panel: '#282022', panel2: '#35292B', line: '#4B3A3C',
    text: '#F6F1EF', muted: '#B9AAA7', accent: '#A95449', accent2: '#A47A43',
    orange: '#B8813D', pink: '#B15B77', danger: '#D35A67', input: '#231B1D'
  },
  'Azul hielo': {
    bg: '#EEF2F6', panel: '#FFFFFF', panel2: '#E5EBF1', line: '#D3DCE5',
    text: '#202B38', muted: '#5B6877', accent: '#315E91', accent2: '#26745F',
    orange: '#965A20', pink: '#994967', danger: '#B23D50', input: '#F8FAFC'
  },
  'Rosa cuarzo': {
    bg: '#F5F0F1', panel: '#FFFEFE', panel2: '#EEE5E7', line: '#DED2D5',
    text: '#342A2D', muted: '#685B5F', accent: '#9D526C', accent2: '#347A68',
    orange: '#965E2E', pink: '#A45170', danger: '#B43F52', input: '#FBF8F8'
  },
  'Menta': {
    bg: '#EEF3F0', panel: '#FFFFFF', panel2: '#E4ECE7', line: '#D3DED7',
    text: '#25332B', muted: '#5C6C62', accent: '#287457', accent2: '#4E8064',
    orange: '#94602B', pink: '#984E6D', danger: '#B13F50', input: '#F8FAF8'
  },
  'Grafito': {
    bg: '#181A1D', panel: '#202328', panel2: '#292D33', line: '#3A4048',
    text: '#F2F3F4', muted: '#ADB2B9', accent: '#626E80', accent2: '#4E8878',
    orange: '#B17B3D', pink: '#A75D79', danger: '#D65B68', input: '#1C1F23'
  },
  'Citrus': {
    bg: '#F3F2E9', panel: '#FFFDF7', panel2: '#EAE9DC', line: '#DAD9C9',
    text: '#303126', muted: '#626251', accent: '#687538', accent2: '#347563',
    orange: '#925B22', pink: '#984D6B', danger: '#B13F4D', input: '#FAF9F2'
  },
  'Medianoche azul': {
    bg: '#111824', panel: '#182232', panel2: '#222E41', line: '#354257',
    text: '#F0F3F8', muted: '#ADB8C8', accent: '#426A9F', accent2: '#368875',
    orange: '#B57B3C', pink: '#A45D80', danger: '#D65D6B', input: '#151E2B'
  },
  'Pizarra azul': {
    bg: '#171C24', panel: '#202833', panel2: '#2B3644', line: '#3B4858',
    text: '#F0F3F7', muted: '#B3BFCC', accent: '#83A9D5', accent2: '#75B79F',
    orange: '#D3A16C', pink: '#D08EAA', danger: '#EA8088', input: '#1B222C'
  },
  'Bosque apagado': {
    bg: '#171D1A', panel: '#222A25', panel2: '#2D3831', line: '#405047',
    text: '#EFF4EF', muted: '#B7C4BA', accent: '#94B99A', accent2: '#78BCAA',
    orange: '#D0A16B', pink: '#D095A8', danger: '#E88382', input: '#1B241F'
  },
  'Ciruela nocturna': {
    bg: '#1D1921', panel: '#29232E', panel2: '#362E3B', line: '#4B4053',
    text: '#F5F0F6', muted: '#C2B6C8', accent: '#BD9BCD', accent2: '#83B8A7',
    orange: '#D2A56E', pink: '#D49AB8', danger: '#EA858D', input: '#241E29'
  },
  'Arena nocturna': {
    bg: '#211D19', panel: '#2D2822', panel2: '#3B332A', line: '#51463A',
    text: '#F5F1E9', muted: '#C9BFAF', accent: '#D6B07A', accent2: '#8FBA9B',
    orange: '#D9A866', pink: '#D49BAA', danger: '#E8887C', input: '#28231D'
  },
  'Arcilla': {
    bg: '#F2EEE9', panel: '#FFFCF8', panel2: '#EAE2D9', line: '#DCD2C7',
    text: '#302B26', muted: '#655D54', accent: '#92563C', accent2: '#3D745B',
    orange: '#90591F', pink: '#984E68', danger: '#AD3D48', input: '#FAF7F3'
  }
};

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
  preguntasEstudio: [],
  historialRepasosEstudio: [],
  eventosSemana: [],
  tema: 'Violeta nocturno',
  tipografia: 'lato',
  escalaTexto: 100,
  estiloControles: 'clasico',
  paginaInicial: 'inicio',
  tonoTemporizador: 'suave',
  volumenTemporizador: 45,
  espacioTrabajo: 'ahora',
  distribucion: 'clasica',
  pantalla: 'Inicio',
  arrastrarHabilitado: false,
  sincronizacionGithub: true,
  metaSemanalMinutos: 0,
  preferenciasMetricas: {
    orden: ['anio', 'mes', 'semana', 'dia', 'racha'],
    visibles: ['anio', 'mes', 'semana', 'dia', 'racha']
  },
  notasReanudacion: {}
};

export const colorProyecto = (key, T) => T[key] || T.accent;
