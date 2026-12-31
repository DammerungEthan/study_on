import { ESTILOS_CONTROLES, obtenerEstiloControles, obtenerTipografia } from './presentacion';
import { coloresTexto, grisCodigo } from './coloresNota';

// Colores del código, tomados de los de texto de la hoja.
export const coloresDeCodigo = (raiz, oscura, resaltado = true) => {
  const color = Object.fromEntries(coloresTexto(oscura).map((item, i) => [i, item.valor]));
  const tipos = { palabra: color[5] || color[0], cadena: color[3] || color[0], numero: color[1] || color[0], funcion: color[4] || color[0], comentario: grisCodigo(oscura) };
  return Object.entries(tipos).map(([tipo, valor]) => resaltado
    ? `\n    ${raiz}::highlight(study-codigo-${tipo}), ${raiz} *::highlight(study-codigo-${tipo}) { color: ${valor}; }`
    : `\n    ${raiz} .codigo-${tipo} { color: ${valor}; }`).join('');
};

// Aspecto del contenido de un apunte: el mismo en el editor y en el PDF.
export const estilosDocumentoNota = (raiz, { borde, suave, acento }) => `
    ${raiz} p, ${raiz} ul, ${raiz} ol, ${raiz} blockquote, ${raiz} pre { margin: 0 0 .6em; }
    ${raiz} h1, ${raiz} h2, ${raiz} h3 { margin: 1em 0 .4em; line-height: 1.3; font-weight: 700; }
    ${raiz} > :first-child { margin-top: 0; }
    ${raiz} h1 { font-size: 1.85em; } ${raiz} h2 { font-size: 1.45em; } ${raiz} h3 { font-size: 1.2em; }
    ${raiz} ul, ${raiz} ol { padding-left: 1.8em; } ${raiz} li > ul, ${raiz} li > ol, ${raiz} ul > ul, ${raiz} ol > ol { margin-bottom: 0; }
    ${raiz} blockquote { padding: 2px 0 2px 14px; border-left: 3px solid ${acento}; }
    ${raiz} blockquote > :last-child { margin-bottom: 0; }
    ${raiz} pre, ${raiz} code { background: ${suave}; border-radius: calc(6px * var(--curva, 1)); font-family: ui-monospace, monospace; font-size: .93em; }
    ${raiz} pre { padding: 10px 12px; white-space: pre-wrap; tab-size: 2; } ${raiz} code { padding: 1px 4px; }
    ${raiz} ul[data-tareas] { list-style: none; } ${raiz} ul[data-tareas] > li { position: relative; }
    ${raiz} ul[data-tareas] > li::before { content: ''; position: absolute; left: -1.45em; top: .34em; box-sizing: border-box; width: 1em; height: 1em; border: 1.5px solid ${borde}; border-color: currentColor; border-radius: calc(3px * var(--curva, 1)); opacity: .7; }
    ${raiz} ul[data-tareas] > li[data-hecho]::before { content: '✓'; border-color: ${acento}; color: ${acento}; font-weight: 700; font-size: .95em; line-height: .9; text-align: center; opacity: 1; }
    ${raiz} ul[data-tareas] > li[data-hecho] { text-decoration: line-through; text-decoration-thickness: 1px; }
    ${raiz} hr { margin: 1.1em 0; border: 0; border-top: 1px solid ${borde}; }
    ${raiz} table { width: 100%; margin: 12px 0; border-collapse: collapse; }
    ${raiz} td, ${raiz} th { min-width: 40px; padding: 7px 9px; border: 1px solid ${borde}; text-align: left; vertical-align: top; }
    ${raiz} th { background: ${suave}; font-weight: 700; } ${raiz} td > p:last-child { margin-bottom: 0; }
    ${raiz} img { max-width: 100%; max-height: 900px; }
    ${raiz} a { color: ${acento}; }
    ${raiz} sub, ${raiz} sup, ${raiz} [style*="vertical-align: su"] { font-size: .75em; line-height: 0; }
    ${raiz} .formula-matematica:not(.formula-linea) { margin: 6px 0; padding: 3px 2px; overflow-x: auto; overflow-y: hidden; text-align: center; white-space: normal; }
    ${raiz} .formula-linea { display: inline-block; max-width: 100%; padding: 0 2px; white-space: nowrap; }`;

export function crearEstilosGlobales(tema, tipografiaId = 'lato', estiloControlesId = 'clasico', reducirMovimiento = false, escalaTexto = 100) {
  const tipografia = obtenerTipografia(tipografiaId);
  const controles = obtenerEstiloControles(estiloControlesId);
  const escalaSegura = Math.max(85, Math.min(125, Number(escalaTexto) || 100));
  const rgbFondo = tema.bg.slice(1).match(/.{2}/g).map(hex => parseInt(hex, 16) / 255);
  const luminosidadFondo = rgbFondo.map(valor => valor <= 0.04045 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4).reduce((total, valor, indice) => total + valor * [0.2126, 0.7152, 0.0722][indice], 0);
  const realceTextoClaro = luminosidadFondo > 0.5 ? '-webkit-text-stroke: .12px currentColor;' : '';
  const estilosPrevia = ESTILOS_CONTROLES.map(opcion => `
    #root [data-study-style-preview="${opcion.id}"] [data-study-style-sample-panel] { border-radius: ${opcion.radioPanel}px !important; }
    #root [data-study-style-preview="${opcion.id}"] [data-study-style-sample-button] { border-radius: ${opcion.radioControl}px !important; }
  `).join('\n');
  const estilosMovimientoReducido = reducirMovimiento ? `*, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }` : '';
  return `
    /* Todas las esquinas de la app son proporcionales al estilo elegido. */
    :root { --curva: ${controles.curva}; }
    ${controles.curva ? '' : '*, *::before, *::after { box-shadow: none !important; }'}
    html, body, #root {
      min-height: 100%;
      margin: 0;
      background: ${tema.bg};
      color: ${tema.text};
      font-family: ${tipografia.familia};
      font-optical-sizing: auto;
      text-rendering: optimizeLegibility;
    }

    #root, body > div:not(#root) { zoom: ${escalaSegura}%; }

    /* Los diálogos se montan fuera de #root: usan el mismo tipo de letra. */
    body [dir="auto"] {
      font-family: ${tipografia.familia} !important;
      letter-spacing: .005em;
      ${realceTextoClaro}
    }

    * {
      scrollbar-color: ${tema.accent} ${tema.panel2};
      scrollbar-width: thin;
      -webkit-user-select: none;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    ::selection { background: ${tema.accent}55; color: ${tema.text}; }

    input, textarea, [contenteditable="true"] {
      -webkit-user-select: text;
      user-select: text;
    }

    [role="button"], button, input, textarea {
      font-family: ${tipografia.familia};
      transition: background-color 150ms ease, border-color 150ms ease,
        box-shadow 150ms ease, color 150ms ease, transform 150ms ease;
    }

    button:not([data-study-project-tree-toggle]):not([data-study-project-tree-name]):not([data-study-project-tree-add]):not([data-study-main-menu]):not([data-study-music-track-title]):not([data-study-music-track-action]):not([data-study-window-control]):not([data-study-window-action]):not([data-study-deck-group-heading]):not([data-study-plain-button]),
    [role="button"]:not([data-study-project-tree-toggle]):not([data-study-project-tree-name]):not([data-study-project-tree-add]):not([data-study-main-menu]):not([data-study-music-track-title]):not([data-study-music-track-action]):not([data-study-window-control]):not([data-study-window-action]):not([data-study-deck-group-heading]):not([data-study-plain-button]) {
      border-radius: ${controles.radioControl}px !important;
      border-width: 0 !important;
      border-style: none !important;
      border-color: transparent !important;
      box-shadow: none !important;
      min-height: ${controles.altoBoton}px;
    }
    /* Diálogos y desplegables siguen las esquinas del estilo elegido. */
    [data-study-dialog] { border-radius: ${controles.radioDialogo}px !important; }
    select { border-radius: ${controles.radioControl}px !important; }
    ${controles.radioControl ? '' : '#root [role="button"], #root button, [data-study-dialog] [role="button"] { border-radius: 0 !important; }'}
    /* Zona de clic de al menos 24 px aunque el icono sea menor, sin mover nada.
       Va por debajo del contenido: encima, el fondo de un menú tapaba sus propias opciones. */
    [role="button"]::after, [role="checkbox"]::after { content: ''; z-index: -1; position: absolute; left: 50%; top: 50%; width: max(100%, 24px); height: max(100%, 24px); transform: translate(-50%, -50%); }
    [data-study-dialog] [data-study-choice] { border-radius: ${Math.min(10, controles.radioControl)}px !important; }
    .divisor { position: absolute; top: 0; bottom: 0; width: 8px; cursor: col-resize; touch-action: none; outline: none !important; }
    .divisor::after { content: ''; position: absolute; top: 0; bottom: 0; left: 3px; width: 2px; background: ${tema.accent}; opacity: 0; transition: opacity 120ms ease; }
    .divisor:hover::after, .divisor:focus-visible::after, .divisor[data-arrastrando]::after { opacity: 1; }
    ${estilosPrevia}
    ${estilosMovimientoReducido}
    #root [data-study-project-tree-row] { border: 0 !important; border-radius: calc(10px * var(--curva, 1)) !important; }
    /* Lists use spacing instead of a stack of outlined cards. */
    #root [data-study-list-row], #root [data-study-tree-row], #root [data-study-project-card] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important; background: transparent !important;
    }
    /* Las acciones de una fila y los «+» de una sección aparecen al pasar el ratón o al llegar con el teclado. */
    [data-study-acciones], [data-study-mas] { opacity: 0; pointer-events: none; transition: opacity 120ms ease; }
    /* Oculto del todo tras la animación de cierre, para que Tab no entre. */
    [data-study-navigation-drawer] { transition: visibility 0s; }
    [data-study-navigation-drawer][data-study-oculto] { visibility: hidden; transition-delay: 220ms; }
    /* En una lista vacía, el botón que la estrena está siempre a la vista. */
    [data-study-mas][data-study-vacio] { opacity: 1; pointer-events: auto; }
    [data-study-zona]:hover [data-study-acciones], [data-study-zona]:focus-within [data-study-acciones],
    [data-study-seccion]:hover [data-study-mas], [data-study-seccion]:focus-within [data-study-mas] { opacity: 1; pointer-events: auto; }
    /* El título se desvanece bajo los iconos, sin ponerles un fondo. */
    ${[2, 3, 4].map(n => `[data-study-zona]:hover [data-study-titulo="${n}"], [data-study-zona]:focus-within [data-study-titulo="${n}"] { -webkit-mask-image: linear-gradient(to right, black calc(100% - ${n * 28 + 16}px), transparent calc(100% - ${n * 28 - 4}px)); }`).join('\n    ')}
    @media (hover: none) { [data-study-acciones], [data-study-mas] { opacity: 1; pointer-events: auto; } }
    #root [data-study-list-row][data-study-divider="true"] {
      border-bottom: 1px solid ${tema.line} !important;
    }
    #root [data-study-list-row][data-study-selected="true"], #root [data-study-list-row][aria-selected="true"],
    #root [data-study-tree-row][data-study-selected="true"], #root [data-study-tree-row][aria-selected="true"],
    #root [data-study-project-card][aria-selected="true"] { background: ${tema.accent}18 !important; }
    #root [data-study-list-row]:focus-visible, #root [data-study-tree-row]:focus-visible {
      outline: 2px solid ${tema.accent} !important; outline-offset: 1px;
    }
    #root [data-study-project-tree-name] {
      min-height: 0 !important; padding: 2px 1px !important;
      border: 0 !important; border-width: 0 !important; border-style: none !important; border-radius: 0 !important;
      background: transparent !important; box-shadow: none !important;
    }
    #root [data-study-project-tree-toggle], #root [data-study-project-tree-add] {
      display: inline-flex !important; align-items: center !important; justify-content: center !important;
      box-sizing: border-box !important; width: 28px !important; min-width: 28px !important;
      height: 28px !important; min-height: 28px !important; max-height: 28px !important;
      padding: 0 !important; border: 0 !important; border-width: 0 !important; border-style: none !important;
      border-radius: calc(8px * var(--curva, 1)) !important; background: transparent !important;
      box-shadow: none !important;
    }
    #root [data-study-note-toolbar-button] {
      width: 30px !important; height: 30px !important; min-height: 30px !important;
      padding: 0 !important; border: 0 !important; border-width: 0 !important;
      border-radius: calc(8px * var(--curva, 1)) !important; box-shadow: none !important;
    }
    #root [data-study-settings-back], #root [data-study-main-menu], #root [data-study-timer-mode],
    #root [data-study-degree-goal-link] {
      border: 0 !important; border-width: 0 !important; box-shadow: none !important;
    }
    #root [data-study-music-track-title], #root [data-study-music-track-action] {
      border: 0 !important; border-width: 0 !important; box-shadow: none !important;
    }
    #root [data-study-music-track-title] {
      min-height: 0 !important; padding: 0 !important; border-radius: 0 !important;
      background: transparent !important;
    }
    #root [data-study-music-track-action] {
      min-height: 0 !important; border-radius: calc(6px * var(--curva, 1)) !important; background: transparent !important;
    }
    #root [data-study-settings-back], #root [data-study-degree-goal-link] {
      min-height: 0 !important; background: transparent !important;
    }
    /* Overrides after the global variant rules: these controls stay icon-only
       and borderless in Clásico and Moderno as well as in the other styles. */
    #root button[data-study-main-menu], #root [role="button"][data-study-main-menu],
    #root button[data-study-music-track-title], #root [role="button"][data-study-music-track-title],
    #root button[data-study-music-track-action], #root [role="button"][data-study-music-track-action] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root button[data-study-window-control], #root [role="button"][data-study-window-control],
    #root button[data-study-window-action], #root [role="button"][data-study-window-action] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root input[data-study-window-action-input] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root input[data-study-search-input] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root select[data-study-line-field] {
      min-height: 34px !important; border: 0 !important; border-bottom: 1px solid ${tema.lineField} !important;
      border-radius: 0 !important; box-shadow: none !important; background: transparent !important;
    }
    #root [data-study-main-menu] { background: transparent !important; min-height: 30px !important; }
    #root [data-study-timer-mode] { min-height: 29px !important; }
    input, textarea {
      border-radius: ${controles.radioControl}px !important;
      border-width: ${Math.max(1, controles.anchoBorde)}px !important;
      border-color: ${controles.bordeAcento ? tema.accent : tema.lineField} !important;
    }

    input[type="range"] {
      min-height: 0 !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: transparent !important;
    }

    ${controles.curva ? '' : `/* El deslizador nativo es redondo: con bordes rectos se dibuja cuadrado. */
    input[type="range"] { -webkit-appearance: none; appearance: none; height: 16px; }
    input[type="range"]::-webkit-slider-runnable-track { height: 4px; background: ${tema.lineField}; }
    input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5px; border: 0; background: ${tema.accent}; }`}

    [role="button"]:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible,
    textarea:focus-visible, [contenteditable="true"]:focus-visible,
    [role="switch"]:focus-visible, [role="radio"]:focus-visible, [role="tab"]:focus-visible {
      outline: 2px solid ${tema.accent};
      outline-offset: 2px;
    }
    /* En los campos el anillo cubre su propio borde: dos líneas separadas parecían un fallo. */
    input:focus-visible, textarea:focus-visible, select:focus-visible { outline-width: 1px !important; outline-offset: -1px !important; }
    #root [data-study-caja-busqueda] input { border: 0 !important; background: transparent !important; box-shadow: none !important; outline: none !important; }
    [data-study-caja-busqueda]:focus-within { box-shadow: inset 0 0 0 1px ${tema.accent}; }
    

    /* El fondo de los diálogos recibe el foco al abrirse, pero no es un control. */
    [tabindex]:not([role]):not([contenteditable="true"]):not(input):not(textarea):focus { outline: none; }

    [role="button"]:active, button:active { transform: translateY(1px); }

    [data-study-navigation-drawer] {
      animation: study-navigation-in 220ms cubic-bezier(.2,.8,.2,1) both;
      transform-origin: left center;
    }

    @keyframes study-navigation-in {
      from { opacity: .65; transform: translateX(-8px); }
      to { opacity: 1; transform: translateX(0); }
    }

    input, textarea {
      font-family: ${tipografia.familia};
    }

    *::-webkit-scrollbar { width: 8px; height: 8px; }
    *::-webkit-scrollbar-track {
      background: ${tema.panel2};
      border-radius: calc(999px * var(--curva, 1));
    }
    *::-webkit-scrollbar-thumb {
      background: ${tema.accent};
      border: 2px solid ${tema.panel2};
      border-radius: calc(999px * var(--curva, 1));
    }
    *::-webkit-scrollbar-thumb:hover { background: ${tema.accent2}; }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
    }

    [data-study-tree-row] {
      transition: transform 180ms cubic-bezier(.2,.8,.2,1), opacity 180ms ease,
        background-color 180ms ease, box-shadow 180ms ease;
    }
    [data-study-tree-row]:hover { transform: translateX(2px); }
    [data-study-tree-row][data-study-tree-target="true"] {
      transform: scale(1.015);
      box-shadow: 0 0 0 2px ${tema.accent}66;
    }
    [data-study-tree-row][data-study-tree-moving="true"] { opacity: .34; transform: scale(.97); }
    [data-study-tree-row][data-study-tree-arrived="true"] {
      animation: study-tree-arrive 560ms cubic-bezier(.2,.8,.2,1);
    }
    @keyframes study-tree-arrive {
      0% { transform: translateY(-5px) scale(.97); box-shadow: 0 0 0 2px ${tema.accent}88; }
      65% { transform: translateY(1px) scale(1.01); }
      100% { transform: translateY(0) scale(1); box-shadow: 0 0 0 0 ${tema.accent}00; }
    }

    [data-study-project-card], [data-study-calendar-cell] {
      transition: transform 170ms ease, border-color 170ms ease,
        background-color 170ms ease;
    }
    [data-study-project-card]:hover, [data-study-calendar-cell]:hover {
      transform: translateY(-1px);
    }

    /* Editor de figuras */
    .figura-herramientas { display: flex; flex-wrap: wrap; gap: 2px; padding-bottom: 8px; border-bottom: 1px solid ${tema.line}; }
    .figura-herramientas .editor-texto { display: inline-flex; align-items: center; gap: 5px; }
    .figura-herramientas [aria-checked="true"] { background: ${tema.accent}2e; color: ${tema.accentText}; }
    .figura-cuerpo { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 8px; font-family: ${tipografia.familia}; color: ${tema.text}; }
    .figura-principal { display: flex; flex-direction: column; gap: 6px; flex: 3 1 340px; min-width: 0; }
    .figura-lienzo { width: 100%; max-width: 560px; aspect-ratio: 4 / 3; max-height: 58vh; align-self: center; border: 1px solid ${tema.line}; touch-action: none; cursor: crosshair; }
    .figura-lienzo[data-herramienta="mover"] { cursor: default; }
    .figura-lienzo:focus-visible { outline: 2px solid ${tema.accent}; outline-offset: 2px; }
    .figura-lienzo svg { display: block; width: 100%; height: 100%; pointer-events: none; user-select: none; }
    .figura-nota { color: ${tema.muted}; font-size: 11px; }
    .figura-opciones { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
    .figura-opciones .figura-eje { width: 64px; }
    .figura-lateral { display: flex; flex-direction: column; gap: 12px; flex: 2 1 230px; min-width: 0; max-height: 62vh; overflow-y: auto; font-size: 12px; }
    .figura-seccion { display: flex; flex-direction: column; gap: 6px; }
    .figura-funcion { display: flex; align-items: center; gap: 6px; } .figura-funcion .editor-campo { flex: 1; min-width: 0; }
    .figura-lista { display: flex; flex-direction: column; }
    .figura-fila { display: flex; align-items: center; gap: 4px; border-bottom: 1px solid ${tema.line}; }
    .figura-fila .editor-texto { display: flex; flex: 1; align-items: center; gap: 7px; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: left; }
    .figura-color { flex: none; width: 9px; height: 9px; border-radius: ${controles.radioControl ? '50%' : '0'}; }
    .figura-ficha { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 2px; border-bottom: 1px solid ${tema.line}; }
    .figura-numero { display: flex; align-items: center; gap: 4px; font-size: 12px; color: ${tema.muted}; }
    .figura-numero .editor-campo { width: 62px; } .figura-numero.ancho { width: 100%; } .figura-numero.ancho .editor-campo { flex: 1; width: auto; }

    /* Editor de apuntes */
    .editor-hoja { outline: none !important; font: 16px/1.65 Arial, sans-serif; overflow-wrap: anywhere; white-space: pre-wrap; tab-size: 4; }
    .editor-hojas { position: relative; display: flow-root; flex-shrink: 0; box-sizing: border-box; min-height: var(--hoja-alto, 1056px); border: 0; outline: 1px solid var(--hoja-borde); cursor: text; }
    .hoja-columna { float: left; clear: both; width: 0; height: var(--hoja-util, 922px); }
    .hoja-corte { position: relative; float: left; clear: both; width: 100%; height: 154px; pointer-events: none; }
    .hoja-corte span { position: absolute; top: 67px; left: -69px; right: -69px; height: 20px; box-sizing: border-box; border: solid var(--hoja-borde); border-width: 1px 0; background: ${tema.bg}; }
    .editor-hoja > hr[data-salto-pagina] { position: relative; margin: 0; border: 0; overflow: hidden; cursor: pointer; }
    .editor-hoja > hr[data-salto-pagina]::before { content: ''; position: absolute; top: 10px; left: 0; right: 0; border-top: 1px dashed var(--hoja-tinta); opacity: .35; }
    .editor-hoja table[data-larga], .editor-hoja table[data-larga] > tbody, .editor-hoja table[data-larga] > thead { display: block; }
    .editor-hoja table[data-larga] tr { display: flex; width: 100%; } .editor-hoja table[data-larga] :is(td, th) { flex: 1 1 0; }
    .editor-hoja table[data-larga] tr[data-larga], .editor-hoja tr[data-larga] > :is(td, th) { display: block; }
    .editor-hoja .formula-matematica:not(.formula-linea), .editor-hoja .study-mindmap { width: 100%; box-sizing: border-box; }
    .editor-hoja .formula-matematica[data-larga] { overflow: visible; }
    .editor-hoja * { -webkit-user-select: text; user-select: text; }
    .editor-hoja ::selection, .editor-hoja::selection { background: ${tema.accent}; color: ${tema.onAccent}; }
    ${estilosDocumentoNota('.editor-hoja', { borde: 'var(--hoja-borde)', suave: 'color-mix(in srgb, var(--hoja-tinta) 7%, transparent)', acento: tema.accent })}
    .editor-hoja .formula-matematica { cursor: pointer; border-radius: calc(5px * var(--curva, 1)); }
    .editor-hoja .formula-matematica:hover { background: ${tema.accent}18; }
    .editor-hoja img { cursor: pointer; }
    .editor-hoja [data-activa] { outline: 2px solid ${tema.accent}; outline-offset: 2px; }
    ::highlight(study-hallado) { background-color: ${tema.accent}44; }
    ::highlight(study-actual) { background-color: ${tema.accent}; color: ${tema.onAccent}; }
    .editor-hoja pre[data-lenguaje] { position: relative; padding-top: 26px; }
    .editor-hoja pre[data-lenguaje]::before { content: attr(data-lenguaje); position: absolute; top: 5px; left: 12px; font-size: 11px; opacity: .6; pointer-events: none; }
    .editor-hoja ul[data-tareas] > li::before { cursor: pointer; }
    ${[false, true].map(oscura => coloresDeCodigo(`.editor-hojas[data-oscura="${oscura}"] pre`, oscura)).join('')}
    .editor-barra, .editor-contexto { display: flex; flex-wrap: wrap; align-items: center; gap: 1px; padding: 4px 0; font-family: ${tipografia.familia}; }
    .editor-contexto { gap: 4px; padding: 5px 0; border-top: 1px solid ${tema.line}; color: ${tema.muted}; font-size: 12px; }
    .editor-contexto strong { margin-right: 4px; color: ${tema.text}; }
    .editor-contexto input[type="range"] { width: 110px; accent-color: ${tema.accent}; }
    .editor-separador { width: 1px; height: 18px; margin: 0 2px; background: ${tema.line}; }
    .editor-boton, .editor-texto, .editor-opcion, .editor-simbolo { border: 0; background: transparent; color: ${tema.text}; font-size: 12px; font-weight: 600; cursor: pointer; }
    .editor-boton { display: inline-flex; align-items: center; justify-content: center; gap: 3px; min-width: 28px; height: 30px; padding: 0 5px; border-radius: ${Math.min(9, controles.radioControl)}px; }
    .editor-texto { min-height: 28px; padding: 0 8px; border-radius: ${Math.min(9, controles.radioControl)}px; }
    .editor-boton:hover, .editor-texto:hover, .editor-opcion:hover, .editor-simbolo:hover, .editor-boton[aria-expanded="true"] { background: ${tema.panel2}; }
    .editor-boton[aria-pressed="true"], .editor-texto[aria-pressed="true"], .editor-opcion[aria-checked="true"] { background: ${tema.accent}2e; color: ${tema.accentText}; }
    .editor-boton[aria-pressed="true"] svg { stroke: ${tema.accentText}; }
    .editor-boton[aria-disabled="true"], .editor-texto:disabled { opacity: .4; cursor: default; background: transparent; }
    .editor-estilo { width: 76px; overflow: hidden; text-align: left; text-overflow: ellipsis; white-space: nowrap; }
    .editor-desplegable { position: relative; }
    .editor-menu { position: absolute; top: 34px; z-index: 40; box-sizing: border-box; max-height: min(640px, calc(100vh - 130px)); overflow-y: auto; padding: 5px; border: 1px solid ${tema.line}; border-radius: ${Math.min(12, controles.radioDialogo)}px; background: ${tema.panel}; box-shadow: ${controles.sombra ? '0 6px 20px #0003' : 'none'}; }
    .editor-opcion { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 32px; padding: 3px 9px; border-radius: ${Math.min(9, controles.radioControl)}px; text-align: left; }
    .editor-opcion kbd { color: ${tema.muted}; font: inherit; font-weight: 400; }
    .editor-ejemplo-h1 { font-size: 18px; font-weight: 800; } .editor-ejemplo-h2 { font-size: 16px; font-weight: 800; } .editor-ejemplo-h3 { font-size: 14px; font-weight: 800; }
    .editor-ejemplo-blockquote { padding-left: 8px; border-left: 3px solid ${tema.line}; } .editor-ejemplo-pre { font-family: ui-monospace, monospace; }
    .editor-comandos { z-index: 1000; font-family: ${tipografia.familia}; }
    .editor-comandos .editor-opcion[aria-selected="true"] { background: ${tema.accent}2e; }
    .editor-comando { display: flex; align-items: center; gap: 9px; }
    .editor-copiar { position: absolute; z-index: 5; padding: 2px 8px; border: 1px solid var(--hoja-borde); border-radius: calc(6px * var(--curva, 1)); background: transparent; color: var(--hoja-tinta); font: 600 11px ${tipografia.familia}; cursor: pointer; }
    .editor-rotulo { padding: 9px 9px 4px; color: ${tema.muted}; font-size: 12px; font-weight: 700; }
    .editor-muestras { display: flex; flex-wrap: wrap; gap: 6px; padding: 3px 9px 6px; }
    .editor-muestra { width: 24px; height: 24px; padding: 0; border: 1px solid ${tema.lineField}; border-radius: ${controles.radioControl ? '50%' : '0'}; cursor: pointer; }
    .editor-muestra[aria-checked="true"] { outline: 2px solid ${tema.accent}; outline-offset: 2px; }
    .editor-campo { width: 150px; height: 28px; box-sizing: border-box; padding: 0 8px; border: 1px solid ${tema.lineField}; border-radius: ${Math.min(9, controles.radioControl)}px; background: ${tema.input}; color: ${tema.text}; font-size: 12px; }
    .editor-simbolo { min-width: 36px; min-height: 34px; padding: 3px 7px; border-radius: ${Math.min(9, controles.radioControl)}px; background: ${tema.panel2}; font-size: 13px; }
    .editor-simbolo:hover { background: ${tema.accent}2e; }
    .editor-simbolo * { pointer-events: none; }
    .editor-rejilla { flex: 1; min-width: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(164px, 1fr)); grid-auto-rows: max-content; gap: 6px; overflow-y: auto; padding: 2px; }
    .editor-rejilla.simbolos { grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); }
    .editor-rejilla.formas { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); max-height: min(380px, 48vh); }
    .editor-ficha { display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 4px; min-width: 0; min-height: 46px; padding: 6px; border: 1px solid ${tema.line}; border-radius: ${Math.min(9, controles.radioControl)}px; background: transparent; color: ${tema.text}; font-family: ${tipografia.familia}; cursor: pointer; }
    .editor-ficha:hover, .editor-ficha:focus-visible { border-color: ${tema.accent}; background: ${tema.accent}18; }
    .editor-ficha * { pointer-events: none; }
    .editor-ficha-dibujo { display: flex; flex: 1; align-items: center; justify-content: center; width: 100%; min-height: 32px; overflow: hidden; font-size: 13px; line-height: 1.2; }
    .editor-rejilla.formas .editor-ficha-dibujo { height: 92px; flex: none; border-radius: ${Math.min(7, controles.radioControl)}px; }
    .editor-ficha-dibujo svg:not(.katex svg) { max-width: 100%; max-height: 100%; }
    .editor-rejilla.formas .editor-ficha-dibujo svg { width: 120px; height: 90px; }
    .editor-ficha-nombre { color: ${tema.muted}; font-size: 11px; text-align: center; }
    .editor-formula-previa { min-height: 74px; max-height: 170px; box-sizing: border-box; padding: 12px; overflow: auto; border-radius: ${Math.min(9, controles.radioControl)}px; font-size: 18px; }

    .study-mindmap {
      margin: 20px auto;
      padding: 20px 18px;
      border: 1px solid ${tema.accent}66;
      border-radius: calc(16px * var(--curva, 1));
      text-align: center;
      page-break-inside: avoid;
      transition: border-color 150ms ease, box-shadow 150ms ease;
      cursor: pointer;
    }
    .study-mindmap-center {
      display: inline-block;
      max-width: 90%;
      padding: 10px 18px;
      border: 1px solid ${tema.accent};
      border-radius: calc(14px * var(--curva, 1));
      background: ${tema.accent};
      color: #fff;
      font-weight: 800;
    }
    .study-mindmap-branches {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: flex-start;
      gap: 12px;
      margin: 18px auto 0;
      padding-top: 14px;
      border-top: 1px solid ${tema.accent}88;
    }
    .study-mindmap-branch {
      flex: 1 1 120px;
      min-width: 100px;
      max-width: 220px;
      padding: 10px 12px;
      border: 1px solid ${tema.line};
      border-radius: calc(11px * var(--curva, 1));
      background: ${tema.panel2};
      color: ${tema.text};
    }
    .study-mindmap-label { display: block; font-weight: 700; overflow-wrap: anywhere; }
    .study-mindmap-children {
      display: flex;
      flex-direction: column;
      gap: 5px;
      margin-top: 9px;
      padding-top: 8px;
      border-top: 1px solid ${tema.line};
    }
    .study-mindmap-child {
      padding: 5px 7px;
      border-radius: calc(7px * var(--curva, 1));
      background: ${tema.bg};
      color: ${tema.muted};
      font-size: .88em;
      overflow-wrap: anywhere;
    }
    /* Última barrera contra la variante global de controles: estas zonas son
       deliberadamente planas, sin contornos ni sombras en ningún tema. */
    #root [data-study-window-chrome] button, #root [data-study-window-chrome] [role="button"],
    #root [data-study-window-controls] button, #root [data-study-window-controls] [role="button"] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important; outline-offset: 2px;
    }
    #root [data-study-window-chrome] [data-study-window-action-input] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root [data-study-deck-sidebar] [data-study-deck-group-heading],
    #root [data-study-deck-sidebar] button[data-study-deck-group-heading],
    #root [data-study-deck-sidebar] [role="button"][data-study-deck-group-heading] {
      min-height: 27px !important; border: 0 !important; border-width: 0 !important;
      border-style: none !important; box-shadow: none !important;
      background: transparent !important;
    }
    #root [data-study-project-tree-row] button, #root [data-study-project-tree-row] [role="button"] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important;
    }
    #root [data-study-project-tree-row] { background: transparent !important; }
    #root [data-study-session-subject-button] {
      min-height: 0 !important; border: 0 !important; border-width: 0 !important;
      border-style: none !important; box-shadow: none !important; background: transparent !important;
    }
    #root [data-study-project-note-title], #root [data-study-project-note-delete],
    #root [data-study-project-trash-toggle] {
      min-height: 0 !important; border: 0 !important; border-width: 0 !important;
      border-style: none !important; box-shadow: none !important; outline-offset: 2px;
    }
  `;
}
