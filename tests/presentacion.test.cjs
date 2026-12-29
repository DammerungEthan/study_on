const test = require('node:test');
const assert = require('node:assert/strict');
const { cargarModulo } = require('./cargarModulo.cjs');
const { calcularAnchoTarjetaUniversidad } = cargarModulo('src/datos/presentacion.js');
const { crearEstilosGlobales } = cargarModulo('src/datos/estilosWeb.js');
const { PALETAS } = cargarModulo('src/datos/constantes.js');
const fs = require('node:fs');
const codigoElectron = fs.readFileSync('electron/main.js', 'utf8');

// Las pruebas miran la maquetación: leen el código sin las envolturas de traducción.
const sinTraduccion = codigo => codigo
  .replace(/=\{tr\('((?:[^'\\]|\\.)*)'\)\}/g, '="$1"')
  .replace(/>\{tr\('((?:[^'\\]|\\.)*)'\)\}</g, '>$1<')
  .replace(/\{(?:' ' \+ )?tr\('((?:[^'\\]|\\.)*)'\)(?: \+ ' ')?\}/g, (todo, texto) => `${todo.startsWith("{' '") ? ' ' : ''}${texto}${todo.endsWith("' '}") ? ' ' : ''}`)
  .replace(/\btr\(('(?:[^'\\]|\\.)*')\)/g, '$1');
const leerFuente = ruta => sinTraduccion(fs.readFileSync(ruta, 'utf8'));

test('calcula seis tarjetas iguales usando el ancho real del panel', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(1000), 160);
  assert.equal(calcularAnchoTarjetaUniversidad(800), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(1400), 172);
});

test('mantiene tamaños positivos cuando el panel es estrecho', () => {
  assert.equal(calcularAnchoTarjetaUniversidad(0), 130);
  assert.equal(calcularAnchoTarjetaUniversidad(240, 2, 8), 130);
});

test('aplica y limita la escala de interfaz global en las ventanas web', () => {
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 115), /#root, body > div:not\(#root\) \{ zoom: 115%; \}/);
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 200), /#root, body > div:not\(#root\) \{ zoom: 125%; \}/);
  assert.match(crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'clasico', false, 50), /#root, body > div:not\(#root\) \{ zoom: 85%; \}/);
});

test('refuerza el trazo tipográfico solo en fondos claros', () => {
  assert.match(crearEstilosGlobales(PALETAS.Lavanda), /-webkit-text-stroke: \.12px currentColor/);
  assert.doesNotMatch(crearEstilosGlobales(PALETAS['Violeta nocturno']), /-webkit-text-stroke: \.12px currentColor/);
  const estilos = crearEstilosGlobales(PALETAS.Lavanda);
  assert.match(estilos, /button:not\(\[data-study-project-tree-toggle\]\):not\(\[data-study-project-tree-name\]\):not\(\[data-study-project-tree-add\]\)/);
  assert.match(estilos, /#root \[data-study-project-tree-row\] \{ border: 0 !important/);
});

test('mantiene menu y acciones de música sin borde aunque el estilo global sea Clásico o Moderno', () => {
  for (const estilo of ['clasico', 'moderno']) {
    const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', estilo);
    const selectorGlobal = css.slice(css.indexOf('button:not('), css.indexOf('#root [data-study-project-tree-row]'));
    assert.match(selectorGlobal, /not\(\[data-study-main-menu\]\)/);
    assert.match(selectorGlobal, /not\(\[data-study-music-track-action\]\)/);
    const excepciones = css.slice(css.indexOf('Overrides after the global variant rules'));
    assert.match(excepciones, /#root button\[data-study-main-menu\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
    assert.match(excepciones, /#root button\[data-study-music-track-action\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
  }
});

test('las últimas reglas globales neutralizan los bordes de la barra, grupos de mazos y árbol de proyectos', () => {
  for (const estilo of ['clasico', 'moderno']) {
    const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', estilo);
    const ultimasReglas = css.slice(css.indexOf('Última barrera contra la variante global'));
    assert.match(ultimasReglas, /\[data-study-window-chrome\] \[role="button"\][\s\S]*border: 0 !important; border-width: 0 !important/);
    assert.match(ultimasReglas, /\[data-study-deck-sidebar\] \[role="button"\]\[data-study-deck-group-heading\][\s\S]*border-style: none !important/);
    assert.match(ultimasReglas, /\[data-study-project-tree-row\] \[role="button"\][\s\S]*box-shadow: none !important/);
    assert.match(ultimasReglas, /\[data-study-window-action-input\][\s\S]*border: 0 !important/);
  }
});

test('los campos de búsqueda eliminan el borde interno duplicado y conservan el foco accesible', () => {
  const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'moderno');
  assert.match(css, /input\[data-study-search-input\][\s\S]*border: 0 !important; border-width: 0 !important; border-style: none !important/);
  assert.match(css, /input:focus-visible[\s\S]*outline: 2px solid/);
});

test('las filas de listas sin tarjeta pueden conservar un separador fino', () => {
  for (const tema of [PALETAS.Lavanda, PALETAS['Violeta nocturno']]) {
    const css = crearEstilosGlobales(tema);
    assert.match(css, new RegExp(`#root \\[data-study-list-row\\]\\[data-study-divider="true"\\] \\{\\s*border-bottom: 1px solid ${tema.line.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')} !important;`));
  }
});

test('el editor de tarjetas sigue el lenguaje de fondo continuo y divisiones finas', () => {
  const componente = leerFuente('src/componentes/PanelEstudioActivo.js');
  assert.match(componente, /const bloqueTexto = \(valor, lado\) => <View style=\{\{ flex: 1, flexBasis: 300, minWidth: 250, gap: 8 \}\}>/);
  assert.match(componente, /<Text style=\{\{ color: T\.text, fontSize: 12, fontWeight: '800' \}\}>\{lado === 'pregunta' \? 'Pregunta' : 'Respuesta'\}<\/Text>/);
  assert.match(componente, /paddingVertical: 8/);
  assert.match(componente, /borderBottomWidth: 1, borderRadius: 0, borderColor: T\.line/);
  assert.match(componente, /flexWrap: 'wrap', columnGap: 18, rowGap: 10/);
  assert.match(componente, /Fórmula<\/Text><\/Pressable>/);
  assert.match(componente, /maxWidth: 940, maxHeight: '92%'/);
});

test('el smoke Electron usa un perfil aislado y selecciona la navegación lateral por atributo estable', () => {
  assert.match(codigoElectron, /const carpetaSmoke = process\.env\.STUDY_ON_SMOKE === '1'[\s\S]{0,180}app\.setPath\('userData', path\.join\(carpetaSmoke, 'profile'\)\)/);
  assert.match(codigoElectron, /querySelectorAll\('\[data-study-list-row\]\[role="button"\]'\)/);
  assert.match(codigoElectron, /document\.querySelector\('\[data-study-active-page=/);
  const inicio = leerFuente('src/pantallas/Inicio.js');
  assert.match(inicio, /dataSet=\{\{ studyActivePage: paginaActiva \}\}/);
  assert.match(codigoElectron, /capturePage\(\)/);
  assert.match(codigoElectron, /compacto-\$\{pagina\.toLowerCase\(\)\}/);
  assert.match(codigoElectron, /guardarCaptura\('repaso', primeraVentanaEstudio\)/);
  assert.match(codigoElectron, /rm\(path\.join\(carpetaSmoke, 'profile'\)/);
});

test('las vistas compactas reordenan calendario, métricas y controles superiores', () => {
  const barra = leerFuente('src/componentes/BarraTituloVentana.js');
  const musica = leerFuente('src/componentes/ReproductorMusica.js');
  const universidad = leerFuente('src/componentes/PanelUniversidad.js');
  const inicio = leerFuente('src/pantallas/Inicio.js');
  assert.match(barra, /const compacto = width < 900/);
  assert.match(musica, /const compacto = anchoVentana < 900/);
  assert.match(universidad, /const columnasMetricas = compacto/);
  assert.match(universidad, /flexWrap: columnasMetricas < 6 \? 'wrap' : 'nowrap'/);
  assert.doesNotMatch(universidad, /<ScrollView horizontal onLayout/);
  assert.match(inicio, /const anchoAdaptable = Math\.min\(ancho \|\| anchoVentana, anchoVentana\)/);
  assert.match(inicio, /const compacto = anchoAdaptable < 900/);
  assert.match(inicio, /flexDirection: anchoAdaptable < 900 \? 'column' : 'row'/);
  assert.match(inicio, /anchoAdaptable >= 900 && <Text numberOfLines=\{1\} style=\{\{ maxWidth: compacto \? 48 : 150/);
  assert.match(inicio, /!compacto && paginaActiva !== 'universidad' && <View style=\{\{ flex: 1, minWidth: 0 \}\}>\{asignaturasOrdenadas\.length > 0 && resumenAsignaturas\}/);
  assert.match(inicio, /\{compacto && paginaActiva !== 'universidad' && asignaturasOrdenadas\.length > 0 && resumenAsignaturas\}/);
});

test('la importación de tarjetas y sus vistas previas usan separadores en vez de bloques rellenos', () => {
  const componente = leerFuente('src/componentes/PanelEstudioActivo.js');
  const css = crearEstilosGlobales(PALETAS.Lavanda, 'lato', 'moderno');
  assert.match(componente, /vista === 'importar' \? \{ backgroundColor: 'transparent', borderRadius: 0, borderWidth: 0 \}/);
  assert.match(componente, /paddingVertical: 4, gap: 10, borderBottomWidth: 1, borderColor: T\.line/);
  assert.match(componente, /previsualizacionApkg && <View style=\{\{ gap: 7, paddingVertical: 9, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T\.line \}\}>/);
  assert.match(componente, /borderBottomWidth: indice === planImportacion\.muestra\.length - 1 \? 0 : 1/);
  assert.match(componente, /data-study-line-field="true" aria-label="Separador del archivo"/);
  assert.match(componente, /data-study-line-field="true" aria-label="Política de duplicados"/);
  assert.match(css, new RegExp(`select\\[data-study-line-field\\][\\s\\S]*border-bottom: 1px solid ${PALETAS.Lavanda.lineField} !important`));
  assert.match(css, /select:focus-visible/);
  assert.doesNotMatch(componente, /Vista previa: \{previsualizacionApkg\.nombre\}[\s\S]{0,160}backgroundColor: T\.panel2/);
});

test('Configuración usa navegación subrayada y contenido sobre fondo continuo', () => {
  const componente = leerFuente('src/componentes/PanelConfiguracion.js');
  assert.match(componente, /contentContainerStyle=\{\{ gap: 17, paddingBottom: 0, borderBottomWidth: 1, borderColor: T\.line \}\}/);
  assert.match(componente, /borderBottomWidth: 2, borderBottomColor: categoria === id \? T\.accent : 'transparent'/);
  assert.match(componente, /<View style=\{\{ paddingVertical: 8, gap: 8 \}\}>/);
  assert.doesNotMatch(componente, /<View style=\{\[C\.panel, \{ padding: 16, gap: 8 \}\]\}>/);
});

test('la ventana independiente de notas de proyecto usa separadores y fondo continuo', () => {
  const componente = leerFuente('src/pantallas/VentanaNotasProyecto.js');
  assert.match(componente, /paddingHorizontal: 16, paddingVertical: 8/);
  assert.match(componente, /borderBottomWidth: 1, borderColor: T\.line/);
  assert.match(componente, /borderRightWidth: 1, borderColor: T\.line/);
  assert.match(componente, /borderLeftWidth: item\.id === nota\?\.id \? 2 : 0/);
  assert.doesNotMatch(componente, /<View style=\{\[C\.panel, \{ width: 230/);
});

test('el editor de notas separa la barra con una línea y conserva la hoja como superficie de escritura', () => {
  const componente = leerFuente('src/componentes/EditorNotas.js');
  const inicio = componente.indexOf('return <View ref={contenedorRef}');
  const fin = componente.indexOf("{boton('Deshacer'", inicio);
  const marcoEditor = componente.slice(inicio, fin);
  assert.match(marcoEditor, /overflow: 'visible'/);
  assert.match(marcoEditor, /backgroundColor: 'transparent'/);
  assert.match(marcoEditor, /borderBottomWidth: 1/);
  assert.doesNotMatch(marcoEditor, /borderRadius: 12[\s\S]*borderWidth: 1/);
  assert.match(componente, /backgroundColor: temaHoja\.fondo,[\s\S]{0,120}borderWidth: 1/);
});

test('los diálogos de notas mantienen una superficie modal y usan controles internos ligeros', () => {
  const componente = leerFuente('src/componentes/DialogosEditorNotas.js');
  assert.equal((componente.match(/backgroundColor: T\.panel,[\s\S]{0,70}borderWidth: 1/g) || []).length >= 3, true);
  assert.equal((componente.match(/borderBottomWidth: 1/g) || []).length >= 3, true);
  assert.match(componente, /backgroundColor: 'transparent',[\s\S]{0,70}borderBottomWidth: 1/);
  assert.match(componente, /borderBottomWidth: 1,[\s\S]{0,100}backgroundColor: hovered \|\| pressed \? T\.accent \+ '18' : 'transparent'/);
  assert.doesNotMatch(componente, /paddingVertical: 9,\s*borderRadius: 8,\s*backgroundColor: T\.panel2/);
});

test('las acciones principales de estudio activo usan tipografía legible y tamaño táctil', () => {
  const ventana = leerFuente('src/pantallas/VentanaEstudioActivo.js');
  const panel = leerFuente('src/componentes/PanelEstudioActivo.js');
  assert.ok(ventana.includes("fontSize: 12, fontWeight: activo ? '800' : '600'"));
  assert.ok(ventana.includes('minWidth: 118, minHeight: 38'));
  assert.ok(ventana.includes("fontSize: 12, fontWeight: '800' }}>Crear tarjeta"));
  assert.ok(panel.includes("fontSize: 14, fontWeight: '800' }}>Estudiar ahora · {paraEstudiar.length}"));
  assert.ok(panel.includes("fontSize: 12, fontWeight: '700' }}>Practicar todo el mazo"));
});

test('la lista de materias y sus acciones académicas tienen tamaño legible', () => {
  const componente = leerFuente('src/componentes/Semestres.js');
  assert.ok(componente.includes('minHeight: 40, flexDirection: \'row\', alignItems: \'center\', gap: 7'));
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700', textDecorationLine: asignatura.completada"));
  assert.ok(componente.includes('minWidth: 48, minHeight: 34'));
  assert.ok(componente.includes('placeholder="Agregar materia" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 12'));
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>{calificacionEditandoId ? 'Guardar cambios' : 'Agregar'}"));
});

test('los filtros de proyectos universitarios y acciones de evaluación son legibles', () => {
  const componente = leerFuente('src/componentes/PanelUniversidad.js');
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)"));
  assert.ok(componente.includes('placeholder="Buscar proyecto o asignatura" placeholderTextColor={T.muted} style={{ flex: 1, minWidth: 100, color: T.text, fontSize: 12'));
  assert.ok(componente.includes('fontSize: 12 }}>Recientes</Text>'));
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>{mostrarHistorialEvaluaciones ? 'Próximas' : 'Historial'}"));
});

test('el diálogo de creación de mazo usa la misma caja en texto y selectores', () => {
  const ventana = leerFuente('src/pantallas/VentanaEstudioActivo.js');
  assert.ok(ventana.includes('maxWidth: 460, padding: 20, gap: 13, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line'));
  assert.ok(ventana.includes('accessibilityLabel="Nombre del mazo" style={[C.input, { fontSize: 13 }]}'));
  assert.equal(ventana.split("border: `1px solid ${T.lineField}`, borderRadius: 9, background: T.input").length - 1, 2);
});

test('nombres de proyecto y evaluación y su acción de guardado tienen jerarquía legible', () => {
  const componente = leerFuente('src/componentes/PanelUniversidad.js');
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>{proyecto.nombre}</Text>"));
  assert.ok(componente.includes("fontSize: 12, fontWeight: '800' }}>{item.tipo ? tr(item.tipo) : 'Evaluación'} · {item.titulo}</Text>"));
  assert.ok(componente.includes("fontWeight: '700', fontSize: 12 }}>{guardandoEvaluacion ? 'Guardando…' : idEvaluacionEditando ? 'Guardar cambios' : 'Guardar evaluación'}"));
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>{tr(tipo)}</Text>"));
});

test('los campos y herramientas frecuentes del formulario de tarjeta no usan tamaño de metadato', () => {
  const componente = leerFuente('src/componentes/PanelEstudioActivo.js');
  for (const etiqueta of ['Mazo', 'Nota relacionada', 'Tema opcional', 'Tipo de ejercicio', 'Pista opcional']) {
    assert.ok(componente.includes(`fontSize: 12, fontWeight: '700' }}>${etiqueta}</Text>`), etiqueta);
  }
  assert.ok(componente.includes("fontSize: 12, fontWeight: '700' }}>Fórmula</Text>"));
  assert.ok(componente.includes("fontSize: 12, fontWeight: 700, cursor: 'pointer' }}><ImagePlus size={13} /> Imagen"));
});

test('cada icono lucide usado por Study On tiene una descripción contextual para tooltip', () => {
  const iconos = new Set();
  const recorrer = carpeta => fs.readdirSync(carpeta, { withFileTypes: true }).forEach(entrada => {
    const ruta = `${carpeta}/${entrada.name}`;
    if (entrada.isDirectory()) return recorrer(ruta);
    if (!entrada.name.endsWith('.js')) return;
    const fuente = leerFuente(ruta);
    for (const coincidencia of fuente.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]lucide-react-native['"]/g)) {
      for (const nombreCrudo of coincidencia[1].split(',')) {
        const nombre = nombreCrudo.trim().split(/\s+as\s+/).at(-1);
        if (nombre) iconos.add(nombre);
      }
    }
  });
  recorrer('src');
  const app = leerFuente('App.js');
  const descripciones = new Map([...app.matchAll(/'lucide-([^']+)':\s*'([^']+)'/g)].map(([, icono, descripcion]) => [icono, descripcion]));
  const kebab = nombre => nombre.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Za-z])([0-9])/g, '$1-$2').toLowerCase();
  const faltantes = [...iconos].filter(nombre => !descripciones.has(kebab(nombre)) || descripciones.get(kebab(nombre)) === 'Acción de Study On');
  assert.deepEqual(faltantes, []);
});

test('Inicio muestra un solo temporizador principal y deja su configuración accesible en la cabecera', () => {
  const inicio = leerFuente('src/pantallas/Inicio.js');
  const temporizador = leerFuente('src/componentes/Temporizador.js');
  assert.equal((inicio.match(/<TemporizadorEncabezado\b/g) || []).length, 1);
  assert.doesNotMatch(inicio, /<PanelTemporizador\b|abrirVentanaTemporizador|openTimerWindow/);
  assert.match(inicio, /onOpenSettings=\{\(\) => setModal\('temporizador'\)\}/);
  assert.match(temporizador, /accessibilityLabel="Configurar temporizador" title="Configurar temporizador"/);
});
