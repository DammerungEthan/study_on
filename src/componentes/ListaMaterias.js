import { tr } from '../i18n';
import React from 'react';
import { curva } from '../datos/curva';

// Lista desplegable de materias, agrupadas por semestre cuando se conoce.
export function ListaMaterias({ T, materias, valor, etiqueta, vacia, onChange, style }) {
  const grupos = [];
  for (const materia of materias) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.semestre === materia.semestre) ultimo.materias.push(materia);
    else grupos.push({ semestre: materia.semestre, materias: [materia] });
  }
  const opcion = materia => <option key={materia.id} value={materia.id}>{materia.nombre}</option>;
  return <select aria-label={etiqueta} value={valor} onChange={evento => onChange(evento.target.value)} style={{ minHeight: 40, width: '100%', padding: '4px 10px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, font: 'inherit', fontSize: 13, ...style }}>
    {vacia ? <option value="">{vacia}</option> : null}
    {valor && !materias.some(materia => materia.id === valor) ? <option value={valor}>{tr('Materia')}</option> : null}
    {grupos.map((grupo, indice) => grupo.semestre ? <optgroup key={indice} label={grupo.semestre}>{grupo.materias.map(opcion)}</optgroup> : grupo.materias.map(opcion))}
  </select>;
}
