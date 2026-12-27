const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { textoPlanoDeNota, reunirNotas, buscarNotas } = cargarModulo('src/datos/busquedaNotas.js');

const semestres = [{ asignaturas: [{ id: 'a1', nombre: 'Cálculo', notas: [
  { id: 'n1', titulo: 'Límites', creadoEn: 1 },
  { id: 'n2', titulo: 'Repaso', creadoEn: 2, carpetaId: 'c1' }
] }] }];
const proyectos = [{ id: 'p1', nombre: 'Informe', notas: [{ id: 'n3', titulo: 'Fuentes', actualizadoEn: 3 }] }];
const contenidos = { n1: '<p>La <b>derivada</b>&nbsp;es un límite</p>', n2: '<p>Integral</p><p>definida</p>', n3: '' };

test('el texto de una nota no incluye etiquetas y separa los párrafos', () => {
  assert.equal(textoPlanoDeNota(contenidos.n2), 'Integral definida');
  assert.equal(textoPlanoDeNota(contenidos.n1), 'La derivada es un límite');
});

test('busca sin tildes en título, texto y materia, con el título primero', () => {
  const notas = reunirNotas(semestres, proyectos, contenidos);
  assert.deepEqual(notas.map(n => n.id), ['n3', 'n2', 'n1']);
  assert.deepEqual(buscarNotas(notas, 'limite').map(n => n.id), ['n1']);
  assert.deepEqual(buscarNotas(notas, 'calculo integral').map(n => n.id), ['n2']);
  assert.equal(buscarNotas(notas, 'calculo integral')[0].carpetaId, 'c1');
  assert.deepEqual(buscarNotas(notas, 'informe').map(n => n.tipo), ['proyecto']);
  assert.equal(buscarNotas(notas, 'nada').length, 0);
});

test('una nota editada se busca con su contenido nuevo', () => {
  const notas = reunirNotas(semestres, proyectos, { ...contenidos, n3: '<p>bibliografía</p>' });
  assert.deepEqual(buscarNotas(notas, 'bibliografia').map(n => n.id), ['n3']);
});
