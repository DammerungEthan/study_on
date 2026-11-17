# Study On

Aplicación para organizar proyectos, bloques de estudio y tareas. Está hecha con React Native y Expo; los textos y la estructura de código están en español para facilitar su edición.

## Iniciar

```bash
npm install
npx expo start
```

Usa Expo Go para abrirla en un móvil. Para abrir la versión web, ejecuta `npx expo start --web`.

## Funciones

- Inicio con estadísticas compactas y el timeline anual en la columna principal.
- Timeline con los días del año en horizontal y proyectos en filas. Los bloques abarcan uno o varios días.
- Casilla para habilitar el movimiento de bloques con mouse o dedo, disponible en Ajustes y en las opciones de cada bloque.
- Calendario mensual, tareas con tiempos estimados y subtareas en los bloques.
- Cronómetro ascendente y temporizador regresivo, con pausa, reanudación y parada.
- Temporizador individual para cada subtarea; el tiempo se asigna al proyecto y bloque correspondiente.
- Estadísticas y mapa de calor basados en los segundos realmente registrados al terminar un temporizador.
- Doce temas de color y guardado automático local con AsyncStorage.
- Se migran los datos locales de la versión anterior al abrir esta versión.

## Estructura

- `App.js`: pantallas, navegación, almacenamiento local, timeline y temporizadores.
- `app.json`: identidad de la app Study On.
- `package.json`: dependencias y comandos de Expo.
