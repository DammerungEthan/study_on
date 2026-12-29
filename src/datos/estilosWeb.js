import { ESTILOS_CONTROLES, obtenerEstiloControles, obtenerTipografia } from './presentacion';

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
    ${estilosPrevia}
    ${estilosMovimientoReducido}
    #root [data-study-project-tree-row] { border: 0 !important; border-radius: 10px !important; }
    /* Lists use spacing instead of a stack of outlined cards. */
    #root [data-study-list-row], #root [data-study-tree-row], #root [data-study-project-card] {
      border: 0 !important; border-width: 0 !important; border-style: none !important;
      box-shadow: none !important; background: transparent !important;
    }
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
      border-radius: 8px !important; background: transparent !important;
      box-shadow: none !important;
    }
    #root [data-study-note-toolbar-button] {
      width: 30px !important; height: 30px !important; min-height: 30px !important;
      padding: 0 !important; border: 0 !important; border-width: 0 !important;
      border-radius: 8px !important; box-shadow: none !important;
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
      min-height: 0 !important; border-radius: 6px !important; background: transparent !important;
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

    [role="button"]:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible,
    textarea:focus-visible, [contenteditable="true"]:focus-visible,
    [role="switch"]:focus-visible, [role="radio"]:focus-visible, [role="tab"]:focus-visible {
      outline: 2px solid ${tema.accent};
      outline-offset: 2px;
    }
    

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
      border-radius: 999px;
    }
    *::-webkit-scrollbar-thumb {
      background: ${tema.accent};
      border: 2px solid ${tema.panel2};
      border-radius: 999px;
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

    .study-mindmap {
      margin: 20px auto;
      padding: 20px 18px;
      border: 1px solid ${tema.accent}66;
      border-radius: 16px;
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
      border-radius: 14px;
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
      border-radius: 11px;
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
      border-radius: 7px;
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
