// Colores, valores iniciales y utilidades compartidas.
export const CLAVE_ALMACENAMIENTO = 'study-on-local-v2';

export const PALETAS = {
  'Violeta nocturno': {
    bg: '#10121B', panel: '#171A26', panel2: '#202433', line: '#30364A',
    text: '#F4F5FA', muted: '#A9B0C0', accent: '#765CC0', accent2: '#42A68D',
    heatmap: ['#25283A', '#514077', '#765CC0', '#A58BE8', '#BEABEE'],
    orange: '#C7833A', pink: '#B96083', danger: '#D85B69', input: '#141722'
  },
  'Lavanda': {
    bg: '#ECE9F3', panel: '#FBFAFD', panel2: '#E1DDE9', line: '#B7B1C7',
    text: '#292735', muted: '#625E70', accent: '#684BA9', accent2: '#287963',
    orange: '#965B20', pink: '#9F496D', danger: '#B43E52', input: '#FAF9FC',
    heatmap: ['#E8E1F3', '#C9B8E4', '#A58ACF', '#8060B2', '#59388E']
  },
  'Océano profundo': {
    bg: '#101A21', panel: '#172630', panel2: '#20343F', line: '#344A55',
    text: '#EDF4F6', muted: '#A5B5BC', accent: '#267D8D', accent2: '#429478',
    heatmap: ['#263944', '#285461', '#267D8D', '#4CABB5', '#65C8A6'],
    orange: '#B77A37', pink: '#AA6689', danger: '#D45E68', input: '#131F27'
  },
  'Bosque': {
    bg: '#141B18', panel: '#1C2621', panel2: '#27342D', line: '#3A4940',
    text: '#F0F4F0', muted: '#AAB7AD', accent: '#477957', accent2: '#7A9B55',
    heatmap: ['#303B32', '#3D684A', '#477957', '#79A66F', '#B0D182'],
    orange: '#B47A3D', pink: '#A9687D', danger: '#D65E66', input: '#18211C'
  },
  'Atardecer': {
    bg: '#1D1719', panel: '#282022', panel2: '#35292B', line: '#4B3A3C',
    text: '#F6F1EF', muted: '#B9AAA7', accent: '#A95449', accent2: '#A47A43',
    heatmap: ['#403034', '#71413F', '#A95449', '#D47D62', '#E6B76B'],
    orange: '#B8813D', pink: '#B15B77', danger: '#D35A67', input: '#231B1D'
  },
  'Azul hielo': {
    bg: '#E8EEF5', panel: '#FAFCFE', panel2: '#DCE5EF', line: '#A9B9CA',
    text: '#202B38', muted: '#5B6877', accent: '#315E91', accent2: '#26745F',
    orange: '#965A20', pink: '#994967', danger: '#B23D50', input: '#F8FAFC',
    heatmap: ['#DCE7F2', '#B4CBE2', '#86A9CC', '#5B83AE', '#315E91']
  },
  'Rosa cuarzo': {
    bg: '#F2EAED', panel: '#FFFAFB', panel2: '#E7DCE0', line: '#BCAAB1',
    text: '#342A2D', muted: '#685B5F', accent: '#9D526C', accent2: '#347A68',
    orange: '#965E2E', pink: '#A45170', danger: '#B43F52', input: '#FBF8F8',
    heatmap: ['#F1E0E5', '#DFBBC7', '#CA91A5', '#B46D87', '#91425F']
  },
  'Menta': {
    bg: '#E8F0EB', panel: '#FAFCFA', panel2: '#DCE7E0', line: '#A9B9AE',
    text: '#25332B', muted: '#5C6C62', accent: '#287457', accent2: '#4E8064',
    orange: '#94602B', pink: '#984E6D', danger: '#B13F50', input: '#F8FAF8',
    heatmap: ['#DCEAE1', '#B5D3C0', '#87B39A', '#589071', '#287457']
  },
  'Grafito': {
    bg: '#181A1D', panel: '#202328', panel2: '#292D33', line: '#3A4048',
    text: '#F2F3F4', muted: '#ADB2B9', accent: '#626E80', accent2: '#4E8878',
    heatmap: ['#343941', '#4B5B6D', '#71839B', '#9AAFC8', '#BCCADB'],
    orange: '#B17B3D', pink: '#A75D79', danger: '#D65B68', input: '#1C1F23'
  },
  'Citrus': {
    bg: '#EDEDE2', panel: '#FCFBF5', panel2: '#E1E1D2', line: '#B8B69E',
    text: '#303126', muted: '#626251', accent: '#687538', accent2: '#347563',
    orange: '#925B22', pink: '#984D6B', danger: '#B13F4D', input: '#FAF9F2',
    heatmap: ['#E7E8D7', '#C9CEAA', '#A9B477', '#87934F', '#66732F']
  },
  'Medianoche azul': {
    bg: '#111824', panel: '#182232', panel2: '#222E41', line: '#354257',
    text: '#F0F3F8', muted: '#ADB8C8', accent: '#426A9F', accent2: '#368875',
    heatmap: ['#2A374B', '#36547B', '#426A9F', '#6D9BD0', '#4FB89B'],
    orange: '#B57B3C', pink: '#A45D80', danger: '#D65D6B', input: '#151E2B'
  },
  'Pizarra azul': {
    bg: '#171C24', panel: '#202833', panel2: '#2B3644', line: '#3B4858',
    text: '#F0F3F7', muted: '#B3BFCC', accent: '#83A9D5', accent2: '#75B79F',
    heatmap: ['#344253', '#506B88', '#83A9D5', '#B4D0ED', '#DFEBF7'],
    orange: '#D3A16C', pink: '#D08EAA', danger: '#EA8088', input: '#1B222C'
  },
  'Bosque apagado': {
    bg: '#171D1A', panel: '#222A25', panel2: '#2D3831', line: '#405047',
    text: '#EFF4EF', muted: '#B7C4BA', accent: '#94B99A', accent2: '#78BCAA',
    heatmap: ['#37443B', '#587A61', '#94B99A', '#C0D9BC', '#E8F1E6'],
    orange: '#D0A16B', pink: '#D095A8', danger: '#E88382', input: '#1B241F'
  },
  'Ciruela nocturna': {
    bg: '#1D1921', panel: '#29232E', panel2: '#362E3B', line: '#4B4053',
    text: '#F5F0F6', muted: '#C2B6C8', accent: '#BD9BCD', accent2: '#83B8A7',
    heatmap: ['#43394A', '#705A7B', '#BD9BCD', '#D8B8E4', '#EBDAF1'],
    orange: '#D2A56E', pink: '#D49AB8', danger: '#EA858D', input: '#241E29'
  },
  'Arena nocturna': {
    bg: '#211D19', panel: '#2D2822', panel2: '#3B332A', line: '#51463A',
    text: '#F5F1E9', muted: '#C9BFAF', accent: '#D6B07A', accent2: '#8FBA9B',
    heatmap: ['#493C2D', '#80613C', '#D6B07A', '#E9CF9F', '#F7EEDC'],
    orange: '#D9A866', pink: '#D49BAA', danger: '#E8887C', input: '#28231D'
  },
  'Arcilla': {
    bg: '#EFE8E1', panel: '#FFFAF5', panel2: '#E4D9CE', line: '#B9AA9A',
    text: '#302B26', muted: '#655D54', accent: '#92563C', accent2: '#3D745B',
    orange: '#90591F', pink: '#984E68', danger: '#AD3D48', input: '#FAF7F3',
    heatmap: ['#F0E1D7', '#DDBEAC', '#C6987F', '#AB7458', '#895138']
  },
  'Pizarra de luna': {
    bg: '#111827', panel: '#1B2535', panel2: '#263449', line: '#3B4A60',
    text: '#F4F7FC', muted: '#B9C5D6', accent: '#A78BFA', accent2: '#5EEAD4',
    heatmap: ['#2D3A50', '#6653A5', '#A78BFA', '#C6B5FF', '#5EEAD4'],
    orange: '#F6BD70', pink: '#E9A5C2', danger: '#FB7185', input: '#151F2E'
  },
  'Tinta y papel': {
    bg: '#E9EDF3', panel: '#FAFBFD', panel2: '#DDE4EF', line: '#A9B6C7',
    text: '#202938', muted: '#536174', accent: '#4357C5', accent2: '#167C68',
    orange: '#85520D', pink: '#984267', danger: '#B4233D', input: '#FAFBFD',
    heatmap: ['#DFE3F7', '#BCC5EF', '#929FE0', '#6979D0', '#4357C5']
  }
};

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

// `textTransform: capitalize` producía «Diciembre De 2026».
export const tituloMes = fecha => {
  const texto = fecha.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
