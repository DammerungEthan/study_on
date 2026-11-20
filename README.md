# Study On

Aplicación de estudio hecha con React Native y Expo, preparada para ejecutarse como programa de escritorio en Linux y como app móvil/web. La versión Linux abre una ventana propia con almacenamiento local persistente y no necesita conexión después de instalarse.

## Iniciar

```bash
npm install
npx expo start
```

Usa Expo Go para abrirla en un móvil. Para desarrollo web, ejecuta `npx expo start --web`.

## Programa de escritorio para Linux

Instala las dependencias con `npm install`. Para editar la app mientras la usas como programa de escritorio, ejecuta:

```bash
npm run dev:linux
```

Se abrirá una ventana de Study On. Al editar archivos en `App.js` o `src/`, Expo recompilará la app y la ventana se recargará automáticamente. La terminal muestra los errores de compilación.

Para abrir la versión web exportada dentro de Electron, ejecuta `npm run desktop:linux`.

Para crear un ejecutable portátil `AppImage`:

```bash
npm run build:linux
```

El archivo se genera en `release/`. Se puede abrir desde el administrador de archivos o ejecutar con `./study-on-1.0.0-x86_64.AppImage`.

## Funciones

- Una pantalla principal con estadísticas por año, mes, semana y día; proyectos y tareas siguientes; calendario, timeline y mapa de calor.
- Semestres con asignaturas editables, navegación tipo diapositiva y registro de tiempo por materia.
- El timeline se abre en el día anterior al actual; muestra los días numerados y los meses, con desplazamiento horizontal al día seleccionado.
- Bloques de uno o varios días, con opción para habilitar su arrastre.
- Cronómetro y temporizador regresivo con pausa, reanudación y parada.
- Temporizadores individuales en tareas y subtareas.
- Estadísticas y mapa de calor basados en el tiempo realmente registrado.
- Doce paletas de color, barras de desplazamiento adaptadas al tema activo y guardado local automático con AsyncStorage.
- Migración de los datos locales de la versión anterior.

## Estructura del código

- `App.js`: punto de entrada que carga la pantalla principal.
- `src/pantallas/Inicio.js`: estado, acciones y distribución de la pantalla.
- `src/componentes/`: controles, editores, calendario, temporizadores, bloques arrastrables y panel de semestres y asignaturas.
- `src/datos/constantes.js`: temas, valores iniciales y funciones de fecha y tiempo.
- `src/datos/estadisticas.js`: cálculos de racha y estadísticas.
- `app.json`: identidad y configuración de Expo.
- `package.json`: dependencias y comandos de desarrollo.
- `electron/main.js`: ventana de escritorio Linux y protocolo local persistente para la app empaquetada.
