const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { validarProyecto, validarBloqueProyecto, validarEnlaceProyecto, validarTituloNotaProyecto, validarNotaProyecto, validarNombreCarpetaProyecto } = cargarModulo('src/datos/validacionesProyectos.js');

const asignaturas = [{ id: 'calculo' }, { id: 'fisica' }];
const proyecto = { nombre: 'Proyecto final', descripcion: 'Diseño del prototipo', asignaturaId: 'calculo', requiereAsignatura: true };

test('valida nombre, longitud, descripción y asignatura del proyecto', () => {
  assert.equal(validarProyecto({ proyecto, asignaturas }), '');
  assert.match(validarProyecto({ proyecto: { ...proyecto, nombre: ' ' }, asignaturas }), /nombre/i);
  assert.match(validarProyecto({ proyecto: { ...proyecto, nombre: 'x'.repeat(81) }, asignaturas }), /80 caracteres/i);
  assert.match(validarProyecto({ proyecto: { ...proyecto, descripcion: 'x'.repeat(2001) }, asignaturas }), /2000 caracteres/i);
  assert.match(validarProyecto({ proyecto: { ...proyecto, asignaturaId: 'borrada' }, asignaturas }), /ya no existe/i);
  assert.match(validarProyecto({ proyecto: { ...proyecto, asignaturaId: null }, asignaturas }), /Selecciona la asignatura/i);
});

test('evita nombres repetidos en una misma asignatura, ignorando acentos y mayúsculas', () => {
  const proyectos = [{ id: 'p-1', nombre: 'Investigación Ágil', asignaturaId: 'calculo' }];
  assert.match(validarProyecto({ proyecto: { ...proyecto, nombre: 'investigacion agil' }, proyectos, asignaturas }), /Ya existe/i);
  assert.equal(validarProyecto({ proyecto: { ...proyecto, nombre: 'investigacion agil', asignaturaId: 'fisica' }, proyectos, asignaturas }), '');
  assert.equal(validarProyecto({ proyecto: { ...proyecto, nombre: 'Investigación Ágil', id: 'p-1' }, proyectos, asignaturas, idEditando: 'p-1' }), '');
});

test('valida proyecto, fecha, duración y horas del bloque', () => {
  const proyectos = [{ id: 'p-1' }];
  const bloque = { proyectoId: 'p-1', fecha: '2026-11-24', dias: '2', horaInicio: '09:00', horaFin: '10:30' };
  assert.equal(validarBloqueProyecto({ bloque, proyectos }), '');
  assert.match(validarBloqueProyecto({ bloque: { ...bloque, proyectoId: 'borrado' }, proyectos }), /proyecto válido/i);
  assert.match(validarBloqueProyecto({ bloque: { ...bloque, fecha: '2026-02-30' }, proyectos }), /fecha válida/i);
  assert.match(validarBloqueProyecto({ bloque: { ...bloque, dias: 0 }, proyectos }), /entre 1 y 365/i);
  assert.match(validarBloqueProyecto({ bloque: { ...bloque, horaInicio: '25:90' }, proyectos }), /24 horas/i);
  assert.match(validarBloqueProyecto({ bloque: { ...bloque, horaInicio: '11:00', horaFin: '10:00' }, proyectos }), /posterior/i);
});

test('normaliza enlaces web y rechaza esquemas inseguros, duplicados y límites', () => {
  assert.deepEqual(validarEnlaceProyecto({ enlace: { titulo: 'GitHub', url: 'github.com/ethan/study' } }), {
    error: '', enlace: { titulo: 'GitHub', url: 'https://github.com/ethan/study' }
  });
  assert.match(validarEnlaceProyecto({ enlace: { url: 'javascript:alert(1)' } }).error, /dirección web válida/i);
  assert.match(validarEnlaceProyecto({ enlace: { url: 'github.com/ethan/study' }, enlaces: [{ url: 'https://github.com/ethan/study' }] }).error, /ya está agregado/i);
  assert.match(validarEnlaceProyecto({ enlace: { url: 'https://github.com/x' }, enlaces: Array.from({ length: 30 }, (_, index) => ({ url: `https://site${index}.com` })) }).error, /hasta 30/i);
});

test('valida títulos de nota vacíos, duplicados y repetición al editar', () => {
  const notas = [{ id: 'n-1', titulo: 'Resumen' }];
  assert.match(validarTituloNotaProyecto({ titulo: '', notas }), /nombre/i);
  assert.match(validarTituloNotaProyecto({ titulo: ' resumen ', notas }), /Ya existe/i);
  assert.equal(validarTituloNotaProyecto({ titulo: 'Resumen', notas, idEditando: 'n-1' }), '');
});

test('valida vínculos y unicidad de notas por bloque, preservando General separado', () => {
  const proyectoConBloques = { id: 'p1', bloques: [{ id: 'b1' }, { id: 'b2' }], carpetasNotas: [{ id: 'c1', bloqueId: 'b1' }, { id: 'cg', bloqueId: null }] };
  const notas = [{ id: 'n1', titulo: 'Resumen', bloqueId: 'b1' }, { id: 'n2', titulo: 'Resumen', bloqueId: null }];
  assert.equal(validarNotaProyecto({ nota: { titulo: 'Resumen', bloqueId: 'b2' }, proyecto: proyectoConBloques, notas }), '');
  assert.match(validarNotaProyecto({ nota: { titulo: ' resumen ', bloqueId: 'b1' }, proyecto: proyectoConBloques, notas }), /Ya existe/i);
  assert.equal(validarNotaProyecto({ nota: { titulo: 'Resumen', bloqueId: null }, proyecto: proyectoConBloques, notas, idEditando: 'n2' }), '');
  assert.match(validarNotaProyecto({ nota: { titulo: 'X', bloqueId: 'borrado' }, proyecto: proyectoConBloques, notas }), /bloque asociado/i);
  assert.match(validarNotaProyecto({ nota: { titulo: 'X', bloqueId: 'b1', carpetaId: 'cg' }, proyecto: proyectoConBloques, notas }), /carpeta asociada/i);
});

test('valida nombres y límites de carpetas del proyecto', () => {
  const carpetas = [{ id: 'c1', nombre: 'Planificación' }];
  assert.equal(validarNombreCarpetaProyecto({ nombre: 'Fuentes', carpetas }), '');
  assert.match(validarNombreCarpetaProyecto({ nombre: 'planificacion', carpetas }), /Ya existe/i);
  assert.match(validarNombreCarpetaProyecto({ nombre: 'x'.repeat(41), carpetas }), /40 caracteres/i);
  assert.match(validarNombreCarpetaProyecto({ nombre: 'Nueva', carpetas: Array.from({ length: 100 }, (_, i) => ({ id: `c${i}` })) }), /máximo de 100/i);
});
