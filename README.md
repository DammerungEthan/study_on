# Study On

Aplicación de estudio hecha con React Native, Expo y React Native Web. La versión de escritorio para Linux es la plataforma completa y recomendada. La versión móvil puede abrir el tablero y usar sus controles nativos, pero el editor enriquecido de apuntes (contentEditable/DOM) y el reordenamiento manual del árbol de notas son funciones exclusivas de web/escritorio.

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

La ventana puede reducirse hasta 760×560 px. En Linux, usa `Ctrl+Tab` para avanzar entre Inicio, Calendario, Universidad y Proyectos; `Ctrl+Mayús+Tab` retrocede y ambos recorren las pestañas circularmente. `Ctrl+,` abre Configuración en una ventana independiente y `Esc` cierra primero el diálogo o panel activo. Los atajos de navegación no se ejecutan mientras escribes en un campo o en los apuntes.

El perfil local de Chromium (incluido IndexedDB) se encuentra en la ruta que Electron devuelve con `app.getPath('userData')`; normalmente es `$XDG_CONFIG_HOME/Study On` o `~/.config/Study On`. En Linux, Study On restringe esa carpeta a permisos `0700`; token y configuración usan `0600`. Los datos locales no están cifrados. Los respaldos JSON y los PDF exportados pueden contener información personal; guárdalos en una ubicación privada. El HTML temporal de los PDF se crea dentro del perfil privado y se elimina tras la exportación.

Para abrir la versión web exportada dentro de Electron, ejecuta `npm run desktop:linux`.

Para crear un ejecutable portátil `AppImage`:

```bash
npm run build:linux
```

El archivo se genera en `release/` con el nombre `study-on-<versión>-x64.AppImage` para equipos x86 de 64 bits. Se puede abrir desde el administrador de archivos o ejecutar, por ejemplo, con `./study-on-1.0.0-x64.AppImage`. Electron Builder puede necesitar descargar componentes durante el primer empaquetado, así que la build requiere conexión a internet.

El paquete incluye el icono de Study On y metadatos de categoría educativa. La compatibilidad del AppImage depende de la distribución y del soporte de FUSE del sistema; si no abre desde el administrador de archivos, prueba `chmod +x study-on-<versión>-x64.AppImage` y ejecútalo desde una terminal para ver el error concreto.

## Funciones

- Una pantalla principal con estadísticas por año, mes, semana y día; proyectos y tareas siguientes; calendario, timeline y mapa de calor.
- Cuatro áreas: Inicio, Calendario, Universidad y Proyectos, con navegación en el panel lateral.
- Semestres con asignaturas editables, navegación tipo diapositiva y registro de tiempo por materia.
- El timeline se abre en el día actual; muestra los días numerados y los meses, con desplazamiento horizontal al día seleccionado.
- Bloques de uno o varios días, con opción para habilitar su arrastre.
- Semana de lunes a domingo: agenda legible en ventanas estrechas y opción de cuadrícula interactiva para arrastrar eventos.
- Cronómetro y temporizador regresivo con pausa, reanudación y parada.
- Temporizadores individuales en tareas y subtareas.
- Proyectos universitarios asociados a asignaturas, con sus bloques, sesiones y notas independientes.
- Apuntes enriquecidos con fórmulas, tablas e imágenes; las tablas se limitan a 120 celdas. Mapas mentales guardados en notas anteriores se conservan en modo de solo lectura.
- Nota breve de reanudación por actividad, conservada al pausar o cerrar una sesión.
- Estadísticas y mapa de calor basados en el tiempo realmente registrado.
- Métricas superiores configurables, comparación semanal entre lo planificado y lo estudiado, y meta semanal opcional.
- Dieciocho paletas de color, incluidas dos combinaciones mixtas de tonos claros y oscuros, barras de desplazamiento adaptadas al tema activo y guardado local automático con IndexedDB/AsyncStorage.
- Estudio activo admite tarjetas con fórmulas KaTeX (`$…$`, `\(…\)`, `$$…$$` y `\[…\]`) e imágenes PNG/JPEG/GIF/WebP (hasta 4 por cara, 2 MB por imagen y 8 MB por tarjeta). Importa CSV/TXT y mazos `.apkg` con vista previa; la importación Anki conserva pregunta/respuesta compatibles, etiquetas como tema y hasta 4 imágenes por cara. El parser está aislado, no ejecuta contenido y limita el archivo a 75 MB y el mazo a 5.000 tarjetas. Historial, programación y notas incrustadas del formato Anki no se importan. Los datos siguen sujetos al límite de 50 MB del respaldo JSON.
- La pestaña inicial y las preferencias de apariencia se aplican en la ventana principal y en las ventanas independientes de Configuración y Estudio activo. Los bordes nativos exteriores dependen del gestor de ventanas de Linux.
- Exportación/importación de un JSON portátil con notas e imágenes; el límite es 50 MB y se estima antes de convertir medios a Data URL. El archivo no está cifrado.
- Respaldo automático opcional de proyectos, calendario, tareas, sesiones y apuntes en el repositorio privado separado `DammerungEthan/study-on-data`.
- Migración de los datos locales de la versión anterior.

## Sincronización con GitHub

Desde **Configuración y temas** en el panel lateral, o con `Ctrl+,`, abre la ventana independiente de Configuración y selecciona **Sincronización**. La app escribe un único respaldo JSON en el repositorio privado separado `DammerungEthan/study-on-data`, en su rama predeterminada. La sincronización automática está activada por defecto y puede pausarse desde esa tarjeta. También se puede subir manualmente o restaurar el respaldo remoto, que reemplaza los datos locales tras confirmación.

Para conectar la cuenta, crea un token personal **fine-grained** limitado al repositorio `study-on-data` y concede únicamente el permiso de repositorio **Contents: Read and write**. Pégalo en la tarjeta de configuración. Study On valida que el repositorio sea privado y almacena el token mediante Electron `safeStorage`; en Linux se requiere GNOME Keyring, KWallet o Secret Service disponible. El token no se guarda en los datos de la app ni se sube al repositorio.

Cada actualización aceptada crea un commit en el historial Git del repositorio. Si GitHub contiene una versión distinta de la última sincronizada por este equipo, Study On pausa la subida automática y ofrece restaurar esa copia o confirmar el reemplazo remoto. El repositorio privado restringe el acceso en GitHub, pero el archivo de respaldo no está cifrado y las versiones anteriores siguen en el historial del repositorio.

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

`npm run lint` analiza todos los archivos JS/JSX con Babel y bloquea `debugger` y llamadas directas a `eval`; todavía no reemplaza un ESLint completo. `npm test` cubre fechas civiles, normalización, tiempo real del cronómetro, exportación Markdown, centrado del timeline y ancho adaptable de las métricas universitarias. `npm run check` ejecuta lint y una exportación web de Expo. El workflow de GitHub Actions ejecuta check y tests en cada push y pull request. Las pruebas de interacción Electron y los flujos de restauración/sincronización siguen pendientes.
