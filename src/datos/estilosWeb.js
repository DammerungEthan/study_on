import { ESTILOS_CONTROLES, obtenerEstiloControles, obtenerTipografia } from './presentacion';

export function crearEstilosGlobales(tema, tipografiaId = 'lato', estiloControlesId = 'clasico') {
  const tipografia = obtenerTipografia(tipografiaId);
  const controles = obtenerEstiloControles(estiloControlesId);
  const radioGlobal = controles.radioGlobal === undefined ? '' : `#root * { border-radius: ${controles.radioGlobal}px !important; }`;
  const estilosPrevia = ESTILOS_CONTROLES.map(opcion => `
    #root .study-style-preview-${opcion.id} .study-style-sample-panel { border-radius: ${opcion.radioPanel}px !important; }
    #root .study-style-preview-${opcion.id} .study-style-sample-button { border-radius: ${opcion.radioControl}px !important; }
  `).join('\n');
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

    #root [dir="auto"] {
      font-family: ${tipografia.familia} !important;
      letter-spacing: .005em;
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

    button, [role="button"] {
      border-radius: ${controles.radioControl}px !important;
      border-width: ${controles.anchoBorde}px !important;
      border-style: solid !important;
      border-color: ${controles.bordeAcento ? tema.accent : tema.line} !important;
      box-shadow: ${controles.sombra > 0 ? `0 5px ${controles.radioSombra}px rgba(0,0,0,${controles.sombra})` : 'none'} !important;
      min-height: ${controles.altoBoton}px;
    }
    ${radioGlobal}
    ${estilosPrevia}
    input, textarea {
      border-radius: ${controles.radioControl}px !important;
      border-width: ${Math.max(1, controles.anchoBorde)}px !important;
      border-color: ${controles.bordeAcento ? tema.accent : tema.line} !important;
    }

    [role="button"]:focus-visible, button:focus-visible, input:focus-visible,
    textarea:focus-visible, [contenteditable="true"]:focus-visible {
      outline: 2px solid ${tema.accent};
      outline-offset: 2px;
    }

    [role="button"]:active, button:active { transform: translateY(1px); }

    .study-navigation-drawer {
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

    .study-tree-row {
      transition: transform 180ms cubic-bezier(.2,.8,.2,1), opacity 180ms ease,
        background-color 180ms ease, box-shadow 180ms ease;
    }
    .study-tree-row:hover { transform: translateX(2px); }
    .study-tree-row.is-target {
      transform: scale(1.015);
      box-shadow: 0 0 0 2px ${tema.accent}66;
    }
    .study-tree-row.is-moving { opacity: .34; transform: scale(.97); }
    .study-tree-row.is-arrived {
      animation: study-tree-arrive 560ms cubic-bezier(.2,.8,.2,1);
    }
    @keyframes study-tree-arrive {
      0% { transform: translateY(-5px) scale(.97); box-shadow: 0 0 0 2px ${tema.accent}88; }
      65% { transform: translateY(1px) scale(1.01); }
      100% { transform: translateY(0) scale(1); box-shadow: 0 0 0 0 ${tema.accent}00; }
    }

    .study-project-card, .study-calendar-cell {
      transition: transform 170ms ease, border-color 170ms ease,
        background-color 170ms ease;
    }
    .study-project-card:hover, .study-calendar-cell:hover {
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
  `;
}
