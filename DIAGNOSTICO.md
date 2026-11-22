# Diagnóstico actual de Study On

**Fecha:** 22 de noviembre de 2026

**Alcance:** revisión estática de la aplicación y sus archivos de configuración: `App.js`, `src/`, `electron/`, `scripts/`, `app.json`, `package.json`, README y workflow de CI. Se validó la exportación web con `npm run check` después de añadir la integración opcional de GitHub. No se hizo una sesión manual de uso, una sincronización real con GitHub, una compilación nativa de Android/iOS ni una prueba de instalación de AppImage.

## Resumen ejecutivo

Study On es una aplicación de planificación de estudio local-first hecha con Expo, React Native Web y Electron. La versión web de producción compila. El flujo principal cubre proyectos y bloques en un timeline anual, eventos por horas en una vista semanal, tareas, temporizadores, estadísticas, semestres, asignaturas y apuntes enriquecidos. El escritorio Linux ahora puede sincronizar un respaldo JSON completo con `DammerungEthan/study_on` usando la API de GitHub.

El informe anterior quedó obsoleto: ya se incorporaron almacenamiento IndexedDB con respaldo, recuperación protegida frente a cargas fallidas, autoguardado de notas separado, validación de varias fechas, edición de sesiones, temas, confirmaciones, temporizador persistente, IPC de Electron y CI para la exportación web. Este documento describe el código actual y no vuelve a presentar esos problemas como si siguieran sin corregirse.

Los riesgos más importantes que siguen abiertos son:

1. **La recuperación desde versiones automáticas no restaura el contenido de las notas en la interfaz.** Las versiones sí incluyen cuerpos de notas, pero ambas rutas de recuperación normalizan el estado y eliminan `contenido` sin hidratar `contenidosNotas`.
2. **Las imágenes aún son base64 dentro del HTML de cada nota.** Separar el cuerpo de nota del estado general reduce trabajo, pero cada entrada del editor aún clona y serializa el HTML completo; las imágenes también se duplican en las versiones automáticas.
3. **La lectura no distingue “no hay datos” de “no pude leer los datos”.** Varias funciones convierten errores de IndexedDB o AsyncStorage en `null`; en ciertas fallas simultáneas, el arranque puede interpretar el almacenamiento inaccesible como una instalación nueva.
4. **La sincronización remota aún necesita un token creado por el usuario y no se ha probado contra GitHub.** El respaldo es JSON sin cifrar dentro del repositorio privado y cada actualización deja una versión en el historial Git.
5. **La aplicación vuelve a renderizar el árbol principal cada segundo mientras corre el temporizador.** El reloj actualiza estado de `Inicio`, por lo que `memo` en el reloj no aísla el tablero.
6. **El saneamiento del HTML no se aplica al cuerpo leído desde las claves nuevas.** Ese HTML llega a `innerHTML`; la importación sí lo sanea, pero la carga normal de una clave local no.

La aplicación está enfocada en Linux/escritorio y web. El editor de notas depende de DOM, `contentEditable`, elementos HTML y CSS de KaTeX; no tiene una implementación nativa equivalente. El repositorio sigue escrito en JavaScript: no hay fuentes TypeScript aunque una solicitud anterior pedía migrarlas.

## Arquitectura y flujo actual

### Pila

- Expo SDK 53, React 19, React Native 0.79 y React Native Web.
- Electron para empaquetar la aplicación web como programa Linux.
- KaTeX para previsualizar e insertar fórmulas LaTeX.
- Sin backend propio. Los datos se guardan localmente y la versión de escritorio puede sincronizar un respaldo por la API oficial de GitHub.

### Archivos principales

| Archivo | Función actual | Observación |
|---|---|---|
| `App.js` | Entrada de Expo | Reexporta la pantalla principal. |
| `src/pantallas/Inicio.js` | Estado, persistencia, cálculos, navegación, vistas y modales | 1.741 líneas tras extraer cálculos, GitHub, temporizador y ventanas modales; coordina estado, persistencia y vistas, y todavía requiere más extracción. |
| `src/datos/almacenamiento.js` | IndexedDB, fallback de AsyncStorage, migración, versiones, respaldo e importación | Conserva varias claves y absorbe errores de lectura como valores vacíos. |
| `src/datos/seguridad.js` | Sanea HTML de apuntes importados o migrados | No se usa cuando se lee el cuerpo de una nota ya separado. |
| `src/datos/constantes.js` | Paletas, estado inicial, IDs, formatos y fechas | Maneja fechas locales; algunos cálculos de día usan diferencia de milisegundos. |
| `src/datos/estadisticas.js` | Tiempo transcurrido, semana lunes-domingo, registros y racha | Cálculos pequeños y directos. |
| `src/datos/estilos.js` | Estilos base compartidos | Reduce parte de la repetición de estilos. |
| `src/componentes/EditorNotas.js` | Editor enriquecido y comandos del documento | 943 líneas; mantiene el flujo de edición y coordina las herramientas. |
| `src/componentes/ModalesInicio.js` | Formularios de entidad, detalle de bloque, nueva nota y confirmaciones | Extraídos de la pantalla; reciben estado y acciones por props. |
| `src/componentes/DialogoFormula.js` | Entrada LaTeX y vista previa | Separado del editor; entrega el resultado para insertar/editar. |
| `src/componentes/DialogosEditorNotas.js` | Diálogos de tabla, enlace y exportación | Componentes independientes con acciones explícitas. |
| `src/datos/formulas.js` | Render LaTeX/KaTeX y CSS para exportar | Utilidades compartidas entre edición y exportación. |
| `src/datos/exportacionNotas.js` | Nombre de archivo, descarga y conversión HTML a Markdown | Aísla las tareas de exportación. |
| `src/ganchos/useTemporizador.js` | Estado, tiempo visible, pausa, inicio y reanudación | Aísla el estado del reloj; el tablero aún se vuelve a renderizar en cada tick. |
| `src/ganchos/useSincronizacionGithub.js` | Estado, conexión, subida y sincronización automática | Encapsula el puente de escritorio y la copia remota. |
| `src/ganchos/useResumenEstudio.js` | Datos derivados para estadísticas y próximos elementos | Centraliza rangos, tiempos y resumen por asignatura. |
| `src/componentes/PantallaApuntes.js` | Lista/árbol de carpetas, selección y editor de una asignatura | Extraída de la pantalla principal; la lógica de datos sigue en `Inicio.js`. |
| `src/componentes/PanelConfiguracion.js` | Temas, respaldo local y sincronización GitHub | Extrae la interfaz y subdivide el bloque de configuración. |
| `src/datos/normalizacion.js` | Normaliza el estado y crea los datos de mapa anual/formato de tiempo | Separa funciones puras del archivo de pantalla. |
| `src/componentes/BloquesArrastrables.js` | Arrastre y redimensionamiento del timeline y la semana | Usa eventos de mouse en web y `PanResponder` en nativo. |
| `src/componentes/Editores.js` | Formularios para proyectos, bloques, eventos y tareas | La validación más importante ocurre al guardar en `Inicio`. |
| `src/componentes/Temporizador.js` | Panel de cronómetro y cuenta atrás | `RelojEnVivo` llama al estado del padre cada segundo. |
| `src/componentes/Calendario.js` | Selector mensual de día | Permite seleccionar el día que sincroniza el timeline. |
| `src/componentes/Semestres.js` | Navegación de semestres y lista de asignaturas | Vista reutilizable, con edición de nombres y borrado confirmado desde el padre. |
| `electron/main.js` | Ventana, protocolo local, watcher, IPC y sincronización de GitHub | El token usa `safeStorage`; la API queda fijada al repositorio privado y al archivo de respaldo. |
| `electron/preload.js` | Puente limitado para diálogos, archivos, PDF, KaTeX y GitHub | Está conectado y expone funciones concretas; el token no vuelve al renderer después de guardarse. |
| `scripts/revisar-sintaxis.cjs` | Revisión sintáctica parcial | No es ESLint: Node analiza solo fuentes CommonJS de Electron y `.cjs`; Expo valida el bundle restante. |
| `.github/workflows/validar.yml` | CI en push y pull request | Ejecuta `npm ci` y `npm run check`; no ejecuta pruebas de lógica o interfaz. |

### Modelo funcional

- Los **proyectos** contienen bloques del timeline anual. Cada bloque puede durar varios días y tener subtareas.
- Los **eventos semanales** son otro modelo, con fecha y horas de inicio/fin; no se guardan como bloques anuales.
- Las **tareas** son una lista independiente y pueden tener fecha, duración y asignatura.
- Los **registros** de sesiones son la base de las estadísticas. El cronómetro actual se guarda aparte y sus segundos se calculan desde el inicio del tramo, no sumando ticks del reloj.
- Las **asignaturas** viven dentro de semestres. Cada asignatura tiene notas y carpetas; sus cuerpos se guardan en claves separadas del objeto principal.
- Los **temas** cambian los colores compartidos de paneles, tarjetas, inputs y barras de desplazamiento web.

## Estado comprobado de las áreas solicitadas

| Área | Estado observado |
|---|---|
| Proyecto web | `npm run check` termina y `expo export --platform web` genera `dist`. |
| Proyecto Linux | `desktop:linux`, `pack:linux` y `build:linux` están declarados; no se ejecutó el empaquetado en esta revisión. |
| Guardado principal | IndexedDB es el almacén preferido; AsyncStorage funciona como fallback. El guardado del estado general tiene cola y muestra error si ambos mecanismos fallan. |
| Notas | El contenido se separó del estado general y se escribe por nota tras una pausa de 350 ms. La importación y exportación de respaldos incluyen los cuerpos. |
| GitHub | La sincronización automática, manual, restauración y protección básica de conflictos están implementadas para Electron Linux. El usuario debe crear y guardar un token fine-grained antes de usarla; no se hizo una escritura remota en esta revisión. |
| Recuperación | Hay copias automáticas, pero las dos rutas de recuperación pierden el cuerpo visible de las notas al no hidratarlo. |
| Estadísticas | Año, mes, semana y día se calculan desde registros; el reloj activo se añade a los rangos que correspondan. La vista semanal y la gráfica semanal parten de lunes. |
| Fechas | Los formularios comprueban fecha y hora antes de guardar. Datos antiguos/importados no reciben la misma validación completa. |
| Temporizador | Tiene cronómetro, cuenta atrás, pausa, reanudación, stop y persistencia aparte. La finalización muestra aviso; la notificación del sistema depende de permisos del navegador. |
| Electron | El preload y los IPC están conectados; el protocolo local comprueba rutas fuera de `dist`. No se probó el ejecutable empaquetado. |
| Móvil nativo | No hay exportación o compilación nativa validada en este diagnóstico; el editor enriquecido usa DOM y no tiene fallback nativo seguro. |
| TypeScript | No hay archivos `.ts`/`.tsx` en la aplicación. |

### Alcance y límites actuales de GitHub

- Se sincroniza un respaldo completo a `study-on-data/respaldo.json` en la rama predeterminada de `DammerungEthan/study_on`. La app crea commits con el API de Contents; no publica ni modifica los archivos fuente de la app.
- La sincronización automática espera cinco segundos desde el último cambio local y se puede desactivar. También hay subida manual y restauración remota con confirmación.
- Si el SHA remoto cambió desde la última copia conocida por este equipo, se pausa la subida automática y se pide restaurar o confirmar el reemplazo. No combina cambios campo por campo entre dos equipos.
- El token fine-grained se restringe al repo y requiere `Contents: Read and write`. En Linux la integración rechaza guardarlo si Electron selecciona el backend `basic_text`; hace falta GNOME Keyring, KWallet o Secret Service.
- El JSON remoto **no está cifrado**. El repositorio es privado, pero los commits anteriores conservan notas borradas y versiones previas en el historial Git. El API de esta integración limita cada respaldo a 50 MB.
- La configuración y el token viven en el perfil local de Electron. La versión web del navegador no puede usar el puente de sincronización.

## Mantenibilidad y depuración (revisión del 22 de noviembre)

Se revisaron los módulos de `src/`, `electron/`, `scripts/`, la entrada `App.js` y la configuración del proyecto. Un análisis de referencias AST no encontró imports ni declaraciones locales sin uso en los componentes y pantallas examinados. Se retiraron imports muertos de `Inicio.js`, `Editores.js` y `BloquesArrastrables.js`; se eliminó el estado de búsqueda sin control de interfaz y su filtro inerte, además de estado y helpers sin referencias. El panel de proyectos desconectado se retiró; su acción de borrar se colocó en las etiquetas de proyecto del timeline para conservarla. También se quitó el respaldo obsoleto `EditorNotas.js.bak`.

La lógica de normalización está en `src/datos/normalizacion.js` y los estilos del scroll en `src/datos/estilosWeb.js`. La vista de apuntes y los paneles de configuración/resumen se separaron. En esta iteración, se movieron el ciclo del temporizador y la sincronización con GitHub a hooks; los cálculos de resumen y estadísticas a `useResumenEstudio`; y las ventanas de fórmula, tabla, enlace y exportación fuera de `EditorNotas.js`. Las funciones LaTeX y de exportación ahora tienen módulos de datos propios. `Inicio.js` quedó en 1.741 líneas y `EditorNotas.js` en 943; los modales de inicio están en un archivo de 358 líneas. Ambos siguen siendo archivos grandes: Inicio aún posee estado de navegación, persistencia local, edición de entidades y construcción de varias vistas; el editor conserva selección DOM, imágenes, tablas, comandos y eventos de fórmula. El estado del temporizador ahora está encapsulado, pero sus ticks todavía llegan a Inicio y causan renders del tablero. No se eliminó `release/`, porque contiene la distribución Linux; tampoco `re` y `sys`, que son imágenes PostScript versionadas, no código fuente.

La revisión del arranque negro encontró dos valores (`bloqueActivo` y `segundosPorFecha`) usados por `Inicio.js` pero omitidos en el retorno del hook `useResumenEstudio`; además, el diálogo LaTeX conservaba un callback a `setFormula` en vez de la propiedad `onChange`. Ya están corregidos. `npm run check` compila la aplicación, aunque en este entorno Electron no pudo arrancar: el sistema contenedor denegó la inicialización de su sandbox antes de abrir la ventana.

Las nuevas unidades tienen límites claros y props/acciones explícitas. Las extracciones del editor conservaron las rutinas de selección y scroll en el editor para no alterar el comportamiento de inserción. La compilación valida el bundle, pero no sustituye pruebas manuales de fórmulas, exportación, sincronización o temporizadores. El siguiente corte de `Inicio.js` recomendado es mover mutaciones de entidades y composición de timeline/semana a hooks/componentes de dominio.

## Hallazgos priorizados

### 1. Recuperar una versión no hidrata las notas — alto

**Dónde:** `src/pantallas/Inicio.js`, carga de fallback y botón “Intentar recuperar versión”; `src/datos/almacenamiento.js`, `incluirContenidosNotas`.

Las versiones automáticas se crean con `incluirContenidosNotas`, así que sí contienen el texto e imágenes del HTML en sus objetos de nota. Sin embargo, `normalizarDatos` elimina deliberadamente la propiedad `contenido` porque ahora vive en claves separadas. Las dos rutas que recuperan una versión llaman a `setDatos(normalizarDatos(...))`, pero no extraen los cuerpos ni llaman a `setContenidosNotas`/`guardarContenidoNota`.

**Efecto:** después de recuperar, la lista de notas puede aparecer mientras el editor queda vacío. El siguiente respaldo también puede reemplazar la copia buena con ese estado sin cuerpos.

**Corrección recomendada:** unificar la restauración en una función que reciba datos, extraiga y sanee cada cuerpo, guarde cada uno bajo su clave de nota, actualice `contenidosNotas` y solo entonces habilite la persistencia general.

### 2. El editor todavía procesa el HTML completo por pulsación y conserva imágenes base64 — alto

**Dónde:** `src/componentes/EditorNotas.js`, `contenidoHtml()` e `onInput`; `src/pantallas/Inicio.js`, `actualizarContenidoNota`; `src/datos/almacenamiento.js`, `guardarVersion`.

Separar los cuerpos del JSON general fue una mejora concreta: una pulsación ya no cambia `datos` ni hace que el guardado general serialice todos los proyectos y notas. Aun así, cada `onInput` clona el editor y lee su `innerHTML`; el padre programa una escritura tras 350 ms sin cambios. Una nota grande sigue teniendo un costo proporcional al HTML de esa nota. Las imágenes se comprimen como JPEG, se convierten a Data URL base64 y permanecen embebidas dentro de ese HTML. Las versiones automáticas guardan una copia completa del contenido y se conservan hasta ocho.

**Efecto:** notas con muchas imágenes pueden generar pausas, duplicar varios megabytes en versiones y agotar la cuota disponible de IndexedDB. Los fallos de escritura de nota se muestran, pero los detalles del error de almacenamiento se reducen a un mensaje genérico.

**Corrección recomendada:** persistir imágenes como `Blob` en un almacén de medios con referencias estables en el HTML; excluir binarios de snapshots frecuentes o aplicar una política de retención/compresión. Reducir la frecuencia de extracción del DOM y guardar al perder foco además del debounce.

### 3. Una lectura fallida puede confundirse con un almacenamiento vacío — alto

**Dónde:** `src/datos/almacenamiento.js`, `leerDeBase` y `leerClave`, y `cargarDatos`.

`leerDeBase` atrapa cualquier error de IndexedDB y devuelve `null`; `leerClave` también convierte fallas de AsyncStorage en `null`. `cargarDatos` recibe esos mismos valores cuando realmente no existe información. Si no queda ningún candidato legible, el arranque trata el caso como instalación nueva y activa el guardado.

La protección `cargaSegura` sí impide sobrescribir cuando se detecta al menos un candidato corrupto. El hueco es el fallo de lectura que impide detectar si el candidato existe.

**Corrección recomendada:** devolver estados distinguibles (`encontrado`, `vacío`, `error`) junto con el error original. Si falla la lectura en todos los almacenes, mantener la persistencia pausada y ofrecer recuperar/exportar antes de inicializar en vacío.

### 4. No se sanea el cuerpo al cargar una nota separada — alto de seguridad

**Dónde:** `src/pantallas/Inicio.js`, lectura de `leerContenidoNota`; `src/componentes/EditorNotas.js`, asignación a `innerHTML`.

Las notas migradas desde el formato antiguo y las importadas desde respaldo pasan por `sanitizarHtmlNotas`. En cambio, cuando se lee una clave de nota que ya existía, el contenido se manda directamente al editor. El editor lo interpreta como HTML activo mediante `innerHTML`.

**Efecto:** datos locales manipulados o una clave malformada pueden insertar HTML no permitido en el renderer. La app no sincroniza datos remotos, lo que reduce la exposición, pero no elimina el riesgo ante archivos locales editados o futuras funciones de importación.

**Corrección recomendada:** sanear en el límite de carga, antes de `setContenidosNotas`, y validar enlaces/atributos al guardar. Mantener sanitización al importar.

### 5. El temporizador provoca renders de toda la pantalla — medio/alto

**Dónde:** `src/componentes/Temporizador.js`, `RelojEnVivo`; `src/pantallas/Inicio.js`, `actualizarReloj` y el uso del reloj.

`RelojEnVivo` actualiza el estado del componente padre cada segundo mediante `onTick`. `Inicio` conserva ese estado, así que vuelve a ejecutar la pantalla completa. Aunque el reloj usa `memo`, el padre construye nuevos nodos JSX para sus hijos, por lo que el memo no evita el trabajo del tablero.

**Efecto:** con muchos proyectos, eventos, registros o notas en el estado, el temporizador puede volver menos fluida la interfaz.

**Corrección recomendada:** mantener el tick dentro del panel del temporizador y pasar a `Inicio` solo los hitos que cambian datos (pausar, parar o finalizar cuenta atrás). Memorizar los cálculos derivados grandes, especialmente tiempo por asignatura y listas.

### 6. El índice de días usa duración de milisegundos local — medio

**Dónde:** `src/pantallas/Inicio.js`, el scroll inicial y `diaDelAnio`.

Ambos cálculos dividen la diferencia entre medianoches locales por `86.400.000`. En zonas con horario de verano, un día civil puede tener 23 o 25 horas y algunos días se desplazan una columna. La zona del usuario actual (`America/Bogota`) normalmente no usa DST, pero el programa puede ejecutarse en otras zonas.

**Corrección recomendada:** convertir año, mes y día a medianoche UTC o calcular el índice iterando fechas de calendario, y usar una única función para scroll y posicionamiento de bloques.

### 7. Eliminar proyecto deja datos referenciados — medio

**Dónde:** `src/pantallas/Inicio.js`, `eliminarProyecto`.

La acción quita el proyecto y sus bloques, pero no limpia ni desvincula registros cuyo `proyectoId` apunta al proyecto eliminado. El tiempo sigue sumando en estadísticas generales, pero deja de poder atribuirse al proyecto. La sesión activa tampoco se invalida si apunta a ese proyecto.

**Corrección recomendada:** decidir si los registros se conservan desvinculados o se eliminan con confirmación; limpiar la sesión activa y referencias de subtareas/bloques antes de borrar.

### 8. Las claves de nota pueden quedar huérfanas — medio/bajo

**Dónde:** `src/pantallas/Inicio.js`, borrado de asignatura; `src/datos/almacenamiento.js`, claves `:nota:`.

Al borrar una nota activa se elimina su clave, pero al borrar una asignatura se retiran sus notas del estado sin borrar sus cuerpos separados. El proyecto conserva esos cuerpos en IndexedDB indefinidamente. La retención de versiones también mantiene cuerpos antiguos deliberadamente.

**Corrección recomendada:** centralizar el borrado de asignatura/nota para quitar claves de contenido y medios cuando ya no los necesiten respaldos; documentar o implementar una recolección de huérfanos que respete las versiones retenidas.

### 9. El HTML se edita con APIs heredadas y el editor es web-only — medio

**Dónde:** `src/componentes/EditorNotas.js`.

El editor usa `document`, `window`, `contentEditable`, `<div>`, `<input>`, CSS importado y `document.execCommand`. `execCommand` sigue funcionando en Chromium, pero es una API obsoleta y su comportamiento depende del navegador. No hay fallback `TextInput` cuando `Platform.OS !== 'web'`.

**Efecto:** el editor no debe considerarse compatible con Android/iOS; la compilación web correcta no demuestra que la app pueda compilar o abrir notas en móvil.

**Corrección recomendada:** alinear el alcance del producto con escritorio/web o separar editor web y nativo. Para evolucionar el formato enriquecido, adoptar un editor con modelo de documento en vez de ampliar dependencias a `execCommand`.

### 10. El puente IPC permite rutas dadas por el renderer — medio de seguridad

**Dónde:** `electron/main.js`, handlers `save-file` y `export-pdf`; `electron/preload.js`.

El proceso principal valida rutas del protocolo `study-on://` y usa `contextIsolation`, `sandbox` y `nodeIntegration: false`, lo cual es una buena base. Sin embargo, `save-file` recibe `filePath` directamente desde el renderer y llama a `writeFile`; no comprueba que esa ruta haya sido aprobada por un diálogo. El preload expone esa operación a la página. Tampoco se observa una política CSP servida con el HTML.

**Efecto:** una inyección en el renderer podría intentar escribir en otras rutas accesibles al usuario.

**Corrección recomendada:** hacer que el handler del proceso principal abra el diálogo y escriba allí mismo, o emitir un token de un solo uso ligado a la ruta aprobada. Añadir CSP restrictiva y validar el origen del `webContents` emisor.

### 11. Fechas antiguas o importadas todavía pueden ser inválidas — bajo/medio

**Dónde:** `src/pantallas/Inicio.js`, `normalizarDatos` y `guardarBloque`/`guardarEventoSemanal`; `src/datos/constantes.js`, `parseFecha`.

Los formularios actuales validan fecha, hora y orden de inicio/fin antes de guardar. La normalización de datos existentes/importados valida principalmente la estructura de arrays; no descarta ni repara fechas inválidas en bloques, tareas, eventos o registros. `parseFecha` convierte cadenas arbitrarias en `Date` y puede producir fechas inválidas que no se dibujan correctamente.

**Corrección recomendada:** normalizar/validar fechas al importar y al cargar; mostrar un aviso por elementos inválidos y preservar el registro original para poder repararlo.

### 12. Cobertura de calidad insuficiente para cambios de lógica — medio

**Dónde:** `package.json`, `scripts/revisar-sintaxis.cjs`, `.github/workflows/validar.yml`.

Hay CI y `npm run check`, pero el script llamado `lint` no ejecuta ESLint. Para los módulos JSX solo cuenta archivos; la validación real de sintaxis y resolución de imports la aporta `expo export`. No hay tests, comprobación de tipos, cobertura de importación/restauración ni comprobaciones de interacciones del editor. No existen fuentes TypeScript.

**Corrección recomendada:** añadir lint real y pruebas unitarias para almacenamiento/fechas/estadísticas, más tests de integración para abrir, editar, exportar y recuperar notas. Si TypeScript sigue siendo objetivo, migrar por módulos empezando por utilidades de datos y contratos persistidos.

## Mejoras ya reflejadas en el código actual

- La fecha inicial ahora es el día actual.
- `cargaSegura` pausa la persistencia si se detectan candidatos corruptos y no se logra recuperación.
- Los datos principales se guardan en IndexedDB con fallback a AsyncStorage; el código verifica el resultado del guardado y presenta estado visible.
- El contenido de notas se guarda fuera del estado general; su escritura se retrasa 350 ms después del último cambio.
- Las versiones automáticas y exportaciones globales reconstituyen los cuerpos de nota.
- Las exportaciones individuales admiten Markdown, PDF y texto; el PDF de escritorio usa `printToPDF` por IPC.
- Los formularios de bloque, tarea y evento comprueban fechas y las horas del evento semanal.
- Hay confirmación de borrados, edición/eliminación de sesiones y persistencia del temporizador.
- La vista semanal muestra 24 horas y comienza en lunes; la gráfica semanal también presenta lunes a domingo.
- La navegación de mes construye el primer día del mes destino para evitar saltos por el día 31.
- El tema y los estilos base están separados; se añadieron scripts de validación web y workflow CI.

## Plan recomendado

### Prioridad inmediata

1. Reparar la restauración de notas desde versiones y probar recuperación automática y manual.
2. Sanear los cuerpos separados antes de inyectarlos en el editor.
3. Hacer que las lecturas del almacenamiento distingan error de ausencia de datos.
4. Mover ticks del reloj al panel y aislar renders del tablero.

### Siguiente iteración

5. Guardar imágenes como Blob y migrar las Data URL existentes de forma recuperable.
6. Evitar referencias huérfanas al borrar proyectos, asignaturas y notas.
7. Unificar cálculo de día del año en calendario civil/UTC.
8. Endurecer IPC de guardado y añadir CSP.

### Mantenibilidad

9. Extraer persistencia local, navegación y operaciones de entidades de `Inicio.js`; reducir y tipar el contrato de props de apuntes.
10. Aislar los ticks del temporizador para que no rendericen el tablero entero; añadir pruebas de dominio e integración y lint real.
11. Verificar aparte una ejecución Linux empaquetada y la compatibilidad nativa, sin inferirla de la exportación web.

## Verificación ejecutada

- `npm run check`: correcto; ejecutó el script `lint` actual y exportó la app web con Expo a `dist`.
- `git diff --check`: correcto tras retirar espacios al final de línea.
- No se ejecutaron tests automatizados porque el proyecto no define una suite de pruebas.
- No se probaron manualmente las interacciones de arrastre, fórmulas, exportación, restauración ni el binario Linux.

**Conclusión:** el bundle web compila y las nuevas fronteras de apuntes, configuración y normalización reducen responsabilidades en `Inicio.js`. La limpieza borró solo código sin referencias y un backup de fuente, preservando las funciones de usuario. La pantalla principal y el editor siguen siendo largos; además, los riesgos de recuperación y saneamiento detallados arriba permanecen. Esta revisión es estática y no sustituye una prueba manual de las interacciones.
