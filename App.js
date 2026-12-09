// Punto de entrada Expo protegido por un fallback visible ante errores de render.
import React, { useEffect } from 'react';
import Inicio from './src/pantallas/Inicio';
import { VentanaEstudioActivo } from './src/pantallas/VentanaEstudioActivo';
import { VentanaConfiguracion } from './src/pantallas/VentanaConfiguracion';
import { VentanaNotasProyecto } from './src/pantallas/VentanaNotasProyecto';
import { ErrorGlobal } from './src/componentes/ErrorGlobal';

export default function App() {
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const descripcionesIconos = {
      'lucide-plus': 'Agregar', 'lucide-trash': 'Eliminar', 'lucide-trash-2': 'Eliminar',
      'lucide-x': 'Cerrar', 'lucide-pencil': 'Editar', 'lucide-edit': 'Editar',
      'lucide-search': 'Buscar', 'lucide-menu': 'Abrir o cerrar el menú',
      'lucide-chevron-left': 'Anterior', 'lucide-chevron-right': 'Siguiente',
      'lucide-arrow-left': 'Volver', 'lucide-check': 'Confirmar',
      'lucide-play': 'Iniciar o reproducir', 'lucide-pause': 'Pausar',
      'lucide-download': 'Descargar o exportar', 'lucide-upload': 'Importar o cargar',
      'lucide-folder-plus': 'Crear carpeta', 'lucide-folder': 'Abrir carpeta',
      'lucide-palette': 'Cambiar color', 'lucide-settings': 'Abrir configuración',
      'lucide-calendar': 'Abrir calendario', 'lucide-clock': 'Temporizador',
      'lucide-volume-2': 'Controlar música', 'lucide-music-2': 'Abrir música'
    };
    const describir = boton => {
      if (!(boton instanceof HTMLElement) || (boton.hasAttribute('title') && boton.dataset.studyTooltip !== 'true')) return;
      const accesible = boton.getAttribute('aria-label') || boton.getAttribute('data-tooltip');
      const texto = (boton.innerText || boton.textContent || '').replace(/\s+/g, ' ').trim();
      const icono = boton.querySelector('svg')?.getAttribute('class')?.split(/\s+/).find(clase => clase.startsWith('lucide-'));
      const descripcion = accesible || (texto && texto.length <= 100 ? texto : '') || descripcionesIconos[icono] || 'Acción de Study On';
      boton.setAttribute('title', descripcion);
      boton.dataset.studyTooltip = 'true';
    };
    const procesar = raiz => {
      if (raiz instanceof Element && raiz.matches('button,[role="button"]')) describir(raiz);
      raiz.querySelectorAll?.('button,[role="button"]').forEach(describir);
    };
    procesar(document);
    const observador = new MutationObserver(cambios => cambios.forEach(cambio => {
      if (cambio.type === 'childList') {
        cambio.addedNodes.forEach(nodo => { if (nodo.nodeType === 1) procesar(nodo); });
        cambio.target.closest?.('button,[role="button"]') && describir(cambio.target.closest('button,[role="button"]'));
      } else if (cambio.type === 'characterData') cambio.target.parentElement?.closest('button,[role="button"]') && describir(cambio.target.parentElement.closest('button,[role="button"]'));
      else if (cambio.target instanceof HTMLElement) describir(cambio.target);
    }));
    observador.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'data-tooltip'] });
    return () => observador.disconnect();
  }, []);
  const vista = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('vista') : null;
  const contenido = vista === 'estudio-activo' ? <VentanaEstudioActivo />
    : vista === 'configuracion' ? <VentanaConfiguracion />
      : vista === 'notas-proyecto' ? <VentanaNotasProyecto />
      : <Inicio />;
  return <ErrorGlobal>{contenido}</ErrorGlobal>;
}
