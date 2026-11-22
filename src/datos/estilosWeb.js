export function crearEstilosGlobales(tema) {
  return `
    html, body, #root {
      min-height: 100%;
      margin: 0;
      background: ${tema.bg};
      color: ${tema.text};
      font-family: Inter, "Ubuntu Sans", Lato, Cantarell, "Noto Sans", sans-serif;
      font-optical-sizing: auto;
      text-rendering: optimizeLegibility;
    }

    #root [dir="auto"] {
      font-family: Inter, "Ubuntu Sans", Lato, Cantarell, "Noto Sans", sans-serif !important;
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
      transition: background-color 150ms ease, border-color 150ms ease,
        box-shadow 150ms ease, color 150ms ease, transform 150ms ease;
    }

    [role="button"]:focus-visible, button:focus-visible, input:focus-visible,
    textarea:focus-visible, [contenteditable="true"]:focus-visible {
      outline: 2px solid ${tema.accent};
      outline-offset: 2px;
    }

    [role="button"]:active, button:active { transform: translateY(1px); }

    .study-settings-drawer {
      animation: study-settings-in 230ms cubic-bezier(.2,.8,.2,1) both;
      transform-origin: right center;
    }

    @keyframes study-settings-in {
      from { opacity: .5; transform: translateX(24px); }
      to { opacity: 1; transform: translateX(0); }
    }

    input, textarea {
      font-family: Inter, "Ubuntu Sans", Lato, Cantarell, "Noto Sans", sans-serif;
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
  `;
}
