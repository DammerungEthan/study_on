// Festivos oficiales por país y región, sin conexión (date-holidays). La biblioteca vive solo aquí.
const Holidays = require('date-holidays');

const PAIS = /^[A-Z]{2}$/;
let paisesConocidos = null;
const codigosDePais = () => (paisesConocidos ||= Object.keys(new Holidays().getCountries()));

// La región del equipo: la que informa el sistema y, si no, la de las variables de idioma.
const paisDelSistema = (informado, entorno = {}) => {
  const candidatos = [informado, ...['LC_ALL', 'LC_TIME', 'LANG'].map(nombre => /^[a-z]{2,3}[_-]([A-Z]{2})/.exec(entorno[nombre] || '')?.[1])];
  return candidatos.find(codigo => PAIS.test(codigo || '') && codigosDePais().includes(codigo)) || '';
};

const regionesDe = (pais, idioma = 'es') => {
  if (!codigosDePais().includes(pais)) return [];
  return Object.entries(new Holidays().getStates(pais, idioma) || {}).map(([codigo, nombre]) => ({ codigo, nombre: String(nombre) }));
};

const cache = new Map();
const festivosDe = ({ pais, region, anios, idioma } = {}) => {
  if (!codigosDePais().includes(pais) || !Array.isArray(anios)) return [];
  const lengua = /^[a-z]{2}$/.test(idioma || '') ? idioma : 'es';
  const zona = typeof region === 'string' && regionesDe(pais).some(item => item.codigo === region) ? region : '';
  return anios.slice(0, 6).filter(anio => Number.isInteger(anio) && anio >= 1970 && anio <= 2100).flatMap(anio => {
    const clave = `${pais}|${zona}|${lengua}|${anio}`;
    if (!cache.has(clave)) {
      const calendario = zona ? new Holidays(pais, zona, { types: ['public'] }) : new Holidays(pais, { types: ['public'] });
      const porFecha = new Map();
      calendario.getHolidays(anio, lengua).filter(item => item.type === 'public').forEach(item => {
        const fecha = item.date.slice(0, 10);
        if (!porFecha.has(fecha)) porFecha.set(fecha, []);
        if (!porFecha.get(fecha).includes(item.name)) porFecha.get(fecha).push(item.name);
      });
      cache.set(clave, [...porFecha].map(([fecha, nombres]) => ({ fecha, nombre: nombres.join(' · ') })).sort((a, b) => a.fecha.localeCompare(b.fecha)));
    }
    return cache.get(clave);
  });
};

module.exports = { codigosDePais, festivosDe, paisDelSistema, regionesDe };
