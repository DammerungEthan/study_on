# Study On — diagnóstico general y visión de producto

**Actualizado:** 3 de diciembre de 2026 (incluye el primer ciclo de estudio activo).

**Objetivo del producto:** ser el escritorio de estudio que ayuda a aprender con profundidad, recordar a largo plazo, cumplir compromisos académicos y sostener un ritmo saludable. La plataforma principal es Linux; los datos deben seguir siendo locales y portables.

Este diagnóstico separa capacidades ya presentes, evidencia de aprendizaje, oportunidades de producto y estado técnico comprobado. Las recomendaciones pedagógicas son hipótesis para diseñar y validar, no una promesa de mejores notas.

## Resumen ejecutivo

Study On ya combina calendario, tareas, semestres, asignaturas, calificaciones, proyectos, apuntes enriquecidos, temporizadores, registro de sesiones, estadísticas y respaldo. Es una buena base para organizar el trabajo académico. Su brecha principal es que registra **qué se planificó y cuánto tiempo se estudió**, pero no mide de manera sistemática **qué se puede recordar, explicar o resolver después**.

La siguiente etapa debe conectar esos activos en un ciclo de aprendizaje:

> definir un resultado → planear una sesión realista → practicar sin mirar los apuntes → comprobar y corregir → programar el siguiente repaso → revisar la retención después de un intervalo.

La prioridad no es sumar más gráficas ni medir horas como sinónimo de progreso. Debemos ayudar a elegir la acción de estudio de mayor valor, observar si funciona y ajustar el plan con el estudiante.

## 1. Qué significa «ser el mejor estudiante» para Study On

El producto no debe definir al mejor estudiante como quien pasa más horas, mantiene una racha perfecta o llena más tareas. Debe ayudar a que cada persona:

- comprenda los temas y los use en problemas o evaluaciones;
- recuerde lo importante días y semanas después;
- distribuya el trabajo antes de que una fecha límite lo convierta en una urgencia;
- detecte dudas temprano y sepa cuál es el siguiente paso;
- estudie con una carga realista, descanse y pueda retomar sin castigo;
- tenga control de sus datos y entienda por qué la app le recomienda una acción.

El resultado de aprendizaje depende del curso, el conocimiento previo, el tipo de materia, el formato de evaluación y la calidad de la práctica. Study On debe permitir registrar y corregir sus estimaciones; no debe presentar una predicción de dominio como una medición objetiva.

## 2. Estado funcional actual

### Fortalezas existentes

- **Organización académica:** semestres, asignaturas, evaluaciones, fechas, tareas, proyectos y calendario.
- **Trabajo profundo:** apuntes con fórmulas, tablas, imágenes y mapas mentales; proyectos con bloques, notas y sesiones.
- **Seguimiento del esfuerzo:** cronómetro, temporizador, sesiones registradas, estadísticas, racha, mapa de calor y comparación entre plan y tiempo estudiado.
- **Universidad:** notas por evaluación y porcentaje, promedios de asignatura/semestre y resúmenes de atención por materia.
- **Control local:** guardado en IndexedDB con alternativas de recuperación, cierre coordinado, exportación/importación JSON y datos utilizables sin conexión.
- **Escritorio Linux:** Electron con protocolo local, preload limitado, aislamiento, modo seguro y AppImage como formato de distribución.

### Brecha de aprendizaje

La app permite leer y escribir apuntes, reservar tiempo y registrar sesiones, pero todavía no ofrece un flujo integrado para:

- formular resultados de aprendizaje observables por tema;
- recuperar una respuesta o resolver un ejercicio antes de releer;
- guardar intentos, errores, pistas y confianza;
- volver a practicar en el momento oportuno;
- distinguir exposición al material de retención y transferencia;
- detectar que una tarea está completada pero el tema aún no se domina.

Los promedios y el cronómetro son señales útiles, pero no sustituyen una prueba de recuerdo o desempeño posterior.

### Estado implementado del estudio activo (3 de diciembre de 2026)

La pantalla Inicio ya incluye un MVP local de práctica de recuperación:

- Crear preguntas y respuestas manuales, vinculables a asignatura y nota, con tema opcional.
- Ocultar la respuesta hasta que el estudiante decida revelarla; luego registrar «No la recordé», «Difícil», «Bien» o «Fácil».
- Programar la próxima fecha con intervalos deterministas y transparentes, limitados a 365 días. La cola muestra preguntas vencidas y prioriza fecha más antigua.
- Editar y buscar preguntas, eliminar con confirmación de dos pulsaciones, y mantener el historial al corregir el texto.
- Mostrar cantidad de preguntas, intentos y porcentaje de autoevaluaciones marcadas como recordadas. Ese porcentaje describe respuestas históricas; no estima dominio, retención diferida ni calificaciones.
- Guardar el banco en el estado local y admitirlo en la normalización y validación de respaldos JSON, con límites de cantidad y longitud.

La versión todavía no registra confianza, pistas, tipo de ejercicio, fecha de evaluación, capacidad diaria ni práctica de transferencia. Tampoco tiene límite configurable de carga, posponer, notificaciones ni medición de recuerdo retrasado. No hay generación automática de preguntas. El planificador actual no debe presentarse como un algoritmo validado ni como recomendación adaptada a una asignatura.

**Validación de esta iteración:** `npm test` pasa con 20 archivos de pruebas; `npm run check` revisa 80 archivos JS/JSX y exporta la web con un bundle de 2,98 MB. El smoke de ventana Electron no se ejecutó porque el entorno carece de `xvfb-run`; estas comprobaciones no certifican una AppImage ni una prueba visual del flujo.

## 3. Base pedagógica para las recomendaciones

El diagnóstico prioriza práctica de recuperación y práctica distribuida. La revisión de Dunlosky y colegas calificó las pruebas de práctica y la práctica distribuida como técnicas de alta utilidad general, mientras que releer y subrayar no muestran beneficios consistentes en tantos contextos. Esto respalda ofrecer preguntas de recuerdo y repasos separados en el tiempo, sin quitar al estudiante sus apuntes ni impedir otros métodos cuando la tarea los requiera ([Dunlosky et al., 2013](https://www.psychologicalscience.org/journals/pspi/1529100612453266/)).

Un estudio con estudiantes universitarios y textos científicos encontró que practicar la recuperación podía mejorar el aprendizaje conceptual y la comprensión inferencial frente a elaborar mapas conceptuales durante el estudio. Es un resultado relevante para el producto, pero no demuestra que una misma actividad sea óptima para toda materia ([Karpicke y Blunt, 2011](https://pubmed.ncbi.nlm.nih.gov/21252317/)).

Una meta-análisis de 2026 en aulas escolares encontró efectos promedio favorables para práctica de recuperación, distribuida e intercalada, y también moderadores por materia, formato de evaluación y retroalimentación. El resultado apoya una experiencia adaptable y contextual, no una receta universal; además, su población principal fue educación escolar y su extrapolación a universidad debe comprobarse ([Ruitenburg et al., 2026](https://link.springer.com/article/10.1007/s10648-026-10225-5)).

**Implicación de producto:** hacer fácil practicar sin consultar la respuesta, programar el siguiente intento y aprender de los errores; dejar que el alumno indique el tipo de contenido y ajustar la práctica a la materia y a su evaluación.

## 4. Recomendaciones de producto

### P0 — Cerrar el ciclo de una sesión de aprendizaje

Al iniciar una sesión, permitir elegir una asignatura y declarar un resultado concreto, por ejemplo: «resolver integrales por partes» o «explicar las causas de la Revolución Francesa sin apuntes». La sesión debe ofrecer una secuencia breve y modificable:

1. recordar lo aprendido sin mirar;
2. revisar la respuesta o resolver un problema;
3. comparar con apuntes o solución y marcar qué faltó;
4. registrar resultado, confianza y siguiente acción;
5. programar el repaso si hace falta.

El temporizador actual puede seguir siendo opcional. El cierre registra tanto el tiempo como el resultado de aprendizaje. Una sesión corta de buen recuerdo puede ser más útil que una sesión larga de relectura.

### P0 — Preguntas de práctica ligadas a apuntes y temas

Crear un banco sencillo, local y manual primero, conectado con notas y asignaturas:

- pregunta, respuesta esperada y pista opcional;
- tipo: explicar, recordar, comparar, resolver pasos o aplicar a un caso;
- tema y vínculo a la nota de origen;
- intento, resultado, confianza y fecha del último repaso.

El MVP ya permite crear, editar, buscar y eliminar preguntas manuales asociadas a asignaturas y notas. La siguiente mejora es añadir pistas y tipo de ejercicio, registrar intentos con contexto suficiente y comprobar que una pregunta restaurada mantiene vínculos válidos.

#### Propuesta: mini IA de preguntas desde una nota (no implementada)

La IA debe ser una acción específica dentro de una nota —«Proponer preguntas»—, no un chatbot general. El estudiante elige la nota y la cantidad/tipo de preguntas; Study On prepara el texto y recibe una lista de borradores con pregunta, respuesta, tema y, opcionalmente, pista y fragmento de origen. El usuario puede editar, descartar o aceptar cada borrador. Solo las aceptadas se guardan en el banco, vinculadas a la asignatura y nota.

**Arquitectura por fases:**

1. Crear una interfaz intercambiable `generarPreguntasDesdeNota(texto, opciones)` y un esquema JSON estricto para resultados. Limitar tamaño de entrada y cantidad de borradores, validar campos y longitudes, y hacer una sola reintento acotado si la salida no cumple el esquema.
2. Probar primero un proveedor local opcional en desarrollo/equipo del usuario (por ejemplo, `llama.cpp`). Mantener el modelo descargable a petición y fuera del AppImage inicial para no inflar la descarga; medir memoria, CPU, tiempo y calidad en hardware Linux modesto antes de decidir su distribución. El servidor de `llama.cpp` documenta salidas JSON restringidas por esquema, útiles para este contrato ([documentación oficial](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)).
3. Si se necesita una ruta más accesible, ofrecer un proveedor API remoto como opción separada y opt-in. Avisar antes de enviar el texto de la nota, identificar el proveedor y cualquier costo, permitir desactivarlo y no incluir una clave de API dentro del ejecutable. Si el usuario aporta su propia clave, guardarla en el proceso principal con el mecanismo seguro de Electron, nunca en la interfaz ni en el repositorio.
4. Evaluar calidad con ejemplos de materias distintas y revisión humana antes de automatizar o sugerir en lote. Mostrar claramente que son propuestas y que pueden contener errores.

**Integración Linux/Electron y privacidad:** el contenido de las notas se guarda separado de sus metadatos; primero hay que leer el cuerpo seleccionado y convertir el HTML enriquecido en texto, conservando fórmulas cuando sea posible. La primera versión puede limitarse a texto y excluir imágenes; OCR/análisis de imágenes sería una fase independiente. La interfaz debe solicitar una operación IPC estrecha a Electron, con límites de tamaño y proveedor fijo; no debe poder invocar URLs arbitrarias. La CSP actual limita `connect-src` al origen local, por lo que una llamada desde el renderer al modelo local o a la API no debe abrirse sin diseño de seguridad. Tratar el texto de la nota como contenido no confiable (puede incluir instrucciones maliciosas), no conceder herramientas/acciones al modelo y validar igualmente toda respuesta.

La generación remota nunca debe ser requisito para crear o estudiar preguntas: el banco manual continúa disponible offline. No enviar apuntes a un servicio remoto de forma implícita. La referencia al origen ayuda a revisar el borrador, pero no demuestra que la respuesta generada sea correcta.

### P0 — Repaso distribuido con control de carga

La primera versión programa la próxima práctica con reglas sencillas y visibles según la autoevaluación, con un máximo de 365 días. Todavía no incorpora fecha de evaluación ni disponibilidad diaria; antes de ampliar el algoritmo, validar el comportamiento con estudiantes y hacer editables las opciones de carga.

La cola de Inicio muestra las preguntas cuya fecha ya llegó y su fecha programada aparece en la biblioteca. Sigue pendiente explicar el motivo del intervalo, permitir posponer y ajustar una cuota diaria; evitar notificaciones persistentes y deuda infinita de repasos. La app debe preferir una agenda sostenible a un calendario ideal imposible de cumplir.

### P1 — Planificador académico basado en capacidad y riesgo

Conectar evaluaciones, notas, tareas, tiempo disponible y temas que el estudiante considera débiles. Recomendar qué hacer primero con una explicación comprensible: cercanía de la evaluación, importancia, tiempo estimado, prerequisitos y resultado de los últimos intentos.

El plan debe distribuir tareas en bloques realistas, incluir margen para imprevistos y reajustarse cuando un bloque no se completa. Debe mostrar alternativas («repasar 15 minutos», «resolver dos ejercicios», «pedir ayuda») y dejar que la persona elija.

### P1 — Dominio por tema y retroalimentación

Agregar una vista por asignatura que separe:

- temas que aún no se han practicado;
- temas con errores recientes;
- preguntas que se recuerdan con seguridad en más de una fecha;
- ejercicios aplicados que ya se pudieron resolver;
- datos insuficientes para estimar avance.

Mostrar siempre la evidencia: número de intentos, último resultado y fecha. «Dominado» debe ser una condición configurable y reversible, no una etiqueta basada solo en tiempo, confianza o una respuesta correcta aislada.

### P1 — Integrar calificaciones sin confundirlas con dominio

Usar porcentajes y evaluaciones actuales para estimar escenarios de nota y avisar de fechas de alto riesgo. Separar claramente:

- **calificación:** resultado de una evaluación formal;
- **práctica:** resultado de un intento de estudio;
- **dominio estimado:** tendencia de varios intentos distribuidos.

Así se puede saber tanto cómo va el semestre como qué conceptos requieren práctica, sin sugerir que una nota garantiza retención.

### P2 — Hábitos sostenibles y acompañamiento

- Planeación semanal con revisión breve: qué funcionó, qué no y qué ajustar.
- Pausas opcionales, cierre claro de sesión y acceso rápido a la próxima acción.
- Rachas no punitivas: reconocer la continuidad sin borrar el progreso por descansar.
- Recordatorios configurables, horarios tranquilos y modo de examen temporal.
- Accesibilidad: teclado, lector de pantalla, contraste, ampliación y alternativas al arrastre.

## 5. Métricas que acercan el producto a aprender mejor

### Mantener

Tiempo de estudio y tareas completadas siguen siendo útiles para organizar capacidad y constancia. No deben liderar el tablero como si fueran dominio.

### Agregar gradualmente

- repasos previstos y realizados;
- precisión de recuerdo por tema y tendencia a lo largo del tiempo;
- desempeño en respuesta libre o ejercicio, no solo selección múltiple;
- confianza declarada comparada con el resultado, para calibrar autoevaluación;
- tiempo desde el último intento y retención en intentos posteriores;
- tareas o temas de alto riesgo antes de evaluaciones;
- balance entre horas planeadas, realizadas y capacidad declarada.

### Evitar

- clasificaciones entre estudiantes o competición de horas;
- rachas que culpabilicen o conviertan el descanso en fracaso;
- «porcentaje de dominio» sin suficientes intentos ni explicación;
- prometer notas futuras con precisión falsa;
- optimizar el producto por tiempo de pantalla o número de notificaciones.

## 6. Flujo de experiencia recomendado

La pantalla principal debería responder, en orden:

1. ¿Qué evaluación o compromiso importante se aproxima?
2. ¿Qué tema necesita atención y qué evidencia lo indica?
3. ¿Cuál es la acción de estudio recomendada y cuánto toma?
4. ¿Qué debe hacer el alumno durante la sesión?
5. ¿Qué se aprendió y cuándo conviene comprobarlo de nuevo?

Inicio, calendario, universidad y proyectos pueden conservarse como áreas. La experiencia de aprendizaje debe conectarlas y ofrecer una «siguiente acción» transversal, no obligar a cambiar entre módulos para saber qué hacer.

## 7. Decisiones de alcance y datos

- Mantener prioridad local/offline para preguntas, intentos, planes y apuntes.
- Incorporar cada nuevo campo al esquema versionado y al JSON portable; probar migración hacia adelante y restauración en instalación limpia.
- No exigir cuenta ni sincronización para funciones pedagógicas.
- GitHub sigue siendo un respaldo opcional **Beta**, no una plataforma multiusuario ni una base de datos de aprendizaje en tiempo real.
- Si se agrega generación con IA: opt-in, alcance por nota, aviso explícito de envío, posibilidad de editar/borrar y modo manual equivalente.
- Para generación local, ofrecer instalación/descarga y eliminación del modelo por decisión del usuario, mostrar el espacio requerido y no asumir que todo equipo soporta una latencia aceptable. Mantener la inferencia aislada y probar el cierre limpio del proceso local.
- Para una API remota, explicar que el texto seleccionado sale del equipo; no reutilizar el token de GitHub ni empaquetar secretos del proveedor.
- Diseñar exportación para incluir preguntas, historial mínimo de repasos y vínculos a notas, respetando el límite actual de 50 MB.

## 8. Estado técnico y operativo

### Plataforma y paquete

- Expo exporta la interfaz web y Electron la carga mediante `study-on://app/`.
- AppImage es el target configurado; el paquete observado anteriormente rondaba 171 MB.
- La exportación web más reciente pasó y generó 2.410 módulos, con un bundle JavaScript de 2.97 MB.
- La última build AppImage conocida falló en Electron Builder por `EAI_AGAIN github.com`; no hay un artefacto reciente verificado en equipo Linux limpio.
- CI intenta construir AppImage y conservar el artefacto. Falta confirmar una ejecución verde y abrir el artefacto exacto.

### Verificación registrada

- `npm run check` pasó después de los cambios de runtime/seguridad, almacenamiento, respaldo y rendimiento: lint AST de 77 archivos y exportación web de 2.410 módulos (2.97 MB JavaScript).
- `npm test` pasó con 19 suites en una ejecución anterior; no se repitió tras los cambios recientes de seguridad, almacenamiento, respaldo y rendimiento.
- El smoke test de Electron no se ejecutó en esta revisión: el entorno local no tiene `xvfb-run`. CI cuenta con el job, pero no se consultó un resultado remoto nuevo.

### Integración y runtime Electron

- Ventana 1440×960, mínimo 760×560; atajos Ctrl+1–4, Ctrl+, y Escape.
- Preload acotado, IPC restringido al frame principal/origen local, sandbox, `contextIsolation`, `nodeIntegration: false`, webSecurity y bloqueo de navegación/ventanas externas.
- El protocolo local acepta el host de la app y GET; CSP sin `unsafe-eval` según el bundle inspeccionado.
- Se permite únicamente permiso de notificaciones desde la app local. Falta verificar smoke en Electron y accesibilidad real.

### Almacenamiento, recuperación y respaldo

- IndexedDB es la persistencia principal; AsyncStorage y espejo ayudan a recuperar. Los cuerpos de notas e imágenes se almacenan aparte.
- En Linux, `userData` se restringe a `0700`; token/config y archivos exportados a `0600`. Los datos locales no se cifran; safeStorage protege el token de GitHub.
- El cierre vacía notas, estado y temporizador antes de cerrar; no constituye una transacción global para estado y medios.
- El respaldo portable incluye notas e imágenes como Data URL, límite total 50 MB. Se estima antes de materializar medios y el import local revisa el tamaño del archivo antes de leerlo.
- Restore valida forma/tamaño y guarda cuerpos antes de instalar estado; una interrupción puede dejar Blob huérfanos.
- La sincronización con GitHub detecta SHA remoto, respeta conflictos y revisa límites en el proceso principal; sigue marcada **Beta, no probada de extremo a extremo**. El JSON remoto y el historial de Git no están cifrados.

### Seguridad y dependencias

- Mantener allowlist IPC y no agregar acceso genérico a filesystem, shell o renderer.
- Falta probar permisos de protocolo, redirecciones, CSP, traversal y permisos del perfil con Electron real.
- `safeStorage` requiere Secret Service/KWallet/GNOME Keyring disponible; falta validar sesión normal, llave bloqueada y ausencia de DBus.
- No se ha probado migración/upgrade del perfil existente, disco lleno, permisos denegados ni home cifrado.

### Mantenibilidad y rendimiento

- `Inicio.js` concentra unas 2.355 líneas; `EditorNotas.js` 1.130. Se han separado calificaciones, sincronización, resumen y flujo de cierre, pero Inicio sigue reuniendo estado y composición.
- Resúmenes memoizados, mapas para búsquedas por ID y cola de sesiones construida al abrir reducen trabajo de render.
- No existe perfil de arranque, RAM o scroll con datos grandes en equipo Linux modesto. El bundle no se redujo con estos cambios.
- No separar chunks ni diferir KaTeX sin medir y validar el runtime Expo/CSP.

## 9. Plan de ejecución recomendado

### Fase 0 — Cerrar fiabilidad de escritorio y definir el modelo

1. Obtener build verde de AppImage; probar instalación, inicio, guardado, cierre, actualización y reapertura con perfil nuevo y existente.
2. Probar el smoke Electron de navegación, permisos, CSP y cierre seguro.
3. Definir un modelo mínimo: asignatura → tema → resultado de aprendizaje → pregunta/ejercicio → intento → siguiente repaso.
4. Revisar ese flujo con estudiantes reales y con tipos de materia distintos (por ejemplo, cálculo, historia e idiomas).

### Fase 1 — MVP de aprendizaje

**Completado parcialmente:** banco manual vinculado a asignaturas/notas; respuesta oculta; autoevaluación en cuatro niveles; repaso por fecha; búsqueda, edición y eliminación; serialización y validación del respaldo.

**Pendiente:** registrar confianza, pistas, tipo y corrección del ejercicio; incluir fecha de evaluación/carga diaria, posponer y explicar por qué se programa; recomendar una acción diaria con motivo y duración; validar el flujo con estudiantes y materias distintas. La autoevaluación agregada actual no demuestra dominio.

### Fase 1.5 — Propuestas de preguntas asistidas (propuesta, no implementada)

- Añadir «Proponer preguntas» en una nota y mostrar borradores antes de incorporarlos al banco.
- Implementar el contrato de salida JSON, límites de contexto y validaciones; conservar vínculo a nota/asignatura y origen para revisión.
- Comparar primero el flujo local opcional con la alternativa API opt-in; decidir distribución solo tras medir calidad, latencia, memoria, tamaño de modelo y experiencia en Linux.
- Validar factualidad y utilidad con revisión del estudiante; no llamar «dominio» a la cantidad de preguntas generadas ni automatizar su aceptación.

### Fase 2 — Plan adaptativo y evaluación

- Priorizar temas por evaluación cercana, errores y capacidad semanal.
- Mezclar preguntas de temas relacionados cuando la tarea lo permita y registrar feedback.
- Añadir escenario de calificación estimada, separado de dominio.
- Ajustar repasos según resultados posteriores y tiempo disponible.

### Fase 3 — Validar y ampliar

- Medir utilidad con resultados de recuerdo retrasado, sesiones completadas y carga percibida; comparar con el uso actual sin prometer causalidad.
- Probar propuestas de preguntas asistidas según la fase 1.5; ampliar generación solo si los borradores se revisan y corrigen útilmente. Mantener modelo local y API remota como decisiones explícitas y separadas.
- Perfilar bundle, RAM, arranque y listas antes de optimizar estructura de carga.

## 10. Criterios de éxito del producto

- El estudiante puede pasar de «tengo examen» a una acción concreta en pocos pasos.
- Puede practicar y revisar errores sin salir de la asignatura o nota.
- Un tema reaparece después de un intervalo según resultado y puede posponerse sin castigo.
- Las métricas de progreso diferencian explícitamente autoevaluación, tiempo de estudio y evidencia de recuerdo retrasado.
- El dashboard distingue claramente tiempo, ejecución y evidencia de recuerdo.
- El producto funciona offline; los datos nuevos migran, se exportan y se restauran.
- El alumno puede desactivar recomendaciones y notificaciones y conserva control del plan.
- Éxito se evalúa por retención/desempeño diferido y utilidad percibida, no por más horas dentro de la app.

## Conclusión

Study On ya resuelve buena parte de la organización personal y tiene un modelo local que puede sostener un acompañante académico completo. Para acercarse a «la mejor app para ser mejor estudiante», debe pasar de **gestionar tiempo y materiales** a **guiar práctica, comprobar recuerdo y adaptar repasos**, manteniendo autonomía, privacidad y descanso.

El desarrollo debe ir en este orden: fiabilidad del escritorio Linux, ciclo de práctica/feedback/repaso, planificación por carga y evidencia, y solo después automatización avanzada. La app no debe premiar estudiar más por estudiar más; debe ayudar a aprender lo necesario, recordarlo y demostrarlo.
