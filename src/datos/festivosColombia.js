import { fechaKey } from './constantes';

const pascuaDeResurreccion = anio => {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = (h + l - 7 * m + 114) % 31 + 1;
  return new Date(anio, mes - 1, dia);
};

const moverAlLunes = fecha => {
  const resultado = new Date(fecha);
  const dia = resultado.getDay();
  if (dia !== 1) resultado.setDate(resultado.getDate() + (8 - dia) % 7);
  return resultado;
};

export const obtenerFestivosColombia = anio => {
  const fijos = [
    ['01-01', 'Año Nuevo', false], ['01-06', 'Reyes Magos', true],
    ['03-19', 'San José', true], ['05-01', 'Día del Trabajo', false],
    ['06-29', 'San Pedro y San Pablo', true], ['07-20', 'Independencia de Colombia', false],
    ['08-07', 'Batalla de Boyacá', false], ['08-15', 'Asunción de la Virgen', true],
    ['10-12', 'Día de la Diversidad Étnica y Cultural', true], ['11-01', 'Todos los Santos', true],
    ['11-11', 'Independencia de Cartagena', true], ['12-08', 'Inmaculada Concepción', false],
    ['12-25', 'Navidad', false]
  ];
  const festivos = fijos.map(([mesDia, nombre, seTraslada]) => {
    const [mes, dia] = mesDia.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    return { fecha: fechaKey(seTraslada ? moverAlLunes(fecha) : fecha), nombre };
  });
  const pascua = pascuaDeResurreccion(anio);
  const agregarPascual = (offset, nombre, seTraslada) => {
    const fecha = new Date(pascua);
    fecha.setDate(fecha.getDate() + offset);
    festivos.push({ fecha: fechaKey(seTraslada ? moverAlLunes(fecha) : fecha), nombre });
  };
  agregarPascual(-3, 'Jueves Santo', false);
  agregarPascual(-2, 'Viernes Santo', false);
  agregarPascual(39, 'Ascensión del Señor', true);
  agregarPascual(60, 'Corpus Christi', true);
  agregarPascual(68, 'Sagrado Corazón de Jesús', true);
  return festivos.sort((a, b) => a.fecha.localeCompare(b.fecha));
};
