# Study On — diagnóstico técnico integral

**Actualizado:** 3 de diciembre de 2026.

**Alcance:** revisión estática del árbol de trabajo, arquitectura, documentación, scripts/CI y resultados de `npm run check` y `npm test`. Describe el workspace actual; contiene modificaciones locales sin confirmar y no se afirma que coincida con el último commit remoto. No se verificó visualmente Electron ni una build AppImage completa.

## Resumen ejecutivo

Study On es un gestor de estudio local construido con React 19, React Native 0.79, Expo SDK 53 y React Native Web. Electron ofrece la versión de escritorio Linux completa. El alcance funcional es amplio: calendario/timeline, Universidad, proyectos y tareas, sesiones/temporizadores, estadísticas, apuntes enriquecidos, persistencia local y sincronización opcional con GitHub.

La base tiene buenas defensas en varias áreas: fechas civiles, normalización, saneamiento de HTML, recuperación entre almacenes, cierre coordinado, validación de importaciones, persistencia por lotes de cuerpos de nota, token protegido por safeStorage y puente IPC restringido. La suite vigente contiene 17 archivos de prueba y pasó completa en esta revisión. `npm run check` también pasó: AST/lint propio y exportación web.

El riesgo principal no es ausencia total de protecciones, sino que módulos y flujos críticos todavía están probados por partes. Faltan pruebas de interfaz y contratos reales en Chromium/Electron para almacenamiento, cierre, exportación/restauración con medios y sincronización remota. El build AppImage no se verificó satisfactoriamente en la revisión anterior: Expo exportó, pero Electron Builder falló al resolver GitHub (`EAI_AGAIN`).

## Verificación actual

- `npm run check`: **pasó**. El analizador AST revisó 72 archivos JS/JSX y Expo exportó `dist`.
- `npm test`: **pasó**, 17 suites, 0 fallos.
- `git diff --check`: pasó antes de esta actualización del informe.
- La CI definida en `.github/workflows/validar.yml` ejecuta check, tests y smoke de Electron en Xvfb en push/PR. El smoke ejecutado en CI no fue consultado en esta revisión.
- `npm run build:linux`: resultado conocido más reciente: falló en Electron Builder con `getaddrinfo EAI_AGAIN github.com`. Se generó/actualizó un artefacto durante el intento, pero un build con código de salida fallido no cuenta como validado.
- No se abrió una ventana Electron ni se validó visualmente el CRUD de calificaciones en esta auditoría.

## Arquitectura observada

- **Entrada y composición:** `App.js` carga la app; `src/pantallas/Inicio.js` concentra estado, persistencia, acciones, navegación y composición de pantallas.
- **Componentes:** Universidad y semestres, editor de apuntes, paneles de resumen/configuración, calendarios, bloques arrastrables, diálogos y temporizador.
- **Dominio/datos:** almacenamiento, normalización, fechas, estadísticas, validación, saneamiento, fórmulas, mapas mentales, calificaciones.
- **Electron:** proceso principal, preload, sincronización GitHub, cierre seguro, exportación PDF, HTTP con timeout y utilidades.
- **Tamaño aproximado observado:** `Inicio.js` 2.357 líneas; `EditorNotas.js` 1.130; `almacenamiento.js` 612; `electron/main.js` 406. Son los puntos de mayor concentración de lógica.
- **Comandos:** scripts de CLI invocan Expo, Electron y Electron Builder por Node para esquivar los shims Windows rotos detectados en Linux; `start`, `android` y `web` aún usan wrappers Expo convencionales, razonables en una instalación nativa correcta.

## Diagnóstico por área

### 1. Estado y composición de la UI

`Inicio.js` mezcla selección de vistas, lectura/escritura, modelo de dominio, temporizador, operaciones universitarias, tareas, proyectos, calendario y numerosos callbacks. Sus 2.357 líneas elevan el riesgo de regresiones y dificultan encontrar la fuente de una regla. Hay varios manejadores inline extensos dentro del JSX.

**Mejora:** extraer por dominio con interfaces estables: `useDatosEstudio`/persistencia; acciones y selectores de Universidad; acciones de calendario/tareas; coordinación de cierre; composición de página. No dividir solo por tamaño. Primero cubrir cada operación con tests puros, luego trasladar código sin cambiar comportamiento.

### 2. Persistencia y recuperación

IndexedDB es el almacén principal; AsyncStorage actúa de fallback y hay espejo local para recuperación. El cuerpo de la nota y medios Blob se persisten por claves separadas. Esta arquitectura admite recuperar datos ante fallos, pero no puede confirmar todo un estado de forma atómica: estado general, temporizador, cuerpos y medios son escrituras separadas. IndexedDB y AsyncStorage tampoco comparten transacciones.

**Riesgos:** cierres durante escrituras; una cuota parcial; estado visible como guardado mientras un medio o una nota sigue pendiente; diferencias de comportamiento entre IndexedDB real y mocks.

**Mejoras:** prueba de integración con IndexedDB real en Chromium; máquina de estados visible para guardado de notas/medios; protocolo de escritura recuperable o manifiesto; tests de cierre forzado, cuota, fallo parcial, migración y reapertura. Evitar recolectar medios hasta confirmar el cuerpo nuevo.

### 3. Exportación e importación de respaldos

Existe un archivo portable JSON que incluye estado y cuerpos de notas, con imágenes codificadas como Data URL. Al importar se valida estructura y límites, se sanea HTML, se separan imágenes y se guardan cuerpos en lote antes de instalar el estado. La restauración mejora la seguridad frente a paquetes mal formados.

**Riesgos y redundancias:**
- Data URL/Base64 expande binarios y el proceso materializa HTML, medios y JSON en memoria.
- El límite total de importación es 50 MB, frente a 12 MB por nota. No se documentó un límite equivalente agregado previo a exportar.
- El estado, cuerpos e imágenes no forman una transacción global.
- Pruebas unitarias no cubren la restauración de un archivo real con imágenes en un perfil limpio.

**Mejoras:** preestimar tamaño antes de exportar; informar tamaño y fecha de la copia; ciclo e2e con medios/fórmulas/tablas/notas en papelera/calificaciones; restaurar primero en espacio temporal y conmutar al final o definir rollback verificable. Mantener un solo JSON visible al usuario si ese requisito sigue vigente.

### 4. Universidad: dos conceptos llamados evaluación

Hay dos modelos distintos:
- `datos.evaluaciones`: tareas/exámenes programados por fecha, con tipo, preparación, estado e historial.
- `asignatura.evaluaciones`: notas obtenidas con porcentaje ponderado, nombre y calificación.

El solapamiento del nombre en código/UX puede confundir a futuro. En UI se usa “Notas y porcentajes” para el CRUD de calificaciones, lo que ayuda; convendría renombrar internamente el campo a `calificaciones` en una migración compatible de datos y respaldos.

El chip de promedio está junto al libro en la fila de materia, abre listado CRUD y permite alta/edición/borrado; el acceso redundante + de apuntes se retiró. Las pruebas de dominio comprueban rangos, porcentajes, duplicados y fórmulas, pero no la posición/flujo real ni persistencia e2e.

**Supuestos académicos:** escala 0–5, cálculo ponderado sobre 100% y media simple de los aportes de materias incluyendo materias sin nota como cero. No hay regla institucional documentada en el proyecto. Confirmar escala y regla semestral; considerar ponderación por créditos o promedio solo entre materias con registro.

**Mejoras:** CRUD de calificaciones en UI e2e, persistencia y respaldo; sanitización/validación al importar registros heredados; tipo explícito `calificaciones`; precisar etiquetas de “evaluaciones programadas” e “historial de calificaciones”.

### 5. Sincronización GitHub — Beta

Conserva operación automática/manual, detección de conflictos, timeout y restauración con confirmación. El token se almacena mediante Electron safeStorage cuando el sistema proporciona backend seguro. La UI avisa **Beta · no probada de extremo a extremo**.

**Riesgos:** respuestas reales de GitHub, token revocado, conflicto entre equipos, restauración con medios y límites de tamaño no están demostrados en integración. El respaldo JSON no se cifra y el historial Git mantiene versiones.

**Mejoras:** pruebas con servidor/fixtures HTTP para timeout, desconexión, 401/403/404/409/422/5xx y cuerpo malformado; prueba de dos dispositivos; confirmar hash/versión antes y después de subida/restauración; indicador de última sincronización y advertencia de datos sin cifrar. No eliminar la opción Beta.

### 6. Editor enriquecido y seguridad

El editor web tiene responsabilidades de contenidoEditable, pegado, fórmulas, imágenes, tablas, mapas mentales, autoguardado, saneamiento y exportación. El saneador aplica allowlist y mapas mentales tienen esquema/límites centrales.

**Riesgos:** pruebas de funciones no demuestran que el HTML sobreviva el ciclo real; DOMParser/MathML/KaTeX y contenido pegado tienen diferencias entre navegador; carga de imágenes puede tardar o fallar fuera del límite del Error Boundary.

**Mejoras:** pruebas de navegador con payloads XSS y contenido mixto; probar pegado/importación → sanear → editar → guardar → cerrar → reabrir → exportar. Definir tamaño por imagen y reacción si hay referencia a Blob perdido. Mantener errores recuperables y accesibles.

### 7. Electron, build y distribución

Electron usa preload aislado y puente de capacidades restringidas. El smoke de CI intenta verificar primera vista, IPC y navegación básica. Los comandos de escritorio/build están ajustados para ejecutar los CLI scripts mediante Node.

**Pendiente crítico:** el último empaquetado falló por falta de resolución de red a GitHub al bajar recursos. No se puede atribuir a código de aplicación ni dar la build como correcta hasta repetir con red funcional.

**Mejoras:** build en CI con caché de electron-builder, guardar logs/artifacts y abrir el AppImage generado en un runner Linux. Probar perfil limpio, protocolo local, safeStorage con Secret Service y cierre. Separar smoke de desarrollo del test de artefacto empaquetado.

### 8. Temporizador y sesiones

Hay hook de temporizador y módulo de normalización/persistencia independiente; las pruebas puras cubren tiempo transcurrido. Aún falta contrato de reinicio/suspensión con reloj controlado para demostrar que pausa, reanudación, cuenta regresiva y parada no crean duración o sesión duplicada.

**Mejoras:** persistir instantes de inicio/pausa/objetivo y derivar tiempo del reloj; tests de suspensión del equipo, cruce de fecha, stop y cierre coordinado; mostrar errores de persistencia en UI.

### 9. Validaciones, seguridad de entradas y redundancia

Las validaciones están distribuidas por dominio (proyectos, Universidad, respaldo, mapas mentales), lo cual es bueno cuando son fuente única. Vigilar lógica repetida entre UI y mutadores: por ejemplo, la interfaz valida y los callbacks principales vuelven a validar correctamente; mantener la regla central en `src/datos`, y usar la UI solo para feedback. La normalización debe preservar datos antiguos sin aceptar estructuras no confiables.

**Mejoras:** esquema/versionado persistido; IDs únicos y referencias comprobadas al cargar/importar; normalizadores idempotentes; migraciones probadas desde versiones antiguas. Añadir ESLint gradual; el linter actual solo analiza AST, prohíbe `debugger` y `eval` directo y no detecta hooks inválidos, dependencias omitidas, accesibilidad ni errores de tipos.

### 10. Rendimiento

Bundle web actual: JS aproximadamente 2.96 MB y CSS de KaTeX 24.5 KB. La app exporta todo junto; no hay mediciones de primera carga, memoria de exportación ni listas grandes.

**Mejoras:** perfilar arranque/render con datos crecientes; dividir módulos pesados (KaTeX/editor) cuando el uso lo permita; memoizar cálculos derivados solo si el perfil lo justifica; virtualizar listas largas; exportar respaldos con límite/estimación de memoria. Evitar optimizaciones especulativas.

### 11. Observabilidad y manejo de errores

Hay logs útiles en Electron, editor, almacenamiento y guardado, pero los errores se distribuyen entre `console.error/warn`. Error Boundary solo cubre errores de render React y no promesas, callbacks o proceso principal por sí solo. No se observó un registro local rotativo con identificador de incidente.

**Mejoras:** servicio central de diagnóstico con categorías y redacción de datos sensibles; capturar `unhandledrejection`, errores de ventana/proceso y errores de IPC; ofrecer diagnóstico exportable sin tokens ni contenidos privados; distinguir recuperación posible de error que bloquea escritura.

## Redundancias y optimizaciones de mayor retorno

1. **Inicio.js concentra demasiados dominios:** extracción gradual de acciones/selectores para limitar cambios colaterales.
2. **“Evaluaciones” es nombre de dos estructuras:** migrar el campo por asignatura a `calificaciones` manteniendo lectura de versiones antiguas.
3. **Respaldo serializa binarios a Base64:** mantener portabilidad JSON pero calcular tamaño antes y evitar copias/intermedios redundantes.
4. **Errores registrados en varios sitios:** centralizar formato/redacción sin tragarse fallas ni duplicar logs.
5. **Reglas aplicadas en UI y callback:** conservar validador único y usar sus mensajes en todas las superficies.
6. **Bundle/editor pesado:** perfilar y cargar editor/KaTeX de forma diferida si las métricas de arranque lo justifican.
7. **Código UI inline extenso:** extraer componentes solo cuando ayude a reutilizar, probar o separar estado; evitar fragmentar en componentes triviales.

## Plan recomendado por prioridad

### P0 — Recuperar build reproducible y artefacto probado
- Repetir build con acceso de red.
- Ejecutar apertura AppImage en Linux limpio y preservar evidencia/log.
- Confirmar smoke CI actual.

### P1 — Integridad y recuperación
- Integración Chromium con IndexedDB real.
- E2E de cierre durante nota/medio.
- Exportar e importar un respaldo completo en perfil vacío.
- Añadir límite/preestimación de tamaño de respaldo.

### P1 — Universidad
- Confirmar escala y regla semestral con usuario.
- E2E del CRUD de calificaciones, persistencia y respaldo.
- Migrar nombre interno de `asignatura.evaluaciones` a `calificaciones` de forma compatible.

### P1 — GitHub Beta y editor
- Matriz de fallos HTTP/concurrencia/restauración.
- Ciclo de contenido mixto y XSS en navegador.
- Comunicar estado y fecha de sincronización; no asumir que remoto está cifrado.

### P2 — Temporizador y manejo de fallos
- Contrato con reloj controlado y reinicios.
- Registro redactado y recuperable en renderer/proceso principal.
- Errores de guardado visibles por entidad.

### P2 — Mantenibilidad
- Extraer dominios de Inicio por contratos de datos.
- Incorporar ESLint y tipos gradualmente.
- Añadir migraciones/versionado y validación referencial.

### P3 — Rendimiento basado en perfiles
- Presupuestos de carga, memoria, tamaño de backup y latencia.
- Optimizar editor, listas y cálculos solo con medición reproducible.

## Conclusión

La aplicación tiene una superficie funcional extensa y una cobertura de dominio saludable para un proyecto local; las 17 suites y exportación web pasaron. Las principales mejoras son estructurales y de garantía: probar flujos combinados reales, terminar la validación de distribución Linux, hacer el respaldo resistente a tamaño/fallo parcial, y aclarar/migrar el modelo de calificaciones. Priorizar durabilidad y build reproducible antes de ampliar funciones; después reducir el acoplamiento de `Inicio.js` con refactors guiados por pruebas.
