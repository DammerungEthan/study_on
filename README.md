# Study On

Aplicación móvil de estudio hecha con React Native y Expo. El inicio concentra las funciones principales en una sola pantalla desplazable, con navegación y textos en español.

## Iniciar

```bash
npm install
npx expo start
```

Usa Expo Go para abrirla en un móvil. Para la versión web, ejecuta `npx expo start --web`.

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
