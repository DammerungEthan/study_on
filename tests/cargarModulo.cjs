const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const babel = require('@babel/core');

const cache = new Map();
const cargarModulo = (ruta, mocks = {}) => {
  const absoluto = path.resolve(__dirname, '..', ruta);
  if (cache.has(absoluto)) return cache.get(absoluto).exports;
  const modulo = new Module(absoluto, module);
  cache.set(absoluto, modulo);
  modulo.filename = absoluto;
  modulo.paths = Module._nodeModulePaths(path.dirname(absoluto));
  const codigo = babel.transformFileSync(absoluto, {
    babelrc: false,
    configFile: false,
    presets: ['babel-preset-expo']
  }).code;
  const requireOriginal = modulo.require.bind(modulo);
  modulo.require = nombre => {
    if (Object.hasOwn(mocks, nombre)) return mocks[nombre];
    if (!nombre.startsWith('.')) return requireOriginal(nombre);
    const destino = path.resolve(path.dirname(absoluto), nombre);
    const conExtension = path.extname(destino) ? destino : `${destino}.js`;
    const archivoDestino = !path.extname(destino) && !fs.existsSync(conExtension) ? path.join(destino, 'index.js') : conExtension;
    if (archivoDestino.startsWith(`${path.resolve(__dirname, '..')}${path.sep}`) && archivoDestino.endsWith('.js')) {
      return cargarModulo(path.relative(path.resolve(__dirname, '..'), archivoDestino));
    }
    return requireOriginal(nombre);
  };
  modulo._compile(codigo, absoluto);
  return modulo.exports;
};

module.exports = { cargarModulo };
