# Study On

Aplicación de estudio hecha con React Native, Expo (SDK 58) y React Native Web. Para desarrollarla hace falta Node 22.13+, 24.3+ o 26+. La versión de escritorio para Linux es la plataforma completa y recomendada. La versión móvil puede abrir el tablero y usar sus controles nativos, pero el editor enriquecido de apuntes (contentEditable/DOM) y el reordenamiento manual del árbol de notas son funciones exclusivas de web/escritorio.
<img width="1366" height="768" alt="imagen" src="https://github.com/user-attachments/assets/70bf6fb0-9c0c-4ee5-a1ed-4d8a6f2534c7" />
<img width="1366" height="768" alt="imagen" src="https://github.com/user-attachments/assets/f6bc4f4d-a1e9-4161-9af1-d61172523c22" />




## Iniciar

```bash
npm install
npx expo start
```

Para abrir el tablero en móvil, usa Expo Go. El editor de apuntes con fórmulas, tablas, imágenes y exportación requiere web o escritorio Linux. Para desarrollo web, ejecuta `npx expo start --web`.

## Programa de escritorio para Linux

Instala las dependencias con `npm install`. Para editar la app mientras la usas como programa de escritorio, ejecuta:

```bash
npm run dev:linux
```

Se abrirá una ventana de Study On. Al editar archivos en `App.js` o `src/`, Expo recompilará la app y la ventana se recargará automáticamente. La terminal muestra los errores de compilación.

La ventana puede reducirse hasta 760×560 px. En Linux, `Ctrl+1–6` abre Inicio, Calendario, Apuntes, Mazos, Universidad y Proyectos (el orden del menú lateral); `Ctrl+Tab` avanza en ese mismo orden y `Ctrl+Mayús+Tab` retrocede, ambos de forma circular. `Ctrl+K` busca en los apuntes, `Ctrl+,` abre Configuración en una ventana independiente y `Esc` cierra primero el diálogo o panel activo. Los atajos de navegación no se ejecutan mientras escribes en un campo o en los apuntes.

El perfil local de Chromium (incluido IndexedDB) se encuentra en la ruta que Electron devuelve con `app.getPath('userData')`; normalmente es `$XDG_CONFIG_HOME/Study On` o `~/.config/Study On`. En Linux, Study On restringe esa carpeta a permisos `0700`; token y configuración usan `0600`. Los datos locales no están cifrados. Al exportar un respaldo puedes protegerlo con una contraseña (AES-256-GCM); si la olvidas, ese respaldo no se puede recuperar. Los PDF y los respaldos sin contraseña pueden contener información personal; guárdalos en una ubicación privada. El HTML temporal de los PDF se crea dentro del perfil privado y se elimina tras la exportación; si la app se cierra a mitad, se elimina en el siguiente arranque.

Para abrir la versión web exportada dentro de Electron, ejecuta `npm run desktop:linux`.

Para crear un ejecutable portátil `AppImage`:

```bash
npm run build:linux
```

El archivo se genera en `release/` con el nombre `study-on-<versión>-x86_64.AppImage` para equipos x86 de 64 bits. Se puede abrir desde el administrador de archivos o ejecutar, por ejemplo, con `./study-on-<versión>-x86_64.AppImage`. Electron Builder puede necesitar descargar componentes durante el primer empaquetado, así que la build requiere conexión a internet.

El paquete incluye el icono de Study On y metadatos de categoría educativa. La compatibilidad del AppImage depende de la distribución y del soporte de FUSE del sistema; si no abre desde el administrador de archivos, prueba `chmod +x study-on-<versión>-x86_64.AppImage` y ejecútalo desde una terminal para ver el error concreto.

## Funciones

- Interfaz en español, inglés, portugués (Brasil), francés, alemán, chino simplificado o japonés. Se elige en **Configuración → Apariencia y legibilidad** y se aplica al reiniciar. Tus apuntes, tarjetas y nombres no se traducen.
- Una pantalla principal con estadísticas por año, mes, semana y día; proyectos y tareas siguientes; calendario, timeline y mapa de calor.
- Seis áreas: Inicio, Calendario, Universidad, Apuntes (con búsqueda en todas las notas), Proyectos y Mazos, con navegación en el panel lateral.
- En Universidad y Proyectos, una columna junto a la materia o el proyecto da acceso a su resumen, sus mazos y sus apuntes sin salir de la pantalla.
- Los borrados importantes piden dos confirmaciones y muestran cuánto se pierde y qué se conserva.
- Semestres con asignaturas editables, navegación tipo diapositiva y registro de tiempo por materia.
- El timeline se abre en el día actual; muestra los días numerados y los meses, con desplazamiento horizontal al día seleccionado.
- Bloques de uno o varios días, con opción para habilitar su arrastre.
- Semana de lunes a domingo: agenda legible en ventanas estrechas y opción de cuadrícula interactiva para arrastrar eventos.
- Cronómetro y temporizador regresivo con pausa, reanudación y parada.
- Temporizadores individuales en tareas y subtareas.
- Proyectos universitarios asociados a asignaturas, con sus bloques, sesiones y notas independientes.
- Apuntes por hojas tamaño carta o A4 (Configuración → Editor de apuntes), con fórmulas (ventana con categorías y búsqueda), formas, tablas, imágenes, menú de clic derecho y exportación a PDF, Markdown y texto. Las tablas se limitan a 120 celdas. Mapas mentales guardados en notas anteriores se conservan en modo de solo lectura.
- Materias y proyectos comparten pantalla de apuntes: lista y editor, carpetas en las materias y bloques en los proyectos, plantillas, papelera y creación de tarjetas a partir del texto seleccionado; desde la tarjeta se puede volver al apunte.
- Nota breve de reanudación por actividad, conservada al pausar o cerrar una sesión.
- Estadísticas y mapa de calor basados en el tiempo realmente registrado.
- Métricas superiores configurables, comparación semanal entre lo planificado y lo estudiado, y meta semanal opcional.
- Dieciocho temas claros y oscuros generados con la misma escala de claridad y contraste, barras de desplazamiento adaptadas al tema activo y guardado local automático con IndexedDB/AsyncStorage.
- Estudio activo admite tarjetas con fórmulas KaTeX (`$…$`, `\(…\)`, `$$…$$` y `\[…\]`) e imágenes PNG/JPEG/GIF/WebP (hasta 4 por cara, 2 MB por imagen y 8 MB por tarjeta). Importa CSV/TXT y mazos `.apkg` con vista previa; la importación Anki conserva pregunta/respuesta compatibles, etiquetas como tema y hasta 4 imágenes por cara. El parser está aislado, no ejecuta contenido y limita el archivo a 75 MB y el mazo a 5.000 tarjetas. Historial, programación y notas incrustadas del formato Anki no se importan. Los datos siguen sujetos al límite de 50 MB del respaldo JSON.
- La pestaña inicial y las preferencias de apariencia se aplican en la ventana principal y en las ventanas independientes de Configuración y Estudio activo. Los bordes nativos exteriores dependen del gestor de ventanas de Linux.
- Exportación/importación de un JSON portátil con notas e imágenes; el límite es 50 MB y se estima antes de convertir medios a Data URL. Al exportar puedes protegerlo con contraseña (AES-256-GCM); sin ella, el archivo no va cifrado.
- Durante un repaso, «Posponer» deja la tarjeta para mañana sin contarla como intento. La racha cuenta los días con tiempo registrado o con repasos.
- «Qué estudiar hoy»: según las evaluaciones próximas, propone repasos y tarjetas nuevas por materia.
- Migración de los datos locales de la versión anterior.

## Sincronización con GitHub (experimental)

Está oculta porque solo admite el repositorio de datos del autor (fijo en `electron/main.js`) y nunca se ha probado contra GitHub real. Para verla mientras se desarrolla, inicia la app con `STUDY_ON_GITHUB_SYNC=1 npm run dev:linux`. El archivo que sube no va cifrado. El respaldo recomendado es exportar el JSON desde **Configuración → Datos y respaldos**.

## Estructura del código

- `App.js`: punto de entrada que carga la pantalla principal.
- `src/pantallas/Inicio.js`: estado, acciones y distribución de la pantalla.
- `src/componentes/`: controles, editor enriquecido, pantalla de apuntes, paneles de configuración/resumen, modales, diálogo matemático, calendario, temporizadores, bloques arrastrables y formularios.
- `src/datos/constantes.js`: temas, valores iniciales y funciones de fecha y tiempo.
- `src/datos/estadisticas.js`: cálculos de racha y estadísticas.
- `src/datos/normalizacion.js`: normalización del estado persistido y datos para el mapa anual.
- `src/datos/estilosWeb.js`: estilos del scroll y de las interacciones web.
- `src/datos/formulas.js` y `src/datos/exportacionNotas.js`: renderizado LaTeX, CSS de KaTeX y conversión/descarga de apuntes.
- `src/ganchos/`: lógica de temporizador, sincronización con GitHub y cálculos derivados del resumen.
- `src/datos/almacenamiento.js`: persistencia local, recuperación y versiones del estado.
- `src/datos/seguridad.js`: saneamiento del HTML de apuntes.
- `app.json`: identidad y configuración de Expo.
- `package.json`: dependencias y comandos de desarrollo.
- `electron/main.js`: ventana de escritorio Linux y protocolo local persistente para la app empaquetada.
- `electron/preload.js`: puente aislado para diálogos de guardado, exportación PDF y CSS de KaTeX. Se carga desde `electron/main.js` y no debe eliminarse.

## Calidad del código

`npm run lint` analiza todos los archivos JS/JSX con Babel y bloquea `debugger` y llamadas directas a `eval`; todavía no reemplaza un ESLint completo. `npm test` ejecuta las pruebas de datos, persistencia, respaldos, temas e IPC. `npm run check` revisa la sintaxis y exporta la versión web. `npm run smoke:linux` recorre la app en Electron bajo `xvfb-run`.

## Licencia

La licencia depende de la versión. Vale la que acompañaba a cada versión cuando se publicó; un cambio posterior no la retira.

| Versiones | Licencia | Usar | Modificar y redistribuir | Condiciones |
| --- | --- | --- | --- | --- |
| **1.7.0 en adelante** (actual) | [Propietaria, todos los derechos reservados](LICENSE) | Sí, las versiones oficiales | No, salvo permiso por escrito | El código se puede leer. No se puede vender ni reutilizar. |
| **1.6.0** | [GNU GPL v3 o posterior](https://github.com/DammerungEthan/study_on/blob/v1.6.0/LICENSE) (`GPL-3.0-or-later`) | Sí | Sí | Lo que se distribuya sigue bajo GPL y con su código fuente. |
| **0.9.0 a 1.5.0** | [MIT](https://github.com/DammerungEthan/study_on/blob/v1.5.0/LICENSE) | Sí | Sí | Conservar el aviso de copyright y la licencia. |

Copyright © 2026 DammerungEthan.

- Los términos de servicio de GitHub permiten ver y bifurcar (*fork*) los repositorios públicos dentro de GitHub; eso no concede los derechos que la licencia reserva.
- Al enviar código o traducciones a este repositorio autorizas al titular a usarlos, modificarlos y distribuirlos como parte de Study On.
- Los apuntes, tarjetas y demás datos que crees con la app son tuyos.

### Componentes de terceros

Cada uno conserva su propia licencia, sea cual sea la versión de Study On.

| Componente | Licencia |
| --- | --- |
| Electron (incluye Chromium y Node.js, con sus avisos dentro del AppImage) | MIT y las propias de cada parte |
| React, React DOM, React Native, React Native Web, React Native SVG, Safe Area Context | MIT |
| Expo, Expo Metro Runtime, Expo Status Bar, AsyncStorage | MIT |
| KaTeX (sus fuentes, SIL OFL 1.1) | MIT |
| Iconos Lucide | ISC |
| [date-holidays](https://github.com/commenthol/date-holidays): festivos por país | Código ISC; datos [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| Babel y electron-builder (solo para desarrollo) | MIT |
