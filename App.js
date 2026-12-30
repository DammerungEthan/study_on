import { tr } from './src/i18n';
// Punto de entrada Expo protegido por un fallback visible ante errores de render.
import React, { useEffect } from 'react';
import Inicio from './src/pantallas/Inicio';
import { VentanaConfiguracion } from './src/pantallas/VentanaConfiguracion';
import { ErrorGlobal } from './src/componentes/ErrorGlobal';

export default function App() {
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const descripcionesIconos = {
      'lucide-info': tr('Acerca de'), 'lucide-arrow-up-right': tr('Abrir'), 'lucide-more-horizontal': tr('Más acciones'), 'lucide-graduation-cap': tr('Notas'), 'lucide-layout-dashboard': tr('Resumen'), 'lucide-plus': tr('Agregar'), 'lucide-trash': tr('Eliminar'), 'lucide-trash-2': tr('Eliminar'),
      'lucide-refresh-cw': tr('Buscar de nuevo'), 'lucide-hexagon': tr('Polígono'), 'lucide-mouse-pointer-2': tr('Mover'), 'lucide-move-up-right': tr('Vector'), 'lucide-slash': tr('Segmento'), 'lucide-dot': tr('Punto'),
      'lucide-chart-spline': tr('Gráfica'), 'lucide-code': tr('Código'), 'lucide-heading-1': tr('Título 1'), 'lucide-heading-3': tr('Título 3'), 'lucide-pilcrow': tr('Texto normal'), 'lucide-quote': tr('Cita'), 'lucide-keyboard': tr('Editor de apuntes'),
      'lucide-x': tr('Cerrar'), 'lucide-pencil': tr('Editar'), 'lucide-edit': tr('Editar'),
      'lucide-search': tr('Buscar'), 'lucide-settings': tr('Abrir configuración'), 'lucide-menu': tr('Abrir o cerrar el menú'),
      'lucide-chevron-left': tr('Anterior'), 'lucide-chevron-right': tr('Siguiente'),
      'lucide-arrow-left': tr('Volver'), 'lucide-check': tr('Confirmar'),
      'lucide-play': tr('Iniciar o reproducir'), 'lucide-pause': tr('Pausar'),
      'lucide-download': tr('Descargar o exportar'), 'lucide-upload': tr('Importar o cargar'),
      'lucide-folder-plus': tr('Crear carpeta'), 'lucide-folder': tr('Abrir carpeta'),
      'lucide-palette': tr('Cambiar color'), 'lucide-notebook-pen': tr('Ver apuntes'), 'lucide-paint-bucket': tr('Cambiar el color de la hoja'), 'lucide-settings': tr('Abrir configuración'),
      'lucide-calendar': tr('Abrir calendario'), 'lucide-clock': tr('Temporizador'),
      'lucide-arrow-down': tr('Mover hacia abajo'), 'lucide-arrow-up': tr('Mover hacia arriba'),
      'lucide-volume-2': tr('Controlar música'), 'lucide-accessibility': tr('Accesibilidad'), 'lucide-house': tr('Inicio'), 'lucide-cloud': tr('Sincronización'), 'lucide-database': tr('Datos y respaldos'), 'lucide-music': tr('Música'), 'lucide-sliders-horizontal': tr('General'), 'lucide-target': tr('Metas y paneles'), 'lucide-music-2': tr('Abrir música'),
      'lucide-grip-vertical': tr('Mover o reordenar'), 'lucide-layers-3': tr('Abrir mazo'), 'lucide-copy': tr('Copiar'), 'lucide-scissors': tr('Cortar'),
      'lucide-shapes': tr('Insertar forma'), 'lucide-clipboard-paste': tr('Pegar'), 'lucide-clipboard-type': tr('Pegar sin formato'), 'lucide-text-select': tr('Seleccionar todo'), 'lucide-highlighter': tr('Resaltar'),
      'lucide-bold': tr('Negrita'), 'lucide-italic': tr('Cursiva'), 'lucide-underline': tr('Subrayado'), 'lucide-remove-formatting': tr('Quitar formato'), 'lucide-indent-increase': tr('Aumentar sangría'), 'lucide-indent-decrease': tr('Reducir sangría'), 'lucide-minus': tr('Línea divisoria'), 'lucide-separator-horizontal': tr('Salto de página'), 'lucide-superscript': tr('Superíndice'), 'lucide-subscript': tr('Subíndice'),
      'lucide-book-open': tr('Abrir apuntes'), 'lucide-book-open-check': tr('Revisar aprendizaje'),
      'lucide-calendar-days': tr('Abrir calendario'), 'lucide-calendar-clock': tr('Ver horario'),
      'lucide-link-2': tr('Mostrar enlaces'), 'lucide-archive': tr('Archivar'),
      'lucide-archive-restore': tr('Restaurar del archivo'), 'lucide-image-plus': tr('Agregar imagen'),
      'lucide-list-checks': tr('Practicar tarjetas'), 'lucide-list-todo': tr('Ver tareas'),
      'lucide-activity': tr('Ver actividad'), 'lucide-save': tr('Guardar cambios'),
      'lucide-align-center': tr('Centrar texto'), 'lucide-align-left': tr('Alinear a la izquierda'),
      'lucide-align-right': tr('Alinear a la derecha'), 'lucide-file-down': tr('Exportar archivo'),
      'lucide-file-text': tr('Abrir nota'), 'lucide-heading-2': tr('Aplicar encabezado'),
      'lucide-italic': tr('Aplicar cursiva'), 'lucide-list': tr('Crear lista'),
      'lucide-list-ordered': tr('Crear lista numerada'), 'lucide-table-2': tr('Insertar tabla'),
      'lucide-type': tr('Cambiar tamaño de texto'), 'lucide-underline': tr('Subrayar texto'),
      'lucide-redo-2': tr('Rehacer'), 'lucide-undo-2': tr('Deshacer'),
      'lucide-check-circle-2': tr('Marcar completado'), 'lucide-circle': tr('Marcar pendiente'),
      'lucide-external-link': tr('Abrir enlace'), 'lucide-maximize-2': tr('Maximizar ventana'),
      'lucide-minimize-2': tr('Minimizar ventana'), 'lucide-minus': tr('Reducir valor'),
      'lucide-folder-open': tr('Abrir carpeta'), 'lucide-repeat': tr('Repetir pista'),
      'lucide-shuffle': tr('Reproducir en orden aleatorio'), 'lucide-skip-back': tr('Pista anterior'),
      'lucide-skip-forward': tr('Pista siguiente'), 'lucide-eye': tr('Mostrar vista previa'),
      'lucide-lightbulb': tr('Mostrar pista'), 'lucide-clock-3': tr('Ver tiempo'),
      'lucide-flame': tr('Ver racha'), 'lucide-history': tr('Ver historial'),
      'lucide-settings-2': tr('Abrir configuración'), 'lucide-chevron-down': tr('Expandir opciones'),
      'lucide-chevron-up': tr('Contraer opciones'), 'lucide-hourglass': tr('Temporizador'), 'lucide-timer': tr('Abrir temporizador'),
      'lucide-sigma': tr('Insertar fórmula'), 'lucide-bold': tr('Aplicar negrita'),
      'lucide-rotate-ccw': tr('Repasar o restaurar'),
      'lucide-circle-check': tr('Marcar completado'), 'lucide-check-circle': tr('Marcar completado'),
      'lucide-ellipsis': tr('Más opciones'), 'lucide-strikethrough': tr('Tachado')
    };
    const describir = boton => {
      if (!(boton instanceof HTMLElement) || (boton.hasAttribute('title') && boton.dataset.studyTooltip !== 'true')) return;
      const accesible = boton.getAttribute('aria-label') || boton.getAttribute('data-tooltip');
      // textContent y no innerText: innerText obliga a recalcular la pantalla.
      const texto = (boton.textContent || '').replace(/\s+/g, ' ').trim();
      const icono = boton.querySelector('svg')?.getAttribute('class')?.split(/\s+/).find(clase => clase.startsWith('lucide-'));
      const descripcion = accesible || (texto && texto.length <= 100 ? texto : '') || descripcionesIconos[icono] || tr('Acción de Study On');
      if (texto && descripcion === texto && texto.length <= 28) {
        if (boton.dataset.studyTooltip === 'true') { boton.removeAttribute('title'); delete boton.dataset.studyTooltip; }
        return;
      }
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
  const contenido = vista === 'configuracion' ? <VentanaConfiguracion /> : <Inicio />;
  return <ErrorGlobal>{contenido}</ErrorGlobal>;
}
