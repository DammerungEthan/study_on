import { tr } from '../i18n';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Circle, Hexagon, MousePointer2, MoveUpRight, Redo2, Slash, Trash2, Type, Undo2, Dot } from 'lucide-react-native';
import { BotonDialogo, Dialogo, PieDialogo } from './Dialogo';
import { coloresTexto } from '../datos/coloresNota';
import { expresionValida } from '../datos/expresion';
import {
  ALTO, ANCHO, aMatematicas, aPantalla, ajustar, desplazarVista, elementoEn, escalarVista, limpiarNumero, MAX_ELEMENTOS, MAX_VERTICES,
  moverElemento, moverTirador, pasoDe, svgDeFigura, tieneEjes, tiradores, VISTAS
} from '../datos/figura';

const HERRAMIENTAS = [
  ['mover', tr('Mover'), MousePointer2, tr('Arrastra un elemento o sus puntos. Arrastra el fondo para desplazar el plano.')],
  ['punto', tr('Punto'), Dot, tr('Pulsa donde va el punto.')],
  ['segmento', tr('Segmento'), Slash, tr('Arrastra de un extremo al otro.')],
  ['vector', tr('Vector'), MoveUpRight, tr('Arrastra desde el origen hasta la punta.')],
  ['circulo', tr('Círculo'), Circle, tr('Arrastra desde el centro hacia fuera.')],
  ['poligono', tr('Polígono'), Hexagon, tr('Pulsa cada vértice; vuelve al primero o pulsa Intro para cerrar.')],
  ['texto', tr('Texto'), Type, tr('Pulsa donde va el texto y escríbelo a la derecha.')]
];
const NOMBRES = { funcion: tr('Función'), punto: tr('Punto'), segmento: tr('Segmento'), vector: tr('Vector'), circulo: tr('Círculo'), poligono: tr('Polígono'), texto: tr('Texto') };
const EJEMPLOS = ['x^2', 'sen(x)', '1/x', 'sqrt(x)', 'e^x', 'ln(x)'];
const MAX_PASOS = 100;

const corto = valor => String(limpiarNumero(Math.round(valor * 1000) / 1000));
const resumen = e => e.t === 'funcion' ? `y = ${e.e}`
  : e.t === 'punto' ? `${e.n || tr('Punto')} (${corto(e.x)}; ${corto(e.y)})`
    : e.t === 'texto' ? e.n || tr('Texto')
      : e.t === 'circulo' ? `${e.n || tr('Círculo')} r = ${corto(e.r)}`
        : e.t === 'poligono' ? `${e.n || tr('Polígono')} (${e.p.length})`
          : `${e.n || NOMBRES[e.t]} (${corto(e.x1)}; ${corto(e.y1)}) → (${corto(e.x2)}; ${corto(e.y2)})`;

// Deja escribir «-» o «2,» sin perderlos; aplica en cuanto es un número.
function Numero({ etiqueta, valor, alCambiar, opcional }) {
  const [borrador, setBorrador] = useState(null);
  return <label className="figura-numero"><span>{etiqueta}</span>
    <input type="text" inputMode="decimal" className="editor-campo" value={borrador ?? (valor === undefined ? '' : corto(valor))}
      onChange={evento => {
        const texto = evento.target.value;
        setBorrador(texto);
        const n = Number(texto.replace(',', '.'));
        if (texto.trim() && Number.isFinite(n) && Math.abs(n) <= 1e6) alCambiar(n);
        else if (!texto.trim() && opcional) alCambiar(undefined);
      }}
      onBlur={() => setBorrador(null)} />
  </label>;
}

export function DialogoFigura({ T, figura: inicial, fondo, oscura, editando, alGuardar, alCerrar }) {
  const [historial, setHistorial] = useState({ pasos: [inicial], indice: 0 });
  // Lo que se ve mientras se arrastra, antes de pasar al historial.
  const [provisional, setProvisional] = useState(null);
  const [herramienta, setHerramienta] = useState('mover');
  const [seleccionado, setSeleccionado] = useState(-1);
  const [vertices, setVertices] = useState([]);
  const [funcion, setFuncion] = useState('');
  const [aviso, setAviso] = useState('');
  const gesto = useRef(null);
  const lienzo = useRef(null);
  const rotulo = useRef(null);
  const figura = provisional || historial.pasos[historial.indice];
  const vista = figura.vista;
  const elemento = figura.elementos[seleccionado];
  const conEjes = tieneEjes(figura);
  const colores = [{ nombre: tr('Color de la figura'), valor: '' }, ...coloresTexto(oscura)];

  const guardarPaso = nueva => {
    setProvisional(null);
    setHistorial(previo => {
      const pasos = [...previo.pasos.slice(0, previo.indice + 1), nueva].slice(-MAX_PASOS);
      return { pasos, indice: pasos.length - 1 };
    });
  };
  const cambiar = cambios => guardarPaso({ ...figura, ...cambios });
  const cambiarElemento = cambios => cambiar({ elementos: figura.elementos.map((e, i) => {
    if (i !== seleccionado) return e;
    const nuevo = { ...e, ...cambios };
    Object.keys(nuevo).forEach(clave => { if (nuevo[clave] === undefined) delete nuevo[clave]; });
    return nuevo;
  }) });
  const viajar = paso => {
    setHistorial(previo => ({ ...previo, indice: Math.max(0, Math.min(previo.pasos.length - 1, previo.indice + paso)) }));
    setProvisional(null);
    setSeleccionado(-1);
  };
  const agregar = nuevo => {
    if (figura.elementos.length >= MAX_ELEMENTOS) { setAviso(tr('La figura ya tiene el máximo de {0} elementos.', MAX_ELEMENTOS)); return false; }
    setAviso('');
    cambiar({ elementos: [...figura.elementos, nuevo] });
    setSeleccionado(figura.elementos.length);
    return true;
  };
  const quitar = indice => {
    cambiar({ elementos: figura.elementos.filter((_, i) => i !== indice) });
    setSeleccionado(-1);
  };
  const agregarFuncion = (expresion = funcion) => {
    if (!expresionValida(expresion)) { setAviso(tr('No se entiende la función. Ejemplos: x^2, 2sen(x), 1/(x-1).')); return; }
    if (agregar({ t: 'funcion', e: expresion.trim().replace(/^y\s*=\s*/i, '') })) setFuncion('');
  };
  const cerrarPoligono = puntos => {
    setVertices([]);
    if (puntos.length >= 3) agregar({ t: 'poligono', p: puntos });
    else setAviso(tr('Un polígono necesita al menos tres vértices.'));
  };
  const elegirHerramienta = id => { setHerramienta(id); setVertices([]); setAviso(''); };
  // Para quien no usa ratón: Intro añade la figura en el centro del plano.
  const agregarEnCentro = () => {
    const cx = ajustar((vista.x0 + vista.x1) / 2, vista);
    const cy = ajustar((vista.y0 + vista.y1) / 2, vista);
    const d = limpiarNumero(pasoDe(vista.x1 - vista.x0) * 2);
    if (herramienta === 'punto') agregar({ t: 'punto', x: cx, y: cy });
    else if (herramienta === 'texto') { if (agregar({ t: 'texto', x: cx, y: cy, n: tr('Texto') })) enfocarRotulo(); }
    else if (herramienta === 'segmento' || herramienta === 'vector') agregar({ t: herramienta, x1: cx, y1: cy, x2: cx + d, y2: cy + d });
    else if (herramienta === 'circulo') agregar({ t: 'circulo', x: cx, y: cy, r: d });
    else if (herramienta === 'poligono') agregar({ t: 'poligono', p: [[cx - d, cy - d], [cx + d, cy - d], [cx, cy + d]] });
  };
  const enfocarRotulo = () => setTimeout(() => { rotulo.current?.focus(); rotulo.current?.select(); }, 0);

  const punto = evento => {
    const caja = lienzo.current.getBoundingClientRect();
    const px = (evento.clientX - caja.left) / caja.width * ANCHO;
    const py = (evento.clientY - caja.top) / caja.height * ALTO;
    const [x, y] = aMatematicas(vista, px, py);
    return { px, py, x: evento.altKey ? limpiarNumero(x) : ajustar(x, vista), y: evento.altKey ? limpiarNumero(y) : ajustar(y, vista), libre: [x, y] };
  };
  const cerca = (p, q) => { const [x, y] = aPantalla(vista, ...q); return Math.hypot(p.px - x, p.py - y) <= 12; };
  const alBajar = evento => {
    if (evento.button !== 0) return;
    evento.preventDefault();
    lienzo.current.focus({ preventScroll: true });
    const p = punto(evento);
    setAviso('');
    if (herramienta === 'punto') { agregar({ t: 'punto', x: p.x, y: p.y }); return; }
    if (herramienta === 'texto') { if (agregar({ t: 'texto', x: p.x, y: p.y, n: tr('Texto') })) enfocarRotulo(); return; }
    if (herramienta === 'poligono') {
      if (vertices.length >= 3 && cerca(p, vertices[0])) cerrarPoligono(vertices);
      else if (vertices.length < MAX_VERTICES && !vertices.some(q => q[0] === p.x && q[1] === p.y)) setVertices([...vertices, [p.x, p.y]]);
      return;
    }
    try { lienzo.current.setPointerCapture(evento.pointerId); } catch { /* Puntero sintético: se sigue sin captura. */ }
    if (herramienta !== 'mover') { gesto.current = { tipo: 'nuevo', inicio: p, base: figura }; return; }
    const tirador = elemento ? tiradores(elemento).findIndex(q => cerca(p, q)) : -1;
    if (tirador >= 0) { gesto.current = { tipo: 'tirador', indice: seleccionado, tirador, base: figura, inicio: p }; return; }
    const indice = elementoEn(figura, p.px, p.py);
    setSeleccionado(indice);
    if (indice >= 0) gesto.current = { tipo: 'elemento', indice, base: figura, inicio: p };
    else if (conEjes || figura.base === 'recta') gesto.current = { tipo: 'vista', base: figura, inicio: p };
  };
  const nuevoDe = (inicio, fin) => herramienta === 'circulo'
    ? { t: 'circulo', x: inicio.x, y: inicio.y, r: limpiarNumero(Math.hypot(fin.x - inicio.x, fin.y - inicio.y)) }
    : { t: herramienta, x1: inicio.x, y1: inicio.y, x2: fin.x, y2: fin.y };
  const alMover = evento => {
    const g = gesto.current;
    if (!g) return;
    const p = punto(evento);
    const base = g.base;
    if (g.tipo === 'vista') {
      // La vista sigue al puntero: se mide siempre desde donde empezó el gesto.
      const caja = lienzo.current.getBoundingClientRect();
      const dx = (evento.clientX - caja.left) / caja.width * ANCHO - g.inicio.px;
      const dy = (evento.clientY - caja.top) / caja.height * ALTO - g.inicio.py;
      g.final = { ...base, vista: desplazarVista(base.vista, -dx / ANCHO * (base.vista.x1 - base.vista.x0), dy / ALTO * (base.vista.y1 - base.vista.y0)) };
    } else if (g.tipo === 'nuevo') {
      const nuevo = nuevoDe(g.inicio, p);
      g.final = Math.hypot(p.px - g.inicio.px, p.py - g.inicio.py) > 6 ? { ...base, elementos: [...base.elementos, nuevo] } : null;
    } else {
      const original = base.elementos[g.indice];
      const movido = g.tipo === 'tirador' ? moverTirador(original, g.tirador, [p.x, p.y]) : moverElemento(original, p.x - g.inicio.x, p.y - g.inicio.y);
      g.final = JSON.stringify(movido) === JSON.stringify(original) ? null : { ...base, elementos: base.elementos.map((e, i) => i === g.indice ? movido : e) };
    }
    setProvisional(g.final);
  };
  const alSoltar = () => {
    const g = gesto.current;
    gesto.current = null;
    if (!g) return;
    if (g.tipo === 'nuevo') {
      if (!g.final) { setProvisional(null); setAviso(HERRAMIENTAS.find(h => h[0] === herramienta)[3]); return; }
      // El paso arrastrado ya contiene el elemento nuevo: no se vuelve a añadir.
      const nuevo = g.final.elementos.at(-1);
      if (nuevo.t === 'circulo' && !(nuevo.r > 0) || g.base.elementos.length >= MAX_ELEMENTOS) {
        setProvisional(null);
        if (g.base.elementos.length >= MAX_ELEMENTOS) setAviso(tr('La figura ya tiene el máximo de {0} elementos.', MAX_ELEMENTOS));
        return;
      }
      guardarPaso(g.final);
      setSeleccionado(g.base.elementos.length);
      return;
    }
    if (g.final) guardarPaso(g.final); else setProvisional(null);
  };
  const acercar = factor => cambiar({ vista: escalarVista(vista, factor) });
  const alTeclear = evento => {
    const hacer = accion => { evento.preventDefault(); evento.stopPropagation(); accion(); };
    const direccion = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[evento.key];
    if (direccion) {
      const paso = pasoDe(vista.x1 - vista.x0) / 2;
      if (elemento) hacer(() => cambiar({ elementos: figura.elementos.map((e, i) => i === seleccionado ? moverElemento(e, direccion[0] * paso, direccion[1] * paso) : e) }));
      else if (conEjes) hacer(() => cambiar({ vista: desplazarVista(vista, direccion[0] * paso * 2, direccion[1] * paso * 2) }));
    } else if (evento.key === 'Delete' || evento.key === 'Backspace') { if (elemento) hacer(() => quitar(seleccionado)); }
    else if (evento.key === 'Enter' && !evento.ctrlKey) hacer(() => vertices.length ? cerrarPoligono(vertices) : agregarEnCentro());
    else if (conEjes && (evento.key === '+' || evento.key === '-')) hacer(() => acercar(evento.key === '+' ? 0.8 : 1.25));
  };
  const atajos = evento => {
    const tecla = evento.key.toLowerCase();
    const escribiendo = /^(INPUT|TEXTAREA)$/.test(evento.target.tagName);
    if ((evento.ctrlKey || evento.metaKey) && tecla === 'enter') { evento.preventDefault(); alGuardar(figura); }
    else if ((evento.ctrlKey || evento.metaKey) && !escribiendo && (tecla === 'z' || tecla === 'y')) { evento.preventDefault(); viajar(tecla === 'y' || evento.shiftKey ? 1 : -1); }
  };
  // Escape primero deshace la acción en curso; no cierra con trabajo sin guardar.
  const alEscapar = () => {
    if (vertices.length) setVertices([]);
    else if (seleccionado >= 0) setSeleccionado(-1);
    else if (historial.indice === 0) alCerrar();
    else setAviso(tr('Hay cambios sin insertar: pulsa Cancelar para descartarlos.'));
  };
  useEffect(() => {
    const nodo = lienzo.current;
    if (!nodo || !conEjes) return undefined;
    const rueda = evento => { evento.preventDefault(); acercar(evento.deltaY < 0 ? 0.85 : 1 / 0.85); };
    nodo.addEventListener('wheel', rueda, { passive: false });
    return () => nodo.removeEventListener('wheel', rueda);
  });

  const campos = () => {
    const e = elemento;
    const n = (clave, etiqueta, extra = {}) => <Numero key={`${seleccionado}-${clave}`} etiqueta={etiqueta} valor={e[clave]} alCambiar={valor => cambiarElemento({ [clave]: valor })} {...extra} />;
    return <div className="figura-ficha">
      {e.t === 'funcion' ? <>
        <label className="figura-numero ancho"><span>y =</span><input type="text" className="editor-campo" value={e.e} maxLength={200} aria-label={tr('Expresión de la función')} aria-invalid={!expresionValida(e.e)} onChange={evento => cambiarElemento({ e: evento.target.value })} /></label>
        <span className="figura-nota">{tr('Sombrear el área entre:')}</span>
        {n('desde', tr('x inicial'), { opcional: true })}{n('hasta', tr('x final'), { opcional: true })}
      </> : null}
      {e.t === 'punto' || e.t === 'texto' ? <>{n('x', 'x')}{n('y', 'y')}</> : null}
      {e.t === 'circulo' ? <>{n('x', 'x')}{n('y', 'y')}<Numero key={`${seleccionado}-r`} etiqueta={tr('Radio')} valor={e.r} alCambiar={valor => { if (valor > 0) cambiarElemento({ r: valor }); }} /></> : null}
      {e.t === 'segmento' || e.t === 'vector' ? <>{n('x1', 'x₁')}{n('y1', 'y₁')}{n('x2', 'x₂')}{n('y2', 'y₂')}</> : null}
      <label className="figura-numero ancho"><span>{tr('Nombre')}</span><input ref={rotulo} type="text" className="editor-campo" value={e.n || ''} maxLength={60} aria-label={tr('Nombre que se muestra')} onChange={evento => cambiarElemento({ n: evento.target.value || undefined })} /></label>
      <div className="editor-muestras" role="radiogroup" aria-label={tr('Color del elemento')}>{colores.map(color => <button key={color.nombre} type="button" role="radio" aria-checked={(e.c || '') === color.valor} aria-label={color.nombre} title={color.nombre} data-study-plain-button="true" className="editor-muestra" style={{ background: color.valor || figura.color }} onClick={() => cambiarElemento({ c: color.valor || undefined })} />)}</div>
    </div>;
  };

  const boton = (texto, accion, extra = {}) => <button type="button" data-study-plain-button="true" className="editor-texto" title={texto} onClick={accion} {...extra}>{texto}</button>;
  const ayuda = HERRAMIENTAS.find(h => h[0] === herramienta)[3];

  return <Dialogo T={T} titulo={editando ? tr('Editar figura') : tr('Dibujar sobre la figura')} ancho={900} conservar onCerrar={alEscapar}
    cabecera={<div style={{ display: 'flex', gap: 2 }}>
      <button type="button" data-study-plain-button="true" className="editor-boton" aria-label={tr('Deshacer')} title={`${tr('Deshacer')} (Ctrl+Z)`} disabled={!historial.indice} onClick={() => viajar(-1)}><Undo2 size={15} color={T.text} /></button>
      <button type="button" data-study-plain-button="true" className="editor-boton" aria-label={tr('Rehacer')} title={`${tr('Rehacer')} (Ctrl+Y)`} disabled={historial.indice >= historial.pasos.length - 1} onClick={() => viajar(1)}><Redo2 size={15} color={T.text} /></button>
    </div>}>
    <View onKeyDown={atajos}>
      <div role="radiogroup" aria-label={tr('Herramientas de dibujo')} className="figura-herramientas">
        {HERRAMIENTAS.map(([id, nombre, Icono]) => <button key={id} type="button" role="radio" aria-checked={herramienta === id} data-study-plain-button="true" className="editor-texto" onClick={() => elegirHerramienta(id)}><Icono size={15} color={herramienta === id ? T.accentText : T.text} />{nombre}</button>)}
      </div>
      <div className="figura-cuerpo">
        <div className="figura-principal">
          <div ref={lienzo} className="figura-lienzo" tabIndex={0} role="application" data-herramienta={herramienta}
            aria-label={tr('Lienzo de la figura, {0} elementos. Flechas: mover. Intro: añadir en el centro. Suprimir: borrar.', figura.elementos.length)}
            style={{ background: fondo }} onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} onKeyDown={alTeclear}
            onDoubleClick={() => { if (vertices.length >= 3) cerrarPoligono(vertices); else if (elemento) enfocarRotulo(); }}
            dangerouslySetInnerHTML={{ __html: svgDeFigura(figura, { seleccionado: herramienta === 'mover' ? seleccionado : -1, borrador: vertices, acento: T.accent }) }} />
          <span className="figura-nota" aria-live="polite">{aviso || ayuda}</span>
          <div className="figura-opciones">
            {conEjes ? <>
              {boton(tr('Acercar'), () => acercar(0.8))}{boton(tr('Alejar'), () => acercar(1.25))}{boton(tr('Centrar'), () => cambiar({ vista: { ...(VISTAS[figura.base] || VISTAS.plano) } }))}
              {boton(tr('Cuadrícula'), () => cambiar({ rejilla: !figura.rejilla }), { 'aria-pressed': figura.rejilla })}
              <input type="text" className="editor-campo figura-eje" value={figura.ejeX || ''} maxLength={20} placeholder="x" aria-label={tr('Nombre del eje horizontal')} title={tr('Nombre del eje horizontal')} onChange={evento => cambiar({ ejeX: evento.target.value })} />
              <input type="text" className="editor-campo figura-eje" value={figura.ejeY || ''} maxLength={20} placeholder="y" aria-label={tr('Nombre del eje vertical')} title={tr('Nombre del eje vertical')} onChange={evento => cambiar({ ejeY: evento.target.value })} />
            </> : null}
            {boton(tr('Con relleno'), () => cambiar({ relleno: !figura.relleno }), { 'aria-pressed': figura.relleno })}
          </div>
        </div>
        <div className="figura-lateral">
          {conEjes ? <div className="figura-seccion">
            <strong>{tr('Graficar una función')}</strong>
            <div className="figura-funcion"><span>y =</span>
              <input type="text" className="editor-campo" value={funcion} maxLength={200} placeholder="x^2 - 2x" aria-label={tr('Función nueva')} autoFocus
                onChange={evento => { setFuncion(evento.target.value); setAviso(''); }} onKeyDown={evento => { if (evento.key === 'Enter' && !evento.ctrlKey) { evento.preventDefault(); agregarFuncion(); } }} />
              {boton(tr('Añadir'), () => agregarFuncion())}
            </div>
            <div className="figura-opciones">{EJEMPLOS.map(ejemplo => <button key={ejemplo} type="button" data-study-plain-button="true" className="editor-simbolo" aria-label={tr('Graficar {0}', ejemplo)} onClick={() => agregarFuncion(ejemplo)}>{ejemplo}</button>)}</div>
          </div> : null}
          <div className="figura-seccion">
            <strong>{tr('Elementos')}</strong>
            {!figura.elementos.length ? <span className="figura-nota">{tr('Aún no hay nada dibujado. Elige una herramienta arriba y pulsa sobre la figura.')}</span> : null}
            <div className="figura-lista">{figura.elementos.map((e, i) => <React.Fragment key={i}>
              <div className="figura-fila">
                <button type="button" data-study-plain-button="true" className="editor-texto" aria-pressed={i === seleccionado} onClick={() => { setSeleccionado(i === seleccionado ? -1 : i); setHerramienta('mover'); setVertices([]); }}>
                  <span className="figura-color" style={{ background: e.c || figura.color }} />{resumen(e)}</button>
                <button type="button" data-study-plain-button="true" className="editor-boton" aria-label={tr('Quitar {0}', resumen(e))} title={tr('Quitar')} onClick={() => quitar(i)}><Trash2 size={13} color={T.muted} /></button>
              </div>
              {i === seleccionado ? campos() : null}
            </React.Fragment>)}</div>
          </div>
        </div>
      </div>
    </View>
    <PieDialogo>
      <BotonDialogo T={T} texto={tr('Cancelar')} onPress={alCerrar} />
      <BotonDialogo T={T} principal texto={editando ? tr('Guardar cambios') : tr('Insertar')} onPress={() => alGuardar(figura)} />
    </PieDialogo>
  </Dialogo>;
}
