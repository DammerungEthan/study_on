// Colores, valores iniciales y utilidades compartidas.
export const CLAVE_ALMACENAMIENTO = 'study-on-local-v2';

export const PALETAS = {
  'Violeta nocturno': {
    bg: '#0B1020',
    panel: '#11182A',
    panel2: '#171F34',
    line: '#252E43',
    text: '#F4F6FC',
    muted: '#8D98B2',
    accent: '#A78BFA',
    accent2: '#70E1C1',
    orange: '#FFB86B',
    pink: '#F28AB2',
    danger: '#FF7185',
    input: '#0D1424'
  },
  'Lavanda': {
    bg: '#F5F1FA',
    panel: '#FFFFFF',
    panel2: '#EEE8F6',
    line: '#E4DDED',
    text: '#30283C',
    muted: '#8B8098',
    accent: '#8C64D8',
    accent2: '#4BB99A',
    orange: '#E69B54',
    pink: '#D77CA6',
    danger: '#D85F78',
    input: '#F8F5FB'
  },
  'Océano profundo': {
    bg: '#071923',
    panel: '#0D2530',
    panel2: '#12313E',
    line: '#1E3D49',
    text: '#E9F8FA',
    muted: '#82A5AE',
    accent: '#58C7D8',
    accent2: '#79DBB0',
    orange: '#F2B56E',
    pink: '#D79ACF',
    danger: '#F17D85',
    input: '#091E28'
  },
  'Bosque': {
    bg: '#101A17',
    panel: '#192722',
    panel2: '#22362E',
    line: '#30463C',
    text: '#EFF8F0',
    muted: '#9AAFA1',
    accent: '#8CCF9B',
    accent2: '#C1D980',
    orange: '#E6B878',
    pink: '#DE9FB2',
    danger: '#F08080',
    input: '#131F1A'
  },
  'Atardecer': {
    bg: '#21151A',
    panel: '#2B1C23',
    panel2: '#39242D',
    line: '#50313E',
    text: '#FFF2F0',
    muted: '#C2A4AA',
    accent: '#FF8C78',
    accent2: '#F3BE7A',
    orange: '#FFD166',
    pink: '#F07A9B',
    danger: '#FF647C',
    input: '#24181E'
  },
  'Azul hielo': {
    bg: '#EAF2F8',
    panel: '#FFFFFF',
    panel2: '#E2EDF5',
    line: '#D3E0EA',
    text: '#1E3344',
    muted: '#73899A',
    accent: '#478BD1',
    accent2: '#35A995',
    orange: '#D99045',
    pink: '#C76592',
    danger: '#CB5368',
    input: '#F3F8FB'
  },
  'Rosa cuarzo': {
    bg: '#FAF0F3',
    panel: '#FFFFFF',
    panel2: '#F4E5EB',
    line: '#EBD7E0',
    text: '#402B35',
    muted: '#9A7E8B',
    accent: '#D76E9C',
    accent2: '#59BCA2',
    orange: '#DD9A60',
    pink: '#C76B9D',
    danger: '#D95468',
    input: '#FCF6F8'
  },
  'Menta': {
    bg: '#EDF6F2',
    panel: '#FFFFFF',
    panel2: '#E1F0E9',
    line: '#D0E4D9',
    text: '#243D34',
    muted: '#789286',
    accent: '#3EAA83',
    accent2: '#70BE9B',
    orange: '#D9964F',
    pink: '#CB78A0',
    danger: '#D85D6A',
    input: '#F5FAF7'
  },
  'Grafito': {
    bg: '#17191D',
    panel: '#202329',
    panel2: '#2B2E35',
    line: '#3B3F49',
    text: '#F1F2F4',
    muted: '#9A9EA8',
    accent: '#B2B8C7',
    accent2: '#8FC9B5',
    orange: '#E5B87A',
    pink: '#D99CB6',
    danger: '#EC7180',
    input: '#1B1D22'
  },
  'Citrus': {
    bg: '#F6F5E9',
    panel: '#FFFFFF',
    panel2: '#F0EFD9',
    line: '#E5E2C9',
    text: '#333820',
    muted: '#888B6D',
    accent: '#8AA342',
    accent2: '#43A98D',
    orange: '#D99039',
    pink: '#CE7092',
    danger: '#D65461',
    input: '#FAF9F0'
  },
  'Medianoche azul': {
    bg: '#0B1224',
    panel: '#121C34',
    panel2: '#1A2946',
    line: '#283956',
    text: '#EDF2FF',
    muted: '#8EA0C1',
    accent: '#6D9EFF',
    accent2: '#5ED0BC',
    orange: '#F1B86F',
    pink: '#C58FE2',
    danger: '#F27788',
    input: '#101A30'
  },
  'Arcilla': {
    bg: '#F4EEE8',
    panel: '#FFFCF8',
    panel2: '#F0E4D9',
    line: '#E5D5C6',
    text: '#3C3029',
    muted: '#948073',
    accent: '#B66C4F',
    accent2: '#559A7C',
    orange: '#D79652',
    pink: '#CE7690',
    danger: '#C84D54',
    input: '#FAF5F0'
  }
};

export const COLORES_PROYECTO = ['accent', 'accent2', 'orange', 'pink'];

export const diaInicial = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d;
};

export const pad = n => String(n).padStart(2, '0');

export const fechaKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseFecha = s => {
  const [y, m, d] = (s || fechaKey(new Date())).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const diasEntre = (a, b) => Math.max(1, Math.round((parseFecha(b) - parseFecha(a)) / 86400000) + 1);

export const horaTexto = m => `${pad(Math.floor(Math.min(1439, Math.max(0, m)) / 60))}:${pad(Math.min(59, Math.max(0, m) % 60))}`;

export const formatearSegundos = s => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;

export const id = () => Math.random().toString(36).slice(2, 10);

export const inicial = {
  proyectos: [],
  tareas: [],
  registros: [],
  semestres: [],
  semestreActivoId: null,
  eventosSemana: [],
  tema: 'Violeta nocturno',
  pantalla: 'Inicio',
  arrastrarHabilitado: false
};

export const colorProyecto = (key, T) => T[key] || T.accent;
