import { tr } from '../i18n';

export const PLANTILLAS_NOTA = [
  { id: 'vacia', titulo: tr('En blanco'), html: '' },
  { id: 'reunion', titulo: tr('Reunión'), html: '<h2>Objetivo</h2><p><br></p><h2>Acuerdos</h2><ul><li><br></li></ul><h2>Próximos pasos</h2><ul><li><br></li></ul>' },
  { id: 'avance', titulo: tr('Avance'), html: '<h2>Objetivo del proyecto</h2><p><br></p><h2>Avances</h2><ul><li><br></li></ul><h2>Bloqueos</h2><p><br></p><h2>Siguiente paso</h2><p><br></p>' },
  { id: 'investigacion', titulo: tr('Investigación'), html: '<h2>Pregunta</h2><p><br></p><h2>Hallazgos</h2><ul><li><br></li></ul><h2>Fuentes</h2><ul><li><br></li></ul>' },
  { id: 'retrospectiva', titulo: tr('Retrospectiva'), html: '<h2>Qué salió bien</h2><ul><li><br></li></ul><h2>Qué mejorar</h2><ul><li><br></li></ul><h2>Acciones</h2><ul><li><br></li></ul>' }
];
