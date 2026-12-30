import { tr } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { AlignLeft, Bold, ChevronDown, Ellipsis, ImagePlus, IndentDecrease, IndentIncrease, Italic, Link2, List, ListChecks, ListOrdered, Minus, Palette, Redo2, RemoveFormatting, Search, SeparatorHorizontal, Shapes, Sigma, Strikethrough, Subscript, Superscript, Table2, Underline, Undo2 } from 'lucide-react-native';
import { botonesVisibles } from '../datos/barraEditor';
import { LENGUAJES } from '../datos/resaltado';
import { COLORES_HOJA, coloresResaltado, coloresTexto } from '../datos/coloresNota';

export const ESTILOS_PARRAFO = [
  ['p', tr('Texto normal'), 'Ctrl+Alt+0'], ['h1', tr('Título 1'), 'Ctrl+Alt+1'], ['h2', tr('Título 2'), 'Ctrl+Alt+2'],
  ['h3', tr('Título 3'), 'Ctrl+Alt+3'], ['blockquote', tr('Cita'), ''], ['pre', tr('Código'), '']
];
const TAMANOS = [12, 14, 16, 18, 20, 24, 32, 48];
const ALINEACIONES = [['left', tr('Alinear a la izquierda')], ['center', tr('Centrar')], ['right', tr('Alinear a la derecha')], ['justify', tr('Justificar')]];
const INTERLINEADOS = [['1.25', tr('Compacto · 1,25')], ['1.5', tr('Normal · 1,5')], ['1.75', tr('Amplio · 1,75')], ['2', tr('Doble · 2')]];

// Pulsar un botón con el ratón no debe quitar el cursor del apunte.
const sinPerderCursor = evento => evento.preventDefault();

const mover = (evento, elementos, claves) => {
  const actual = elementos.indexOf(document.activeElement);
  const destino = evento.key === claves[0] ? actual - 1 : evento.key === claves[1] ? actual + 1 : evento.key === 'Home' ? 0 : evento.key === 'End' ? elementos.length - 1 : null;
  if (destino === null || !elementos.length) return;
  evento.preventDefault();
  evento.stopPropagation();
  elementos[(destino + elementos.length) % elementos.length].focus();
};

export function BotonBarra({ etiqueta, atajo, activo, desactivado, children, onClick, ...resto }) {
  return <button type="button" data-study-plain-button="true" data-barra="true" className="editor-boton" tabIndex={-1}
    aria-label={etiqueta} title={atajo ? `${etiqueta} (${atajo})` : etiqueta} aria-pressed={activo} aria-disabled={desactivado || undefined}
    onMouseDown={sinPerderCursor} onClick={evento => { if (!desactivado) onClick(evento); }} {...resto}>{children}</button>;
}

const Opcion = ({ children, activa, onClick, etiqueta, atajo, className = 'editor-opcion', ...resto }) => <button type="button" role={activa === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={activa}
  data-study-plain-button="true" className={className} tabIndex={-1} aria-label={etiqueta} title={etiqueta || ''} onMouseDown={sinPerderCursor} onClick={onClick} {...resto}>{children}{atajo ? <kbd>{atajo}</kbd> : null}</button>;

function Desplegable({ nombre, abierto, alAbrir, etiqueta, contenido, ancho, children }) {
  const caja = useRef(null);
  const conTeclado = useRef(false);
  const [derecha, setDerecha] = useState(false);
  useEffect(() => {
    if (!abierto) return undefined;
    if (conTeclado.current) (caja.current.querySelector('[role="menu"] [aria-checked="true"]') || caja.current.querySelector('[role="menu"] button'))?.focus();
    const fuera = evento => { if (!caja.current?.contains(evento.target)) alAbrir(null); };
    const escape = evento => {
      if (evento.key !== 'Escape') return;
      evento.preventDefault();
      evento.stopPropagation();
      alAbrir(null);
      if (caja.current?.contains(document.activeElement)) caja.current.querySelector('[data-barra]').focus();
    };
    document.addEventListener('mousedown', fuera, true);
    document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('mousedown', fuera, true); document.removeEventListener('keydown', escape, true); };
  }, [abierto]);
  const alternar = evento => {
    conTeclado.current = evento.detail === 0;
    const boton = caja.current.getBoundingClientRect();
    const barra = caja.current.closest('[role="toolbar"]').getBoundingClientRect();
    setDerecha(boton.left + ancho > barra.right);
    alAbrir(abierto ? null : nombre);
  };
  return <div ref={caja} className="editor-desplegable">
    <BotonBarra etiqueta={etiqueta} activo={undefined} aria-haspopup="menu" aria-expanded={abierto} onClick={alternar}
      onKeyDown={evento => { if (evento.key === 'ArrowDown' && !abierto) { evento.preventDefault(); evento.currentTarget.click(); } }}>{contenido}</BotonBarra>
    {abierto && <div role="menu" aria-label={etiqueta} className="editor-menu" style={{ width: ancho, [derecha ? 'right' : 'left']: 0 }}
      onKeyDown={evento => mover(evento, [...evento.currentTarget.querySelectorAll('button')], ['ArrowUp', 'ArrowDown'])}>{children}</div>}
  </div>;
}

const Separador = () => <span aria-hidden="true" className="editor-separador" />;
const Rotulo = ({ children }) => <div aria-hidden="true" className="editor-rotulo">{children}</div>;

export function BarraEditor({ T, estado, colorHoja, puedeDeshacer, puedeRehacer, acciones, ancho }) {
  const caben = botonesVisibles(ancho);
  const barra = useRef(null);
  const [menu, setMenu] = useState(null);
  const oscura = COLORES_HOJA.find(color => color.id === colorHoja)?.oscura;
  const icono = Icono => <Icono size={16} color={T.text} />;
  const flecha = <ChevronDown size={11} color={T.muted} />;
  const elegir = accion => () => { setMenu(null); accion(); };
  const desplegable = (nombre, etiqueta, contenido, ancho, children) => <Desplegable nombre={nombre} abierto={menu === nombre} alAbrir={setMenu} etiqueta={etiqueta} contenido={contenido} ancho={ancho}>{children}</Desplegable>;
  const botones = () => [...barra.current.querySelectorAll('[data-barra]')];
  // Una sola parada de tabulador; dentro se avanza con las flechas.
  useEffect(() => { const lista = botones(); const actual = lista.includes(document.activeElement) ? document.activeElement : lista[0]; lista.forEach(boton => { boton.tabIndex = boton === actual ? 0 : -1; }); }, [caben.size]);
  const muestras = (colores, aplicar, nombrar) => <div className="editor-muestras">{colores.map(color => <Opcion key={color.nombre} className="editor-muestra" etiqueta={nombrar(color.nombre)} onClick={elegir(() => aplicar(color.valor))} style={{ background: color.valor }} />)}</div>;
  const nombreEstilo = ESTILOS_PARRAFO.find(([id]) => id === estado.estilo)?.[1] || tr('Texto normal');

  // Cada botón está en la barra si cabe y, si no, en «Más opciones».
  const sueltos = [
    ['tachado', tr('Tachado'), Strikethrough, () => acciones.ejecutar('strikeThrough'), 'Ctrl+Shift+X', estado.strikeThrough],
    ['vinetas', tr('Lista con viñetas'), List, () => acciones.ejecutar('insertUnorderedList'), 'Ctrl+Shift+8', estado.insertUnorderedList],
    ['numerada', tr('Lista numerada'), ListOrdered, () => acciones.ejecutar('insertOrderedList'), 'Ctrl+Shift+7', estado.insertOrderedList],
    ['sangriaMas', tr('Aumentar sangría'), IndentIncrease, () => acciones.sangria(1)],
    ['sangriaMenos', tr('Reducir sangría'), IndentDecrease, () => acciones.sangria(-1)],
    ['enlace', estado.enlace ? tr('Editar enlace') : tr('Insertar enlace'), Link2, acciones.enlace, undefined, estado.enlace],
    ['formula', tr('Insertar fórmula matemática'), Sigma, acciones.formula, 'Ctrl+Shift+M'],
    ['forma', tr('Insertar forma'), Shapes, acciones.forma],
    ['tabla', tr('Insertar tabla'), Table2, acciones.tabla],
    ['imagen', tr('Insertar imagen'), ImagePlus, acciones.imagen],
    ['buscar', tr('Buscar y reemplazar'), Search, acciones.buscar, 'Ctrl+F'],
    ['limpiar', tr('Quitar formato'), RemoveFormatting, acciones.limpiar],
    ['superindice', tr('Superíndice'), Superscript, () => acciones.ejecutar('superscript')],
    ['subindice', tr('Subíndice'), Subscript, () => acciones.ejecutar('subscript')],
    ['linea', tr('Línea divisoria'), Minus, acciones.linea],
    ['salto', tr('Salto de página'), SeparatorHorizontal, acciones.salto, 'Ctrl+Enter'],
    ['tareas', tr('Lista de tareas'), ListChecks, acciones.tareas, 'Ctrl+Shift+9', estado.tareas]
  ];
  const boton = id => { const [, etiqueta, Icono, accion, atajo, activo] = sueltos.find(item => item[0] === id); return caben.has(id) && <BotonBarra key={id} etiqueta={etiqueta} atajo={atajo} activo={activo} onClick={accion}>{icono(Icono)}</BotonBarra>; };
  const tamanos = () => TAMANOS.map(tamano => <Opcion key={tamano} activa={estado.tamano === tamano} onClick={elegir(() => acciones.tamano(tamano))}>{tamano}</Opcion>);

  return <div ref={barra} role="toolbar" aria-label={tr('Formato del apunte')} className="editor-barra"
    onFocus={evento => { if (evento.target.dataset.barra) botones().forEach(boton => { boton.tabIndex = boton === evento.target ? 0 : -1; }); }}
    onKeyDown={evento => { if (evento.target.dataset.barra) mover(evento, botones(), ['ArrowLeft', 'ArrowRight']); if (evento.key === 'Escape' && !menu) { evento.stopPropagation(); acciones.enfocar(); } }}>
    <BotonBarra etiqueta={tr('Deshacer')} atajo="Ctrl+Z" desactivado={!puedeDeshacer} onClick={acciones.deshacer}>{icono(Undo2)}</BotonBarra>
    <BotonBarra etiqueta={tr('Rehacer')} atajo="Ctrl+Y" desactivado={!puedeRehacer} onClick={acciones.rehacer}>{icono(Redo2)}</BotonBarra>
    <Separador />
    {caben.has('estilo') && desplegable('estilo', tr('Estilo de párrafo: {0}', nombreEstilo), <><span className="editor-estilo">{nombreEstilo}</span>{flecha}</>, 230,
      ESTILOS_PARRAFO.map(([id, nombre, atajo]) => <Opcion key={id} activa={estado.estilo === id} atajo={atajo} onClick={elegir(() => acciones.estilo(id))}><span className={`editor-ejemplo-${id}`}>{nombre}</span></Opcion>))}
    {caben.has('tamano') && desplegable('tamano', tr('Tamaño de texto: {0}', estado.tamano), <><span>{estado.tamano}</span>{flecha}</>, 90, tamanos())}
    <Separador />
    <BotonBarra etiqueta={tr('Negrita')} atajo="Ctrl+B" activo={estado.bold} onClick={() => acciones.ejecutar('bold')}>{icono(Bold)}</BotonBarra>
    <BotonBarra etiqueta={tr('Cursiva')} atajo="Ctrl+I" activo={estado.italic} onClick={() => acciones.ejecutar('italic')}>{icono(Italic)}</BotonBarra>
    <BotonBarra etiqueta={tr('Subrayado')} atajo="Ctrl+U" activo={estado.underline} onClick={() => acciones.ejecutar('underline')}>{icono(Underline)}</BotonBarra>
    {boton('tachado')}
    {caben.has('color') && desplegable('color', tr('Color y resaltado'), <>{icono(Palette)}{flecha}</>, 194, <>
      <Rotulo>{tr('Color del texto')}</Rotulo>
      {muestras(coloresTexto(oscura), acciones.color, nombre => tr('Texto: {0}', nombre))}
      <Opcion onClick={elegir(() => acciones.color(null))}>{tr('Color automático')}</Opcion>
      <Opcion onClick={elegir(acciones.colorPropio)}>{tr('Personalizado…')}</Opcion>
      <Rotulo>{tr('Resaltado')}</Rotulo>
      {muestras(coloresResaltado(oscura), acciones.resaltar, nombre => tr('Resaltado: {0}', nombre))}
      <Opcion onClick={elegir(() => acciones.resaltar(null))}>{tr('Sin resaltado')}</Opcion>
    </>)}
    <Separador />
    {boton('vinetas')}{boton('numerada')}
    {caben.has('parrafo') && desplegable('parrafo', tr('Alineación y espaciado'), <>{icono(AlignLeft)}{flecha}</>, 210, <>
      {ALINEACIONES.map(([id, nombre]) => <Opcion key={id} activa={estado.alineacion === id} onClick={elegir(() => acciones.alinear(id))}>{nombre}</Opcion>)}
      <Rotulo>{tr('Espaciado entre líneas')}</Rotulo>
      {INTERLINEADOS.map(([id, nombre]) => <Opcion key={id} activa={estado.interlineado === id} onClick={elegir(() => acciones.interlineado(id))}>{nombre}</Opcion>)}
    </>)}
    {boton('sangriaMas')}{boton('sangriaMenos')}
    <Separador />
    {['enlace', 'formula', 'forma', 'tabla', 'imagen', 'buscar', 'limpiar', 'superindice', 'subindice', 'linea', 'salto', 'tareas'].map(boton)}
    {desplegable('mas', tr('Más opciones'), icono(Ellipsis), 260, <>
      {sueltos.filter(([id]) => !caben.has(id)).map(([id, etiqueta, , accion, atajo, activo]) => <Opcion key={id} etiqueta={etiqueta} activa={activo} atajo={atajo} onClick={elegir(accion)}>{etiqueta}</Opcion>)}
      <Opcion onClick={elegir(acciones.convertir)}>{tr('Convertir $…$ en fórmulas')}</Opcion>
      {!caben.has('estilo') && <><Rotulo>{tr('Estilo de párrafo')}</Rotulo>{ESTILOS_PARRAFO.map(([id, nombre]) => <Opcion key={id} activa={estado.estilo === id} onClick={elegir(() => acciones.estilo(id))}>{nombre}</Opcion>)}</>}
      {!caben.has('tamano') && <><Rotulo>{tr('Tamaño')}</Rotulo>{tamanos()}</>}
      {!caben.has('parrafo') && <><Rotulo>{tr('Alineación y espaciado')}</Rotulo>{ALINEACIONES.map(([id, nombre]) => <Opcion key={id} activa={estado.alineacion === id} onClick={elegir(() => acciones.alinear(id))}>{nombre}</Opcion>)}
        {INTERLINEADOS.map(([id, nombre]) => <Opcion key={id} activa={estado.interlineado === id} onClick={elegir(() => acciones.interlineado(id))}>{nombre}</Opcion>)}</>}
      <Rotulo>{tr('Exportar nota')}</Rotulo>
      {[['pdf', tr('Documento PDF')], ['md', tr('Markdown (.md)')], ['txt', tr('Texto plano (.txt)')]].map(([id, nombre]) => <Opcion key={id} onClick={elegir(() => acciones.exportar(id))}>{nombre}</Opcion>)}
      <Rotulo>{tr('Color de la hoja')}</Rotulo>
      <div className="editor-muestras">{COLORES_HOJA.map(color => <Opcion key={color.id} activa={colorHoja === color.id} className="editor-muestra" etiqueta={tr('Color de hoja: {0}', color.nombre)} onClick={elegir(() => acciones.hoja(color.id))} style={{ background: color.fondo }} />)}</div>
    </>)}
  </div>;
}

const ORDENES_TABLA = [
  ['filaArriba', tr('Fila arriba')], ['filaAbajo', tr('Fila abajo')], ['columnaIzquierda', tr('Columna a la izquierda')], ['columnaDerecha', tr('Columna a la derecha')],
  ['encabezado', tr('Encabezado')], ['quitarFila', tr('Quitar fila')], ['quitarColumna', tr('Quitar columna')], ['quitarTabla', tr('Quitar tabla')]
];
export function BarraTabla({ alOperar }) {
  return <div role="toolbar" aria-label={tr('Tabla')} className="editor-contexto"><strong>{tr('Tabla')}</strong>
    {ORDENES_TABLA.map(([id, nombre]) => <button key={id} type="button" data-study-plain-button="true" className="editor-texto" title={nombre} onMouseDown={sinPerderCursor} onClick={() => alOperar(id)}>{nombre}</button>)}
  </div>;
}

export function BarraCodigo({ lenguaje, alCambiar, alCopiar, copiado, alSalir }) {
  return <div role="toolbar" aria-label={tr('Código')} className="editor-contexto"><strong>{tr('Código')}</strong>
    <select className="editor-campo" data-study-line-field="true" aria-label={tr('Lenguaje del código')} value={lenguaje} onChange={evento => alCambiar(evento.target.value)}>
      {LENGUAJES.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
    </select>
    <button type="button" data-study-plain-button="true" className="editor-texto" title={tr('Copiar código')} onMouseDown={sinPerderCursor} onClick={alCopiar}>{copiado ? tr('Copiado') : tr('Copiar código')}</button>
    <button type="button" data-study-plain-button="true" className="editor-texto" title={`${tr('Salir del bloque')} (Ctrl+Enter)`} onMouseDown={sinPerderCursor} onClick={alSalir}>{tr('Salir del bloque')}</button>
  </div>;
}

export function BarraImagen({ imagen, alCambiar, alEliminar, alEditarFigura }) {
  return <div role="toolbar" aria-label={tr('Imagen')} className="editor-contexto"><strong>{tr('Imagen')}</strong>
    <input type="range" min="10" max="100" value={imagen.ancho} aria-label={tr('Cambiar tamaño de imagen')} onChange={evento => alCambiar({ ancho: Number(evento.target.value) })} /><span>{imagen.ancho}%</span>
    {[['left', tr('Izquierda')], ['center', tr('Centro')], ['right', tr('Derecha')]].map(([id, nombre]) => <button key={id} type="button" data-study-plain-button="true" className="editor-texto" aria-pressed={imagen.alineacion === id} title={nombre} onMouseDown={sinPerderCursor} onClick={() => alCambiar({ alineacion: id })}>{nombre}</button>)}
    <input type="text" className="editor-campo" value={imagen.alt} maxLength={300} aria-label={tr('Descripción de la imagen')} placeholder={tr('Descripción de la imagen')} onChange={evento => alCambiar({ alt: evento.target.value })} />
    {imagen.figura ? <button type="button" data-study-plain-button="true" className="editor-texto" title={tr('Editar figura')} onClick={alEditarFigura}>{tr('Editar figura')}</button> : null}
    <button type="button" data-study-plain-button="true" className="editor-texto" title={tr('Eliminar imagen')} onMouseDown={sinPerderCursor} onClick={alEliminar}>{tr('Eliminar imagen')}</button>
  </div>;
}

export function BuscadorNota({ total, actual, consulta, alConsultar, alIr, alReemplazar, alCerrar }) {
  const [cambio, setCambio] = useState('');
  const entrada = useRef(null);
  useEffect(() => { entrada.current?.focus(); entrada.current?.select(); }, []);
  const boton = (texto, accion, desactivado) => <button type="button" data-study-plain-button="true" className="editor-texto" title={texto} disabled={desactivado} onClick={accion}>{texto}</button>;
  return <div role="search" aria-label={tr('Buscar y reemplazar')} className="editor-contexto" onKeyDown={evento => { if (evento.key === 'Escape') { evento.stopPropagation(); evento.preventDefault(); alCerrar(); } }}>
    <input ref={entrada} type="text" className="editor-campo" value={consulta} aria-label={tr('Buscar en el apunte')} placeholder={tr('Buscar en el apunte')} onChange={evento => alConsultar(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter') { evento.preventDefault(); alIr(evento.shiftKey ? -1 : 1); } }} />
    <span aria-live="polite">{consulta ? total ? tr('{0} de {1}', actual + 1, total) : tr('Sin resultados') : ''}</span>
    {boton(tr('Anterior'), () => alIr(-1), !total)}{boton(tr('Siguiente'), () => alIr(1), !total)}
    <input type="text" className="editor-campo" value={cambio} aria-label={tr('Reemplazar por')} placeholder={tr('Reemplazar por')} onChange={evento => setCambio(evento.target.value)} onKeyDown={evento => { if (evento.key === 'Enter' && total) { evento.preventDefault(); alReemplazar(cambio, false); } }} />
    {boton(tr('Reemplazar'), () => alReemplazar(cambio, false), !total)}{boton(tr('Reemplazar todo'), () => alReemplazar(cambio, true), !total)}
    {boton(tr('Cerrar'), alCerrar)}
  </div>;
}
