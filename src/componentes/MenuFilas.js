// Clic derecho en cualquier fila: ofrece las mismas acciones que sus botones, sin declararlas dos veces.
import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react-native';
import { tr } from '../i18n';
import { ACCIONES_DE_FILA } from './ElementosBase';
import { MenuContextual } from './MenuContextual';

const ZONA = '[data-study-zona], [data-study-seccion]';

export function opcionesDeFila(origen) {
  const zona = origen?.closest?.(ZONA);
  if (!zona) return [];
  const propios = [...zona.querySelectorAll('[role="button"]')].filter(boton => ACCIONES_DE_FILA.has(boton) && boton.closest(ZONA) === zona);
  if (!propios.length) return [];
  const acciones = propios.map(boton => {
    const { etiqueta, Icono, peligro } = ACCIONES_DE_FILA.get(boton);
    // Se ejecuta con el menú ya cerrado: al cerrarse devuelve el foco y se lo quitaría al campo que abra la acción.
    return { texto: etiqueta, Icono, peligro, onPress: () => setTimeout(() => boton.click(), 0) };
  });
  const primera = acciones.findIndex(accion => accion.peligro);
  if (primera > 0) acciones[primera] = { ...acciones[primera], separada: true };
  // La fila en sí, si se puede abrir, va primero.
  const fila = zona.matches('[data-study-list-row]') ? null : [...zona.querySelectorAll('[data-study-list-row], [data-study-tree-row], [data-study-project-tree-name]')].find(item => item.closest(ZONA) === zona);
  if (!fila) return acciones;
  return [{ texto: tr('Abrir'), Icono: ArrowUpRight, onPress: () => fila.click() }, ...acciones.map((accion, indice) => indice ? accion : { ...accion, separada: true })];
}

export function MenuFilas({ T }) {
  const [menu, setMenu] = useState(null);
  useEffect(() => {
    const abrir = evento => {
      // El editor tiene su propio menú y los campos usan el del sistema.
      if (evento.defaultPrevented || evento.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const opciones = opcionesDeFila(evento.target);
      if (!opciones.length) return;
      evento.preventDefault();
      // Con la tecla de menú no hay puntero: se abre junto a la fila.
      const caja = evento.target.getBoundingClientRect();
      setMenu({ x: evento.clientX || caja.left + 24, y: evento.clientY || caja.bottom, opciones });
    };
    document.addEventListener('contextmenu', abrir);
    return () => document.removeEventListener('contextmenu', abrir);
  }, []);
  return menu ? <MenuContextual T={T} etiqueta={tr('Acciones')} {...menu} onCerrar={() => setMenu(null)} /> : null;
}
