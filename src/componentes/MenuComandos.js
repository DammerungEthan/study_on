// Menú «/»: aparece junto al cursor sin quitarle el foco al apunte.
import { tr } from '../i18n';
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const ANCHO = 260;
const ALTO = 320;

export function MenuComandos({ x, y, arriba, comandos, indice, alElegir, alSenalar }) {
  const caja = useRef(null);
  useEffect(() => { caja.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [indice, comandos.length]);
  const alto = Math.min(ALTO, comandos.length * 34 + 12);
  const abajo = y + alto < window.innerHeight - 8;
  return createPortal(<div ref={caja} className="editor-menu editor-comandos" role="listbox" aria-label={tr('Insertar')} onMouseDown={evento => evento.preventDefault()}
    style={{ position: 'fixed', width: ANCHO, maxHeight: ALTO, left: Math.max(8, Math.min(x, window.innerWidth - ANCHO - 8)), top: abajo ? y + 4 : Math.max(8, arriba - alto - 4) }}>
    {comandos.map((comando, i) => <button key={comando.id} id={`comando-${comando.id}`} type="button" role="option" aria-selected={i === indice} data-study-plain-button="true" className="editor-opcion" tabIndex={-1}
      onMouseEnter={() => alSenalar(i)} onClick={() => alElegir(comando)}>
      <span className="editor-comando"><comando.Icono size={15} />{comando.nombre}</span>{comando.marca ? <kbd>{comando.marca}</kbd> : null}
    </button>)}
    {!comandos.length ? <div className="editor-rotulo">{tr('Sin resultados')}</div> : null}
  </div>, document.body);
}
