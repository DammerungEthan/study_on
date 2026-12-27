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
      'lucide-search': 'Buscar', 'lucide-settings': 'Abrir configuración', 'lucide-menu': 'Abrir o cerrar el menú',
      'lucide-chevron-left': 'Anterior', 'lucide-chevron-right': 'Siguiente',
      'lucide-arrow-left': 'Volver', 'lucide-check': 'Confirmar',
      'lucide-play': 'Iniciar o reproducir', 'lucide-pause': 'Pausar',
      'lucide-download': 'Descargar o exportar', 'lucide-upload': 'Importar o cargar',
      'lucide-folder-plus': 'Crear carpeta', 'lucide-folder': 'Abrir carpeta',
      'lucide-palette': 'Cambiar color', 'lucide-notebook-pen': 'Ver apuntes', 'lucide-paint-bucket': 'Cambiar el color de la hoja', 'lucide-settings': 'Abrir configuración',
      'lucide-calendar': 'Abrir calendario', 'lucide-clock': 'Temporizador',
      'lucide-arrow-down': 'Mover hacia abajo', 'lucide-arrow-up': 'Mover hacia arriba',
      'lucide-volume-2': 'Controlar música', 'lucide-music-2': 'Abrir música',
      'lucide-grip-vertical': 'Mover o reordenar', 'lucide-layers-3': 'Abrir mazo',
      'lucide-book-open': 'Abrir apuntes', 'lucide-book-open-check': 'Revisar aprendizaje',
      'lucide-calendar-days': 'Abrir calendario', 'lucide-calendar-clock': 'Ver horario',
      'lucide-link-2': 'Mostrar enlaces', 'lucide-archive': 'Archivar',
      'lucide-archive-restore': 'Restaurar del archivo', 'lucide-image-plus': 'Agregar imagen',
      'lucide-list-checks': 'Practicar tarjetas', 'lucide-list-todo': 'Ver tareas',
      'lucide-activity': 'Ver actividad', 'lucide-save': 'Guardar cambios',
      'lucide-align-center': 'Centrar texto', 'lucide-align-left': 'Alinear a la izquierda',
      'lucide-align-right': 'Alinear a la derecha', 'lucide-file-down': 'Exportar archivo',
      'lucide-file-text': 'Abrir nota', 'lucide-heading-2': 'Aplicar encabezado',
      'lucide-italic': 'Aplicar cursiva', 'lucide-list': 'Crear lista',
      'lucide-list-ordered': 'Crear lista numerada', 'lucide-table-2': 'Insertar tabla',
      'lucide-type': 'Cambiar tamaño de texto', 'lucide-underline': 'Subrayar texto',
      'lucide-redo-2': 'Rehacer', 'lucide-undo-2': 'Deshacer',
      'lucide-check-circle-2': 'Marcar completado', 'lucide-circle': 'Marcar pendiente',
      'lucide-external-link': 'Abrir enlace', 'lucide-maximize-2': 'Maximizar ventana',
      'lucide-minimize-2': 'Minimizar ventana', 'lucide-minus': 'Reducir valor',
      'lucide-folder-open': 'Abrir carpeta', 'lucide-repeat': 'Repetir pista',
      'lucide-shuffle': 'Reproducir en orden aleatorio', 'lucide-skip-back': 'Pista anterior',
      'lucide-skip-forward': 'Pista siguiente', 'lucide-eye': 'Mostrar vista previa',
      'lucide-lightbulb': 'Mostrar pista', 'lucide-clock-3': 'Ver tiempo',
      'lucide-flame': 'Ver racha', 'lucide-history': 'Ver historial',
      'lucide-settings-2': 'Abrir configuración', 'lucide-chevron-down': 'Expandir opciones',
      'lucide-chevron-up': 'Contraer opciones', 'lucide-timer': 'Abrir temporizador',
      'lucide-sigma': 'Insertar fórmula', 'lucide-bold': 'Aplicar negrita',
      'lucide-rotate-ccw': 'Repasar o restaurar',
      'lucide-circle-check': 'Marcar completado', 'lucide-check-circle': 'Marcar completado'
    };
    const describir = boton => {
      if (!(boton instanceof HTMLElement) || (boton.hasAttribute('title') && boton.dataset.studyTooltip !== 'true')) return;
      const accesible = boton.getAttribute('aria-label') || boton.getAttribute('data-tooltip');
      // textContent y no innerText: innerText obliga a recalcular la pantalla.
      const texto = (boton.textContent || '').replace(/\s+/g, ' ').trim();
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
