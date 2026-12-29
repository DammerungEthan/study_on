import { tr } from '../i18n';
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
    ['01-01', tr('Año Nuevo'), false], ['01-06', tr('Reyes Magos'), true],
    ['03-19', tr('San José'), true], ['05-01', tr('Día del Trabajo'), false],
    ['06-29', tr('San Pedro y San Pablo'), true], ['07-20', tr('Independencia de Colombia'), false],
    ['08-07', tr('Batalla de Boyacá'), false], ['08-15', tr('Asunción de la Virgen'), true],
    ['10-12', tr('Día de la Diversidad Étnica y Cultural'), true], ['11-01', tr('Todos los Santos'), true],
    ['11-11', tr('Independencia de Cartagena'), true], ['12-08', tr('Inmaculada Concepción'), false],
    ['12-25', tr('Navidad'), false]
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
  agregarPascual(-3, tr('Jueves Santo'), false);
  agregarPascual(-2, tr('Viernes Santo'), false);
  agregarPascual(39, tr('Ascensión del Señor'), true);
  agregarPascual(60, tr('Corpus Christi'), true);
  agregarPascual(68, tr('Sagrado Corazón de Jesús'), true);
  return festivos.sort((a, b) => a.fecha.localeCompare(b.fecha));
};
