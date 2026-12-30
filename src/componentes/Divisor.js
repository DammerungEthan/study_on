import { tr } from '../i18n';
import React, { useRef, useState } from 'react';
import { ajustarAncho, guardarAnchos, leerAnchos, limitesPanel, PANELES } from '../datos/anchosPaneles';

const almacen = () => typeof window === 'undefined' ? null : window.localStorage;

export function useAnchos(disponible) {
  const [anchos, setAnchos] = useState(() => leerAnchos(almacen()));
  return {
    // Sin elegir ninguno, cada columna conserva su medida de siempre.
    de: (panel, inicial) => ajustarAncho(panel, anchos[panel] ?? inicial, disponible),
    fijar: (panel, ancho) => setAnchos(actual => {
      // Otra ventana pudo guardar los suyos mientras tanto.
      const nuevos = { ...leerAnchos(almacen()), ...actual, [panel]: ancho };
      if (ancho === null) delete nuevos[panel];
      guardarAnchos(nuevos, almacen());
      return nuevos;
    }),
    disponible
  };
}

// Va justo después de la columna que ajusta. Mientras se arrastra cambia solo el
// ancho en pantalla: volver a dibujar toda la app en cada movimiento va a tirones.
export function Divisor({ panel, etiqueta, ancho, original, anchos, alFijar, desplazar = 0 }) {
  const arrastre = useRef(null);
  const { minimo, maximo } = limitesPanel(panel, anchos.disponible);
  const columna = nodo => nodo.parentElement.previousElementSibling;
  const pintar = (nodo, valor) => {
    const destino = columna(nodo);
    destino.style.width = `${valor}px`;
    const interior = destino.querySelector(':scope > [data-study-navigation-drawer]');
    if (interior) interior.style.width = `${valor}px`;
    nodo.setAttribute('aria-valuenow', valor);
  };
  const fijar = valor => { alFijar?.(valor); anchos.fijar(panel, valor); };
  const soltar = evento => {
    const actual = arrastre.current;
    arrastre.current = null;
    evento.currentTarget.removeAttribute('data-arrastrando');
    document.body.style.cursor = '';
    if (actual && actual.valor !== actual.inicial) fijar(actual.valor);
  };
  return <div style={{ position: 'relative', zIndex: 20, flex: 'none', width: 0 }}>
    <div role="separator" tabIndex={0} className="divisor" style={{ left: desplazar - 4 }} aria-orientation="vertical" aria-label={etiqueta} title={tr('Arrastra para cambiar el ancho. Doble clic: ancho original')}
      aria-valuenow={ancho} aria-valuemin={minimo} aria-valuemax={maximo}
      onPointerDown={evento => {
        if (evento.button) return;
        evento.preventDefault();
        const nodo = evento.currentTarget;
        nodo.setPointerCapture(evento.pointerId);
        const caja = columna(nodo);
        arrastre.current = { x: evento.clientX, inicial: ancho, valor: ancho, escala: caja.getBoundingClientRect().width / caja.offsetWidth || 1 };
        nodo.setAttribute('data-arrastrando', 'true');
        document.body.style.cursor = 'col-resize';
      }}
      onPointerMove={evento => {
        const actual = arrastre.current;
        if (!actual) return;
        actual.valor = ajustarAncho(panel, actual.inicial + (evento.clientX - actual.x) / actual.escala, anchos.disponible);
        pintar(evento.currentTarget, actual.valor);
      }}
      onPointerUp={soltar} onPointerCancel={soltar}
      onDoubleClick={() => { alFijar?.(ajustarAncho(panel, original ?? PANELES[panel].inicial, anchos.disponible)); anchos.fijar(panel, null); }}
      onKeyDown={evento => {
        const paso = evento.shiftKey ? 48 : 16;
        const valor = { ArrowLeft: ancho - paso, ArrowRight: ancho + paso, Home: minimo, End: maximo }[evento.key];
        if (valor === undefined) return;
        evento.preventDefault();
        evento.stopPropagation();
        fijar(ajustarAncho(panel, valor, anchos.disponible));
      }} />
  </div>;
}
