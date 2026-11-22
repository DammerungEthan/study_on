# Diagnóstico de **Study On**

**Fecha:** 21 de noviembre de 2026
**Alcance:** revisión estática de todo el proyecto (`App.js`, `src/`, `electron/`, configuración Expo/Electron, dependencias y estado de Git). No se ejecutó la app de forma interactiva ni se modificó ningún archivo de código.

**Estado general:** el proyecto compila a nivel de sintaxis (11 archivos JS/JSX válidos), las dependencias están instaladas y existen `dist/` (2,8 MB) y `release/` (693 MB). La app es ambiciosa y está bien orientada a producto, pero tiene riesgos serios de **integridad de datos**, una **brecha entre lo que promete el README y lo que funciona en móvil**, y varios bugs concretos de fechas, exportación y borrado.

**Estado de Git:** hay cambios sin commitear en `src/componentes/EditorNotas.js` (se eliminó el fallback nativo y se rompió la exportación PDF). Están sin trackear: `electron/preload.js`, `EditorNotas.js.bak`, `re` y `sys`.

---

## 1. Cómo funciona

### 1.1 Arquitectura

- **Expo + React Native + React Native Web**, sin backend. Todo se guarda localmente.
- `App.js` solo reexporta `src/pantallas/Inicio.js`.
- `Inicio.js` es el cerebro: un único componente de **1.431 líneas** que contiene todo el estado (`datos`), las acciones, los cálculos derivados y la distribución visual.
- Los componentes de `src/componentes/` son presentacionales: reciben props y no tienen estado global propio.
- No hay router, Context, Redux ni Zustand. La “navegación” es un estado local (`asignaturaAbierta`) y modales.
- **Persistencia:** `AsyncStorage` con la clave `study-on-local-v2`, con fallback de lectura a `study-on-local-v1`. En web se apoya en `localStorage`.
- **Escritorio:** Electron sirve `dist/` mediante el protocolo propio `study-on://app/`.

### 1.2 Modelo de datos

```js
datos = {
  proyectos: [{
    id, nombre, descripcion, color, asignaturaId,
    bloques: [{
      id, titulo, fecha, dias, horaInicio, horaFin,
      subtareas: [{ id, texto, minutos, hecha }]
    }]
  }],
  tareas: [{ id, texto, fecha, minutos, hecha, asignaturaId }],
  registros: [{
    id, fecha, segundos, minutos,
    proyectoId, bloqueId, subtareaId, tareaId, asignaturaId
  }],
  semestres: [{
    id, nombre,
    asignaturas: [{
      id, nombre, ordenArbol,
      notas: [{ id, titulo, contenido, formato, colorHoja, colorTexto, carpetaId, creadoEn }],
      carpetas: [{ id, nombre, creadoEn }]
    }]
  }],
  semestreActivoId,
  eventosSemana: [{ id, titulo, fecha, horaInicio, horaFin }],
  tema,
  arrastrarHabilitado
}
```

Puntos clave:

- Los **bloques viven dentro de cada proyecto**, no en una lista global.
- Los **registros** son la fuente de verdad de las estadísticas; guardan segundos reales.
- El **temporizador** es estado efímero (`temporizador`), no se persiste.
- Los **eventos semanales** son independientes del timeline anual.
- Las **notas** viven dentro de cada asignatura, con carpetas y orden manual.

### 1.3 Flujo de arranque

1. `Inicio` arranca con `datos = inicial` y `dia = ayer` (`diaInicial()`).
2. Un `useEffect` lee AsyncStorage, migra datos de v1, normaliza semestres/proyectos y hace `setDatos`.
3. Otro `useEffect` serializa **todo** `datos` y lo escribe en AsyncStorage tras cada cambio, encadenando escrituras en `colaGuardado`.
4. En cada render se recalculan estadísticas, racha, tiempo por asignatura, proyecto actual/siguiente, tarea siguiente, etc.
5. Se renderiza el tablero principal o la vista de una asignatura.

### 1.4 Flujos principales

**Timeline anual**
- 366 columnas de 24 px, una fila por proyecto.
- Cada bloque se posiciona con `diaDelAnio(fecha) * 24` y su ancho es `dias * 24`.
- Clic en un bloque abre el detalle; arrastrar/redimensionar solo si `arrastrarHabilitado` está activo.
- Es granular por día, no por hora.

**Vista semanal**
- Rejilla de 6:00 a 23:00, 52 px por hora.
- Los eventos se posicionan por hora, se arrastran para cambiar día/hora y se redimensionan.
- Es independiente del timeline anual.

**Temporizador**
- Modo cronómetro o cuenta atrás.
- Guarda `inicioTramo` y `tiempoAcumuladoMs`; un `setInterval` actualiza `ahora` cada segundo.
- Al parar, crea un registro; la cuenta atrás se autoguarda al llegar a 0.
- Puede apuntar a proyecto, bloque, tarea o subtarea.

**Tareas**
- Se muestran las del día seleccionado.
- Se pueden completar, editar, borrar y lanzar un temporizador con minutos estimados.

**Semestres y asignaturas**
- Panel con animación tipo diapositiva.
- Crear semestre, añadir/renombrar/eliminar asignaturas.
- Abrir una asignatura muestra un árbol de notas y carpetas con arrastre para reordenar.

**Apuntes**
- Editor `contentEditable` con barra de herramientas.
- Fórmulas con KaTeX, imágenes comprimidas a base64, tablas, enlaces y saltos de página.
- 9 colores de hoja.
- Exportación a TXT, Markdown y PDF (vía diálogo de impresión).

**Temas**
- 12 paletas, aplicadas con estilos inline.
- Ajuste de `StatusBar` y CSS global de scrollbars en web.

**Electron**
- Protocolo `study-on://` con MIME types y protección contra path traversal.
- Ventana con `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`.
- Watcher de desarrollo que ejecuta `expo export` al cambiar archivos.

---

## 2. Para qué sirve cada archivo

| Archivo | Líneas | Responsabilidad | Observaciones |
|---|---:|---|---|
| `App.js` | 2 | Punto de entrada Expo | Solo reexporta `Inicio`. |
| `src/pantallas/Inicio.js` | 1.431 | Estado global, acciones, cálculos, layout y modales | Monolito principal. Aquí están casi todos los bugs de lógica. |
| `src/componentes/ElementosBase.js` | 138 | Animaciones, botones, etiquetas, checkbox | Reutilizable y correcto. |
| `src/componentes/Calendario.js` | 53 | Calendario mensual compacto | Marca días con bloques solo en la fecha de inicio. |
| `src/componentes/BloquesArrastrables.js` | 304 | Bloques del timeline anual y eventos semanales arrastrables | Usa mouse events en web y PanResponder en nativo. |
| `src/componentes/Editores.js` | 350 | Formularios de proyecto, bloque, evento, tarea y detalle | Validación de fechas inexistente. |
| `src/componentes/EditorNotas.js` | 590 | Editor enriquecido de apuntes, fórmulas, imágenes y exportación | Usa DOM directamente; roto en nativo. Export PDF defectuoso. |
| `src/componentes/Semestres.js` | 148 | Panel de semestres y asignaturas | Borra asignaturas sin confirmación. |
| `src/componentes/Temporizador.js` | 151 | Panel del cronómetro y selector de minutos | `ConfigurarTemporizador` es inalcanzable. |
| `src/datos/constantes.js` | 212 | Paletas, valores iniciales, fechas, formato e IDs | `diasEntre` no se usa. |
| `src/datos/estadisticas.js` | 14 | Cálculo de racha | Correcto en lo básico. |
| `electron/main.js` | 158 | Ventana, protocolo local, watcher | Buena seguridad; no registra IPC. |
| `electron/preload.js` | 21 | Puente para guardar archivos | **No está conectado**: no se declara en `webPreferences` ni hay `ipcMain`. |
| `scripts/desarrollo-linux.sh` | 8 | Build + Electron con watcher | Correcto para Linux. |
| `app.json` | 12 | Identidad Expo | Sin icono; `lang="en"` en el HTML exportado. |
| `package.json` | — | Dependencias y scripts | Sin `test`, `lint` ni `typecheck`. |
| `EditorNotas.js.bak`, `re`, `sys` | — | Restos | `.bak` es copia; `re` y `sys` son PostScript de ImageMagick de 6,3 MB cada uno. No los usa la app. |

---

## 3. Qué hace bien

1. **Visión de producto clara:** semestres → asignaturas → apuntes; proyectos → bloques → subtareas; tareas y registros de tiempo. El modelo mental es coherente.
2. **Diseño visual cuidado:** 12 paletas, iconografía consistente, animaciones suaves, modo compacto para ventanas estrechas y scrollbars adaptadas.
3. **Local-first de verdad:** no hay cuentas, servidores ni red; funciona offline.
4. **Estadísticas basadas en tiempo real registrado**, no en tiempo planificado: mapa de calor, racha, tiempo por año/mes/semana/día y por asignatura.
5. **Temporizador completo:** cronómetro, cuenta atrás, pausa, reanudación, parada y autoguardado al terminar.
6. **Timeline ambicioso:** vista anual por proyecto, bloques de varios días, arrastre y redimensionado con interruptor explícito.
7. **Editor de apuntes muy completo:** texto enriquecido, fórmulas KaTeX, imágenes, tablas, enlaces, saltos de página y exportación.
8. **Electron con buenas bases de seguridad:** `contextIsolation`, `sandbox`, `nodeIntegration: false`, denegación de ventanas nuevas y protocolo local con control de traversal.
9. **Pipeline de escritorio resuelto:** `expo export` + Electron + watcher + AppImage.
10. **Cola de guardado ordenada:** evita que una escritura antigua pise a una nueva.
11. **Migración v1 → v2** y normalización defensiva de estructuras guardadas.
12. **Error boundary** en el editor de notas, con mensaje y botón de reintento.
13. **Accesibilidad incipiente:** varios `accessibilityRole` y `accessibilityLabel` en controles importantes.
14. **Código en español**, con nombres descriptivos y comentarios; fácil de modificar para el autor.

---

## 4. Qué puede mejorar

### Datos y seguridad
- El autoguardado es frágil: se serializa todo el estado en cada pulsación y se guardan imágenes base64 dentro del JSON.
- Los errores de lectura/escritura se silencian; no hay aviso ni copia de seguridad automática.
- No hay backup/exportación global ni historial de versiones.
- No se pueden editar ni borrar registros de sesiones ya guardados.
- El HTML de las notas se inyecta con `innerHTML`; si algún día se importan datos de terceros, hay riesgo de XSS local.

### Rendimiento
- `Inicio.js` se re-renderiza completo cada segundo mientras el temporizador corre.
- `StyleSheet.create` se ejecuta en cada render.
- `JSON.stringify(datos)` recorre notas e imágenes en cada cambio.
- `calcularRacha` y varios filtros se recalculan en cada render sin `useMemo`.
- `document.querySelectorAll('*')` al abrir una fórmula puede ser costoso.

### UX
- Muchas acciones destructivas no piden confirmación (asignatura, nota, tarea).
- El borrado de proyecto no funciona en escritorio/web.
- No hay validación de fechas: un texto inválido hace desaparecer bloques/eventos.
- La app abre en **ayer**, y las tareas/bloques nuevos se crean para ayer.
- La vista semanal empieza en lunes, pero la gráfica semanal empieza en domingo.
- El timeline no se desplaza al día seleccionado en el calendario.
- La navegación de meses puede saltarse un mes si el día actual no existe en el mes destino.
- No hay notificación al terminar una cuenta atrás; solo se guarda.
- El temporizador no se persiste: cerrar la app pierde la sesión en curso.
- `ConfigurarTemporizador` existe pero no se puede abrir.
- Las horas de los bloques (`horaInicio`/`horaFin`) se piden en el editor pero no se usan en ninguna vista.

### Arquitectura y mantenibilidad
- `Inicio.js` concentra demasiada responsabilidad.
- Estilos inline masivos y repetidos.
- No hay tests, lint, typecheck ni CI.
- `document.execCommand` está obsoleto, aunque sigue funcionando en Chromium.
- El editor de notas y el árbol de arrastre son web-only, pero el README promete móvil.
- `electron/preload.js` es código muerto.
- Hay archivos basura (`re`, `sys`, `.bak`) y un `release/` de 693 MB.

---

## 5. Los 10 errores más importantes y cómo corregirlos

### 1. Un fallo al cargar puede borrar todos los datos

**Dónde:** `src/pantallas/Inicio.js:129-171` y `:172-182`.

**Qué pasa:** si `AsyncStorage.getItem` devuelve datos corruptos, o `JSON.parse`/la normalización lanzan una excepción, el `catch {}` la silencia. La app arranca con `datos = inicial` y, como `cargando` pasa a `false`, el efecto de persistencia guarda ese estado vacío encima de los datos reales.

**Por qué es grave:** es una pérdida total de proyectos, bloques, tareas, registros y apuntes, sin aviso.

**Cómo corregirlo:**

```js
const [errorCarga, setErrorCarga] = useState(null);

useEffect(() => {
  (async () => {
    let raw = null;
    try {
      raw = await AsyncStorage.getItem(CLAVE_ALMACENAMIENTO);
    } catch {
      setErrorCarga('No se pudo leer el almacenamiento local.');
      setCargando(false);
      return;
    }

    if (!raw) {
      setCargando(false);
      return;
    }

    try {
      const saved = JSON.parse(raw);
      setDatos(normalizar(saved)); // valida arrays y tipos
    } catch (e) {
      await AsyncStorage.setItem(
        `${CLAVE_ALMACENAMIENTO}-corrupt-${Date.now()}`,
        raw
      );
      setErrorCarga('Los datos no se pudieron leer. Se guardó una copia de seguridad.');
    } finally {
      setCargando(false);
    }
  })();
}, []);

useEffect(() => {
  if (cargando || errorCarga) return; // no sobrescribir si falló la carga
  // ...
}, [datos, cargando, errorCarga]);
```

Además, conviene añadir un campo `version` al JSON y migraciones explícitas.

---

### 2. Autoguardado total en cada pulsación: cuota, lentitud y pérdida silenciosa

**Dónde:** `Inicio.js:172-182`, `EditorNotas.js:206-234` y `:576`.

**Qué pasa:** cada cambio en `datos` ejecuta `JSON.stringify(datos)` y `AsyncStorage.setItem`. El editor de notas llama a `onChange` en cada `onInput`, así que escribir una frase serializa todo el estado. Las imágenes se convierten a base64 JPEG y se guardan dentro del HTML de la nota, dentro del mismo JSON.

**Consecuencias:**
- En web, `localStorage` suele tener un límite de 5–10 MB. Unas pocas imágenes lo llenan.
- Si `setItem` falla, la cola lo silencia y no hay aviso; si no hay más cambios, puede quedar una promesa rechazada sin manejar.
- La app se vuelve lenta con muchas notas o imágenes.

**Cómo corregirlo:**
- Debounce del guardado (400–800 ms) y guardar también en `onBlur`.
- Separar notas del estado principal o guardarlas en IndexedDB.
- Guardar imágenes como archivos/Blob y referenciarlas, no como base64 dentro del JSON.
- Capturar errores y mostrar un aviso persistente:

```js
const guardar = useMemo(
  () => debounce(snapshot =>
    AsyncStorage.setItem(CLAVE_ALMACENAMIENTO, snapshot)
      .catch(e => setErrorGuardado(`No se pudo guardar: ${e.message}`)),
    600
  ),
  []
);
```

---

### 3. El editor de notas ya no funciona en móvil/nativo

**Dónde:** `src/componentes/EditorNotas.js:1-5` y el render a partir de `:549`. El `git diff` muestra que se eliminó el bloque:

```js
if (Platform.OS !== 'web') {
  return <TextInput ... />;
}
```

**Qué pasa:** ahora el componente renderiza siempre `<div contentEditable>`, `<input type="color">`, `<input type="range">`, `position: 'fixed'`, `dangerouslySetInnerHTML` y `katex/dist/katex.min.css`. Eso es DOM puro y no existe en React Native nativo. En Android/iOS fallará al abrir una nota.

**Cómo corregirlo:**
- Restaurar el fallback nativo con `TextInput multiline`.
- O separar por plataforma:
  - `EditorNotas.web.js`: editor DOM + KaTeX CSS.
  - `EditorNotas.native.js`: editor simple.
- Si el objetivo real es solo escritorio/web, actualizar el README y `app.json` para no prometer móvil.

---

### 4. Borrado de proyecto inoperante en escritorio y borrados destructivos sin confirmación

**Dónde:** `Inicio.js:950`, `Semestres.js:122`, `Inicio.js:902`, `Inicio.js:1282-1286`.

**Qué pasa:**
- El borrado de proyecto usa `Alert.alert`. En `react-native-web`, `Alert.alert` es un **no-op** (verificado en `node_modules/react-native-web/dist/exports/Alert/index.js`: `static alert() {}`). En la versión de escritorio, pulsar la papelera no hace nada.
- Eliminar una asignatura borra sus notas y desvincula proyectos/tareas/registros **sin confirmación**.
- Eliminar una nota o una tarea también es inmediato.

**Cómo corregirlo:**
- Sustituir `Alert.alert` por un modal de confirmación propio, o usar:

```js
const confirmar = (titulo, mensaje, onOk) => {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensaje}`)) onOk();
  } else {
    Alert.alert(titulo, mensaje, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: onOk },
    ]);
  }
};
```

- Añadir confirmación a asignaturas, notas y tareas.
- Al borrar un proyecto, limpiar también referencias:

```js
const borrarProyecto = id => setDatos(prev => ({
  ...prev,
  proyectos: prev.proyectos.filter(p => p.id !== id),
  tareas: prev.tareas.map(t => t.proyectoId === id ? { ...t, proyectoId: null } : t),
  registros: prev.registros.map(r => r.proyectoId === id ? { ...r, proyectoId: null } : r),
}));
```

---

### 5. La exportación a PDF genera HTML inválido

**Dónde:** `EditorNotas.js:507-536`, especialmente `:512` y `:532`.

**Qué pasa:** dentro del `documento.write(\`...\`)` se escribió literalmente:

```html
titulo.replace(/</g, '&lt;').replace(/>/g, '&gt;')
```

No es una interpolación: queda como texto dentro del `<head>`. El `<title>` no se genera y el documento está mal formado. Además, en el `<h1>` solo se escapa `<`, no `&` ni `>`.

**Cómo corregirlo:**

```js
const tituloSeguro = String(titulo)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

documento.write(`
  <!doctype html>
  <html>
    <head>
      <meta charset="utf-8">
      <title>${tituloSeguro}</title>
      ...
    </head>
    <body>
      <h1>${tituloSeguro}</h1>
      ${html}
    </body>
  </html>
`);
```

Si se quiere un PDF real (no el diálogo de impresión), usar `webContents.printToPDF` en Electron a través de IPC.

---

### 6. Fechas sin validar: bloques y eventos que desaparecen

**Dónde:** `Inicio.js:415-431` (`guardarBloque`), `:465-500` (`guardarEventoSemanal`), `Editores.js:95` y `:165`, y `constantes.js:187-190` (`parseFecha`).

**Qué pasa:** las fechas se escriben a mano en campos de texto. No se valida el formato ni que la fecha exista. Si el usuario escribe `2026-13-40` o `abc`, se guarda igualmente. Después, `parseFecha` produce un `Invalid Date`, `fechaKey` produce `NaN-NaN-NaN`, `diaDelAnio` devuelve `NaN` y el bloque o evento queda invisible o mal posicionado.

**Cómo corregirlo:**

```js
const fechaValida = s => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseFecha(s);
  return !Number.isNaN(d.getTime()) && fechaKey(d) === s;
};
```

Y en `guardarBloque` / `guardarEventoSemanal`:

```js
if (!fechaValida(v.fecha)) {
  setErrorFormulario('Usa una fecha válida AAAA-MM-DD.');
  return;
}
if (!Number.isFinite(Number(v.dias)) || Number(v.dias) < 1) {
  setErrorFormulario('La duración debe ser un número de días mayor que 0.');
  return;
}
```

Mejor aún: usar un selector de fecha en lugar de texto libre.

---

### 7. El timeline se desfasa un día con el cambio de hora (DST)

**Dónde:** `Inicio.js:552` (`diaDelAnio`) y `:220-223` (`indiceDia`).

**Qué pasa:** se calcula el índice del día dividiendo la diferencia entre dos fechas locales por `86400000` y aplicando `Math.floor`. En zonas con horario de verano, esa diferencia no es un múltiplo exacto de 24 horas. En `Europe/Madrid`, por ejemplo:

```text
2026-03-30 -> 87  (debería ser 88)
2026-10-25 -> 296 (debería ser 297)
```

Resultado: durante medio año los bloques y las celdas del timeline se colocan un día antes de su fecha real, y el auto-scroll también se desvía.

**Cómo corregirlo:** calcular días de calendario con UTC:

```js
const diaDelAnio = (d, anio) => {
  const f = parseFecha(d);
  const inicio = Date.UTC(anio, 0, 1);
  const actual = Date.UTC(f.getFullYear(), f.getMonth(), f.getDate());
  return Math.round((actual - inicio) / 86400000);
};
```

Y usar la misma función para `indiceDia` en el efecto de scroll.

---

### 8. Al recargar se ignora el semestre activo

**Dónde:** `Inicio.js:164`.

**Qué pasa:**

```js
semestreActivoId: semestresGuardados.length
  ? semestresGuardados[semestresGuardados.length - 1].id
  : null
```

Siempre selecciona el último semestre, ignorando `saved.semestreActivoId`. Si el usuario trabaja en el primer semestre, al recargar vuelve al último.

**Cómo corregirlo:**

```js
const activoGuardado = semestresGuardados.find(
  s => s.id === saved.semestreActivoId
);

semestreActivoId:
  activoGuardado?.id ??
  semestresGuardados[semestresGuardados.length - 1]?.id ??
  null
```

---

### 9. Eventos semanales fuera de 06:00–23:00 desaparecen

**Dónde:** `Inicio.js:1108-1124`, especialmente `:1117`; el editor está en `Editores.js:104-111`.

**Qué pasa:** la rejilla semanal solo dibuja de 6:00 a 23:00 (17 horas). El editor acepta cualquier hora válida entre 00:00 y 23:59. Un evento a las 23:00, 23:30 o 05:00 se guarda, pero el render hace:

```js
if (top < 0 || top >= horasDia.length * 52) return null;
```

y el evento nunca se ve.

**Cómo corregirlo:** elegir una de estas opciones:
- Validar en `guardarEventoSemanal` que el evento esté dentro de 06:00–23:00 y avisar.
- Ampliar la rejilla a 24 horas (`horasDia = 0..23`) y hacer scroll inicial a las 6:00.
- Calcular el rango visible a partir del evento mínimo/máximo.

Además, si `horaFin <= horaInicio`, el código actual reinicia silenciosamente a 09:00–10:00. Es mejor mostrar un error o ajustar la hora final.

---

### 10. “Asignatura que requiere más/menos atención” está invertido

**Dónde:** `Inicio.js:323-325` y `:608`.

**Qué pasa:**

```js
const asignaturasOrdenadas = ...sort((a, b) => b.segundos - a.segundos); // descendente
const asignaturaMasAtencion =
  [...asignaturasOrdenadas].sort((a, b) => a.segundos - b.segundos)[0]; // el que menos
const asignaturaMenosAtencion = asignaturasOrdenadas[0]; // el que más
```

Las dos tarjetas muestran lo contrario de lo que dicen.

**Cómo corregirlo:**

```js
const conTiempo = asignaturasOrdenadas.filter(a => a.segundos > 0);
const asignaturaMasAtencion = conTiempo[0] || null;          // más tiempo
const asignaturaMenosAtencion = conTiempo[conTiempo.length - 1] || null; // menos tiempo
```

---

## 6. Otros hallazgos importantes

| Hallazgo | Dónde | Impacto | Recomendación |
|---|---|---|---|
| `preload.js` no está conectado | `electron/main.js`, `preload.js` | El puente `showSaveDialog`/`saveFile` nunca funciona; no hay `ipcMain`. | Declarar `preload` en `webPreferences` y registrar handlers, o eliminar el archivo. |
| El temporizador no se persiste | `Inicio.js:63` | Cerrar la app pierde la sesión en curso. | Guardar `temporizador` en AsyncStorage y restaurarlo al arrancar. |
| `ConfigurarTemporizador` es inalcanzable | `Inicio.js:1363` | Hay un modal completo que ningún botón abre. | Añadir un botón que haga `setModal('temporizador')` o eliminarlo. |
| Las horas de los bloques no se usan | `Editores.js:179-186` | Se piden horas que no afectan al timeline ni al “proyecto actual”. | Eliminarlas o usarlas para posicionar bloques por hora. |
| La app abre en ayer | `constantes.js:177-181` | Tareas y bloques nuevos se crean para ayer. | Abrir en hoy y dejar “ayer” solo para el timeline si se desea. |
| Gráfica semanal empieza en domingo | `Inicio.js:628-629` | Inconsistente con la vista semanal, que empieza en lunes. | Usar `lunesDeSemana` también en la gráfica. |
| El timeline no se desplaza al día seleccionado | `Inicio.js:219-229` | El efecto solo depende de `anioTimeline`, no de `dia`. | Añadir `dia` a las dependencias y usar `diaDelAnio` corregido. |
| Navegación de meses puede saltar meses | `Inicio.js:977-984` | `setMonth` sobre un día 31 puede saltar al mes siguiente. | Usar `new Date(y, m ± 1, 1)`. |
| Texto duplicado al renombrar asignatura | `Semestres.js:122` | Se muestra el texto y el input a la vez. | Ocultar el `<Text>` cuando `editandoId === asignatura.id`. |
| Editar un bloque desde el detalle guarda una copia del proyecto | `Inicio.js:1424-1426`, `:415-431` | El bloque persiste un campo `proyecto` con todos sus bloques; infla el JSON. | Extraer `const { proyecto, ...bloque } = seleccion` y guardar solo campos del bloque. |
| Borrar un proyecto deja registros huérfanos | `Inicio.js:950-956` | Las estadísticas pierden la atribución del proyecto. | Poner `proyectoId: null` en tareas/registros o borrarlos con confirmación. |
| No hay backup/exportación global | — | Si se corrompe el almacenamiento, no hay recuperación. | Añadir “Exportar datos”/“Importar datos” en JSON. |
| No se pueden editar/borrar registros | — | Un error de temporizador es permanente. | Añadir historial de sesiones con edición/borrado. |
| Sin tests, lint ni typecheck | `package.json` | Los bugs anteriores no se detectan automáticamente. | Añadir ESLint, Jest/Testing Library y un script `check`. |
| `document.execCommand` obsoleto | `EditorNotas.js` | Funciona en Chromium, pero es frágil a futuro. | Migrar a una librería de editor o a `contentEditable` con `Selection`/`Range`. |
| HTML de notas sin sanitizar | `EditorNotas.js:95`, `:576` | Riesgo de XSS local si se importan datos externos. | Sanitizar con DOMPurify o similar. |
| Sin CSP en Electron | `electron/main.js` | Menos defensa ante inyección. | Añadir `Content-Security-Policy` al HTML servido. |
| Accesibilidad incompleta | Varios componentes | Muchos iconos sin `accessibilityLabel`. | Revisar botones de icono y añadir roles/etiquetas. |
| `Inicio.js` monolítico | 1.431 líneas | Difícil de mantener y testear. | Extraer hooks (`useDatos`, `useTemporizador`, `useArbolNotas`) y subpantallas. |
| `StyleSheet.create` en cada render | `Inicio.js:93` | Trabajo innecesario. | Mover a `useMemo` o a un módulo de estilos por tema. |
| Archivos basura | `re`, `sys`, `.bak` | Ruido y 12,7 MB extra. | Borrarlos y añadirlos a `.gitignore` si se regeneran. |
| `release/` de 693 MB | `release/` | Ocupa espacio; no es un error de código. | Limpiar artefactos antiguos. |
| `diasEntre` y `pantalla` no se usan | `constantes.js:192`, `:208` | Código muerto. | Eliminar o usar. |

---

## 7. Prioridades recomendadas

### Ahora (crítico, poco esfuerzo)
1. **Proteger la carga** para que un JSON corrupto no borre los datos (error #1).
2. **Sustituir `Alert.alert`** por confirmación multiplataforma y añadir confirmación a asignaturas/notas/tareas (error #4).
3. **Validar fechas y duración** antes de guardar (error #6).
4. **Arreglar el HTML del PDF** (error #5).
5. **Corregir el semestre activo** (error #8).
6. **Invertir las tarjetas de atención** (error #10).

### Esta semana
7. **Debounce y separación del guardado**, y manejo visible de errores de cuota (error #2).
8. **Restaurar el fallback nativo** del editor o declarar el proyecto como web/escritorio (error #3).
9. **Corregir DST** en `diaDelAnio` e `indiceDia` (error #7).
10. **Resolver el rango horario** de la vista semanal (error #9).
11. **Persistir el temporizador** y limpiar el estado al borrar proyectos.
12. **Conectar o eliminar** `preload.js` y el IPC de Electron.

### Después
- Refactorizar `Inicio.js` en hooks y componentes.
- Añadir tests de fechas, persistencia y cálculos de estadísticas.
- Añadir backup/exportación global y edición de registros.
- Mejorar accesibilidad y CSP.
- Revisar el alcance real (web/escritorio vs móvil) y actualizar README/app.json.

---

**Nota:** este informe es el resultado de una revisión estática. No se modificó ningún archivo de código.
