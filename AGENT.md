# Study On — análisis de robustez

**Revisado:** 23 de noviembre de 2026

**Alcance:** revisión estática del árbol de trabajo actual. No se ejecutaron pruebas ni se inició Electron durante esta revisión. Hay modificaciones locales sin confirmar; este informe describe el código visible aquí y no afirma que corresponda al último commit remoto.

## Evaluación ejecutiva

Study On ya tiene varias defensas importantes: carga de datos desde IndexedDB/AsyncStorage/espejo, pausa de persistencia cuando la lectura no es segura, restauración de cuerpos de notas antes de instalar respaldos, saneamiento de HTML, un límite de errores React y un puente IPC acotado. También existen pruebas unitarias para almacenamiento, restauración, temporizador, sincronización simulada, exportación, fechas y cálculos de arrastre.

La robustez todavía depende de que estas defensas funcionen juntas en flujos reales. Los mayores riesgos son la durabilidad de los apuntes y temporizadores al cerrar la ventana, las diferencias entre almacenamiento real y adaptadores simulados, las fallas asíncronas que el Error Boundary no captura y el tamaño/acoplamiento de los módulos centrales. Hay smoke test de Electron configurado en CI, pero esta revisión no verificó su ejecución ni un empaquetado Linux instalado.

**Valoración:** base razonable y con buenas protecciones de datos, pero todavía no conviene considerar los flujos críticos resistentes hasta probarlos en Electron/Linux con fallas deliberadas de almacenamiento, cierre y red.

## Avance de ejecución

**Actualizado:** 23 de noviembre de 2026, tras comenzar el plan P0.

- **Implementado:** cierre coordinado de Electron. Al cerrar la ventana, el renderer vacía notas pendientes, estado general y temporizador antes de confirmar. Si una escritura falla o no responde, Electron cancela ese intento de cierre. Si la carga de datos no fue segura, cierra sin persistir el estado vacío.
- **Implementado:** el smoke de Electron ahora comprueba que el preload expone una llamada IPC funcional y registra fallo de carga de preload.
- **Implementado:** la carga del temporizador ahora valida su estructura de forma aislada. Un valor roto se archiva si es posible; si no puede leerse/archivarse, se evita sobrescribirlo. El estado principal válido sigue disponible.
- **Implementado:** importación y restauración comprueban estructura, tipos de colecciones y límites de tamaño/cantidad antes de persistir cuerpos e imágenes de notas.
- **Implementado:** la restauración prepara todos los cuerpos de notas y los guarda en lote antes de instalar el estado. IndexedDB usa una única transacción; si cae al fallback, guarda con marca y revierte las claves ya escritas si el lote falla.
- **Implementado:** la recolección de medios huérfanos consulta también las notas que están en el fallback de AsyncStorage, evitando borrar una imagen todavía usada cuando el guardado del cuerpo no pudo entrar a IndexedDB.
- **Implementado:** el recolector incluye ahora las claves de medios de IndexedDB; antes enumeraba las notas, pero no llegaba a visitar las imágenes para borrarlas. Hay pruebas para conservar una imagen referenciada por un cuerpo en fallback y borrar una realmente huérfana.
- **Implementado:** los valores que caen al fallback de AsyncStorage ahora llevan una marca de origen y `leerClave` los prioriza frente a una copia vieja de IndexedDB. Al escribir en IndexedDB se limpia o actualiza el fallback anterior.
- **Implementado:** las solicitudes de GitHub tienen un timeout abortable que cubre tanto cabeceras como lectura del cuerpo; así la interfaz no queda esperando indefinidamente si la red se atasca.
- **Verificado:** después de estos cambios, `npm test` pasó con 13 suites; `npm run check` pasó; `git diff --check` pasó.
- **Pendiente de entorno:** `npm run smoke:linux` no llegó a abrir Electron porque en esta máquina falta `xvfb-run`. El workflow de GitHub Actions instala Xvfb, pero su resultado remoto no fue consultado. Por tanto, el arranque de escritorio sigue sin estar verificado aquí.
- **Pendiente:** IndexedDB real en Chromium, prueba end-to-end del cierre con escritura de nota/medios, transacciones y cuotas. Se cubren transacción/fallback y conservación de imagen con adaptador simulado, no con Chromium.

## Arquitectura observada

- Interfaz: React 19, React Native 0.79, React Native Web y Expo SDK 53.
- Escritorio: Electron 45 con protocolo local, `contextIsolation`, sandbox y `nodeIntegration` desactivado.
- Persistencia local: IndexedDB, fallback de AsyncStorage, espejo de recuperación en `localStorage`, cuerpos de notas separados y medios Blob.
- Sincronización opcional: respaldo JSON a un repositorio privado de GitHub por IPC.
- Editor de apuntes web basado en DOM/contentEditable, HTML saneado, KaTeX, imágenes, tablas y exportación.
- Módulos que aún concentran responsabilidades: `src/pantallas/Inicio.js` (2.092 líneas), `src/componentes/EditorNotas.js` (1.113), `src/datos/almacenamiento.js` (486) y `electron/main.js` (392).
- La CI declara lint AST, exportación web, pruebas Node y smoke de Electron en Xvfb. El lint propio no equivale a revisión de tipos ni de comportamiento de UI.

## Riesgos priorizados

### P0 — Demostrar que el escritorio instalado arranca y conserva interacción

El workflow contiene `npm run smoke:linux`, pero no hay evidencia de su resultado en esta revisión. El smoke debe representar una ventana empaquetada y el protocolo `study-on://`, no solo la exportación web. El límite `ErrorGlobal` captura errores durante el render de React; no reemplaza manejo de errores asíncronos, fallos de IPC, fallos al cargar el protocolo o errores del proceso principal.

**Mejoras recomendadas**

- Hacer que el smoke abra la app, espere el primer render, cambie de pestaña, pruebe una llamada IPC inocua y falle ante errores de consola no esperados o ventana vacía.
- Ejecutar el smoke en cada PR y empaquetar AppImage en un job separado. Instalar/abrir el artefacto en una distribución Linux limpia al menos en releases.
- Registrar fallos del proceso principal, renderer, carga del protocolo y promesas globales con contexto útil; ofrecer una pantalla recuperable en vez de dejar una ventana vacía.
- Añadir un chequeo de arranque en modo de desarrollo y en modo empaquetado para detectar diferencias entre ambos.

### P0 — Evitar pérdida al cerrar mientras se guarda una nota

El cuerpo de las notas tiene su propia cola y el editor difiere guardados. En `Inicio.js`, el cleanup intenta guardar contenido pendiente de forma asíncrona, pero el cierre del renderer puede ocurrir antes de que terminen las escrituras. El espejo de cierre protege el estado general, pero no es una transacción conjunta con los cuerpos de notas ni garantiza la persistencia de un Blob pendiente.

**Mejoras recomendadas**

- Implementar un protocolo de cierre: renderer informa que está listo, vacía colas de contenido/media y estado, y confirma al proceso principal; Electron espera confirmación con un límite de tiempo y muestra una opción clara si falla.
- Mantener indicador de guardado por nota y distinguir “pendiente”, “guardando”, “guardado” y “error”; no presentar guardado global como prueba de que el cuerpo y sus imágenes también terminaron.
- Hacer el guardado de cuerpo y registro de medios recuperable ante interrupción. Evitar borrar medios anteriores hasta que el cuerpo nuevo haya quedado confirmado.
- Probar cierre forzado durante escritura, reinicio inesperado y restauración de una nota que contiene imagen, tabla y fórmula.

### P1 — IndexedDB y AsyncStorage no comparten semántica transaccional

`almacenamiento.js` intenta IndexedDB y recurre a AsyncStorage, y la carga compara copias con marca temporal. Es una defensa útil, pero operaciones distribuidas entre estado principal, notas, imágenes, índice de versiones y respaldo no son atómicas. Las pruebas actuales usan adaptadores simulados para buena parte del comportamiento; no reproducen completamente transacciones, bloqueos, cuotas y cierre de IndexedDB en Chromium.

**Mejoras recomendadas**

- Añadir pruebas de integración con IndexedDB real en Chromium: apertura concurrente, transacción abortada, cuota, migración de esquema, corrupción parcial y cierre/reapertura.
- Modelar explícitamente el estado de cada escritura (confirmada, fallida, pendiente); evitar que un error de una clave secundaria se confunda con éxito global.
- Añadir migraciones versionadas de IndexedDB y pruebas desde cada versión de esquema soportada; probar downgrade/restauración con copias previas.
- Validar estructura y límites del JSON al cargar/importar y al restaurar desde GitHub: versión, cantidades máximas, tamaños, IDs únicos y referencias entre notas/medios.
- Hacer comprobaciones periódicas de integridad que detecten notas sin cuerpo, referencias a medios ausentes e imágenes sin referencia, con reparación o reporte antes de borrar.

### P1 — El temporizador tiene una ruta de persistencia aparte

El temporizador se serializa bajo una clave propia y se carga durante el arranque. Esto evita perder toda la sesión al cerrar, pero el parseo de esa clave ocurre dentro del mismo flujo que carga los datos: un temporizador corrupto puede impedir marcar la carga como segura aunque el estado principal se haya leído. También falta demostrar con pruebas de reinicio que pausa, reanudación, cuenta atrás y registro final producen una sola sesión con duración correcta.

**Mejoras recomendadas**

- Tratar el temporizador como una entidad recuperable independiente: si su JSON está corrupto, conservarlo para diagnóstico, informar del problema y permitir cargar el resto de la app.
- Persistir instantes de inicio/pausa y duración objetivo; derivar tiempo real del reloj al reanudar, sin depender de ticks acumulados.
- Añadir pruebas de contrato con reloj controlado para cierre/arranque, cambio de fecha, suspensión del equipo, pausa, stop y final de cuenta atrás; verificar que nunca se duplica el registro.
- Asegurar que un error de guardado del temporizador quede visible y no se pierda como un `console.error` solamente.

### P1 — Sincronización remota no equivale a respaldo restaurable probado

La sincronización crea un único JSON, utiliza IPC y contempla un indicador de conflicto. Las pruebas pueden simular GitHub, pero la API real incluye red intermitente, límites de tamaño, token revocado, respuestas parciales y cambios remotos simultáneos. El repositorio privado no cifra los datos y Git conserva versiones anteriores.

**Mejoras recomendadas**

- Añadir pruebas con servidor HTTP local simulado para timeout, desconexión, 401/403, 404, 409, 422, 5xx, respuesta mal formada y retry limitado.
- Antes de reemplazar datos locales, validar e hidratar el paquete remoto completo en una copia temporal y comprobar sus medios. Confirmar el cambio solo después de completar la persistencia.
- No reintentar en bucle ni sobrescribir ante un error ambiguo; aplicar backoff y mostrar qué versión se subió/descargó.
- Mostrar fecha y tamaño de la copia, estado de sincronización y advertencia de que el contenido no está cifrado; permitir excluir apuntes/medios o cifrar el backup con clave recuperable.
- Probar restaurar un respaldo real exportado por la app en un perfil limpio y comparar recuentos/contenidos antes y después.

### P1 — Sanitización del editor requiere límites y pruebas en navegador

El sanitizador usa una lista permitida de etiquetas/atributos y enlaces, lo que reduce superficie de inyección. El editor conserva operaciones DOM y contenido HTML complejo. Los tests de funciones no garantizan que el sanitizado, pegado, representación KaTeX/MathML, imágenes y edición posterior sean seguros y correctos en Chromium.

**Mejoras recomendadas**

- Construir una batería de payloads XSS para pegado/importación: atributos `on*`, URLs con esquemas, CSS, SVG/MathML, enlaces externos y estructuras anidadas. Verificar que no se ejecuta código y que el contenido permitido permanece editable.
- Probar el ciclo importar → sanear → editar → guardar → cerrar → reabrir → exportar para contenido mixto.
- Poner límites explícitos de bytes por nota, imagen y respaldo; tratar Data URLs enormes como error recuperable, no como bloqueo de la UI.
- Registrar las limitaciones del fallback de saneamiento cuando no hay DOMParser y asegurar que no se usa para persistir HTML sin una política explícita.

### P1 — El Error Boundary no cubre toda clase de fallo

`ErrorGlobal` presenta errores de render, pero una excepción en callback, una promesa rechazada, un error de carga del módulo o un fallo del proceso Electron puede ocurrir fuera de su alcance. El mensaje de error visible es útil, pero no hay evidencia aquí de un registro persistente que ayude a diagnosticar fallos al reiniciar.

**Mejoras recomendadas**

- Añadir capturas separadas para `error`, `unhandledrejection`, `uncaughtException` y `render-process-gone`, con un identificador de incidente y registro local rotativo.
- Evitar guardar notas, tokens o datos privados en los logs; redactar rutas sensibles y datos personales.
- Añadir acciones de “Copiar diagnóstico” y “Reintentar” sin perder el estado local que todavía pueda leerse.
- Definir qué errores son recuperables por módulo (por ejemplo, GitHub) y cuáles deben impedir acciones destructivas (por ejemplo, persistencia local fallida).

### P2 — Acciones destructivas y edición de sesiones necesitan recuperación comprobable

El dominio permite crear y modificar numerosos objetos relacionados: semestres, materias, proyectos, bloques, tareas, evaluaciones, notas y registros de tiempo. La complejidad de referencias puede dejar temporizadores apuntando a entidades borradas o estadísticas con duplicados si una operación se interrumpe.

**Mejoras recomendadas**

- Definir reglas de borrado por entidad: qué dependencias se borran, archivan o conservan; pedir confirmación informativa y ofrecer deshacer cuando sea posible.
- Añadir invariantes de datos después de cada mutación y al cargar: IDs únicos, fechas válidas, referencias existentes, intervalo de bloque positivo y sesión con duración no negativa.
- Probar editar/borrar/restaurar sesiones y eliminar proyecto/materia durante una sesión activa.
- Mantener operaciones agrupadas en funciones de dominio para evitar que cada pantalla actualice referencias de forma distinta.

### P2 — Cobertura de UI y accesibilidad insuficiente frente a la cantidad de interacciones

Los bloques arrastrables, resize, toolbar de notas, diálogos, calendarios y paneles tienen comportamiento dependiente de eventos y foco del navegador. Un test de cálculo de coordenadas no verifica que el usuario pueda completar la acción ni que el bloque persista luego de cambiar de vista.

**Mejoras recomendadas**

- Crear pruebas end-to-end en Electron/Chromium para: mover y alargar bloque; alternar semana/calendario; editar evaluación; usar herramientas del editor; insertar/exportar nota; tema claro/oscuro; navegación con teclado.
- Comprobar en cada flujo persistencia tras recargar y coherencia de métricas asociadas.
- Añadir labels accesibles, foco visible, manejo de teclado alternativo al arrastre y estados vacíos/error consistentes.
- Verificar ventanas pequeñas, zoom del sistema, alto contraste y desplazamiento, además del tamaño de escritorio habitual.

### P2 — Cambios pequeños pueden afectar superficies grandes

Los módulos centrales aún mezclan estado, persistencia, reglas de dominio y composición visual. El lint AST detecta problemas de sintaxis o patrones concretos, no contratos de tipos, dependencias incorrectas ni errores semánticos. Esto hace difícil localizar regresiones y aislar fallos.

**Mejoras recomendadas**

- Separar por contratos de dominio, no por trozos arbitrarios: carga/guardado, navegación, sesiones, métricas, proyectos, universidad y editor.
- Antes de extraer, añadir pruebas al comportamiento que se moverá; después, comparar los mismos casos en el nuevo módulo.
- Añadir TypeScript gradualmente a módulos de datos, IPC y contratos compartidos; evitar una conversión masiva simultánea.
- Incorporar ESLint/TypeScript con adopción gradual y CI; exigir que nuevos módulos pasen las reglas mientras se reduce deuda antigua.

### P3 — Rendimiento y degradación con datos grandes sin umbrales

El editor puede trabajar con cuerpos e imágenes grandes; el backup materializa notas y medios y genera JSON; el timeline y estadísticas recorren colecciones. No hay límites de tamaño ni objetivos medidos de latencia, memoria o número de elementos.

**Mejoras recomendadas**

- Definir presupuesto de uso: cantidad de sesiones, proyectos, notas y MB de imágenes soportados sin degradación visible.
- Medir arranque, guardado, búsqueda/render del editor y generación del backup con conjuntos de datos crecientes.
- Comprimir u omitir medios de backups automáticos cuando sea configurable; mantener respaldo manual íntegro.
- Virtualizar listas largas y separar cálculos derivados del estado de edición; optimizar solo con perfiles reproducibles.

## Plan de robustecimiento

1. **Probar Electron real en CI:** confirmar smoke actual, instrumentar fallos del renderer/proceso/protocolo y construir AppImage de forma repetible. El smoke ya comprueba IPC/preload; falta correrlo en Xvfb/CI y probar un artefacto instalado.
2. **Asegurar cierre y durabilidad:** implementado el protocolo de flush para notas pendientes, estado y temporizador con timeout y feedback. Falta prueba e2e con Chromium/IndexedDB y medios.
3. **Probar persistencia real:** se añadió prueba simulada para que el fallback no lea una copia vieja; falta IndexedDB en Chromium, cuotas, bloqueo, migraciones, corrupción, cierre y recuperación.
4. **Endurecer importación/restauración:** ya valida estructura, tipos y límites y guarda cuerpos por lote antes de instalar; falta probar rollback con fallo parcial real y validar medios en un perfil limpio.
5. **Cubrir sincronización:** ya se añadió timeout para red detenida; falta comprobar fallos HTTP/conflictos, ensayar un backup real en perfil limpio y comunicar privacidad/cifrado.
6. **Probar el editor en UI:** XSS, contenido mixto, edición y guardado tras reinicio, exportación y fórmulas.
7. **Validar reglas del dominio:** borrar/restaurar, referencias, sesiones y métricas sincronizadas con invariantes compartidas.
8. **Reducir acoplamiento y medir:** extraer servicios con pruebas, añadir tipado incremental y perfilar conjuntos grandes.

## Criterios para considerar robusta una versión

- El smoke de Linux pasa de forma reproducible en CI y en el artefacto instalable.
- Lectura/escritura corrupta, cuota agotada o desconexión no elimina ni sobrescribe automáticamente la última copia recuperable.
- Una nota con imagen/fórmula/tabla sobrevive a cierre abrupto, reinicio y restauración; el usuario ve claramente cualquier escritura pendiente o fallida.
- El temporizador se recupera con tiempo correcto y registra como máximo una sesión al detener/completar.
- Un conflicto o fallo remoto no reemplaza datos locales sin confirmación explícita y sin validar la copia completa.
- Los flujos críticos de calendario, bloques, universidad y editor tienen pruebas de interfaz que verifican interacción y persistencia.
- Logs y diagnóstico ayudan a resolver errores sin incluir token ni contenido privado.

## Conclusión

La app dispone de protecciones valiosas y una base de pruebas, pero la robustez todavía no está demostrada en los puntos que más importan: escritorio Linux instalado, persistencia coordinada de notas/media, reanudación del temporizador, restauración completa y edición real del editor. El siguiente esfuerzo debería enfocarse en pruebas de integración/end-to-end y protocolo de cierre seguro; después conviene reorganizar módulos y ampliar tipos. Añadir funciones nuevas antes de cerrar esas brechas aumentaría el área de regresión.
## Revisión funcional: proyectos universitarios

**Actualizado:** 23 de noviembre de 2026.

La revisión encontró falta de validación al crear/editar proyectos y bloques, enlaces que fallaban sin explicación, y acciones importantes ausentes en el detalle del proyecto. Se añadieron validaciones de nombre/asignatura/duplicados, fechas/duración/horas de bloques, y URLs seguras con detección de repetidos. El listado ahora permite buscar y ordenar proyectos; la ventana permite editar bloques, marcar subtareas, filtrar sesiones del mes, y organizar apuntes con búsqueda, orden por edición/creación/nombre y arrastre manual. Se añadieron carpetas con árbol, plantillas, vínculos a bloques/sesiones, guardado visible y papelera restaurable; los respaldos y la carga inicial incluyen también el cuerpo de las notas eliminadas. Las notas rápidas no se añadieron: la creación sigue solicitando nombre.

**Verificado:** 15 suites de pruebas, lint AST y exportación web pasan. Sigue pendiente la comprobación visual interactiva en Electron/Linux.

## Diagnóstico y mejoras: mapas mentales en notas

**Actualizado:** 24 de noviembre de 2026.

### Flujo actual

El botón “Insertar mapa mental” en `EditorNotas` crea un modelo en memoria. `DialogoMapaMental` permite escribir el tema central, hasta 12 ramas, hasta 6 subideas por rama y reordenar ramas con flechas. La vista previa se genera con componentes nativos. Al guardar, `crearHtmlMapaMental` convierte el modelo en HTML escapado y lo inserta en el `contentEditable`; el JSON se conserva en `data-mindmap-json`. El autoguardado existente de la nota persiste ese HTML. Un doble clic lee el atributo para reabrir el editor. El saneador de HTML filtra el atributo y los límites antes de aceptar contenido cargado o pegado.

### Hallazgos y correcciones aplicadas

- La lógica del modelo, serialización HTML y límites vivía junto al componente modal y el saneador mantenía una segunda validación manual. Se centralizó en `src/datos/mapasMentales.js`, compartida por el diálogo, la lectura y el saneamiento.
- El modelo aceptaba IDs repetidos, lo que podía causar claves React duplicadas y hacer que una edición afectara una rama equivocada. La normalización ahora asegura IDs únicos en ramas y subideas.
- Se permitía guardar el tema central vacío. Ahora la interfaz muestra el error y deshabilita guardar hasta escribir un tema válido.
- Al borrar un mapa seleccionado con Suprimir/Retroceso, el nodo desaparecía pero el cursor podía quedar fuera del editor. Ahora se crea o reutiliza un párrafo siguiente, se enfoca el editor y se coloca allí el cursor para continuar escribiendo.
- El HTML generado escapaba los textos; se mantiene esta protección y la prueba comprueba caracteres que podrían convertirse en etiquetas HTML.
- Lecturas de JSON truncado o corrupto ahora devuelven un valor seguro y el saneador rechaza el atributo con la misma regla de validación que usa el editor.

### Límites e invariantes

- Versión del formato: 1.
- Tema central: obligatorio, máximo 120 caracteres.
- Hasta 12 ramas, cada una con un máximo de 6 hijos.
- Texto de rama e hijo: máximo 120 caracteres.
- JSON serializado: máximo 150 KB como protección de entrada.
- Notas viejas sin mapa mantienen su HTML; un mapa inválido pierde el metadato estructurado y no se interpreta como un modelo confiable.

### Cobertura y pendientes

Se agregó `tests/mapasMentales.test.cjs` para valores iniciales, normalización, IDs, límites, formato corrupto, serialización segura y lectura para edición. En esta revisión pasan 16 suites, `npm run check` y el export web.

El contrato de creación/edición y guardado está probado a nivel de datos, pero aún falta automatización de interfaz Electron que inserte un mapa, lo edite con doble clic, lo borre y compruebe el cursor/guardado tras recarga. La vista previa del diálogo es una representación compacta; el documento renderiza el mapa en cajas conectadas por líneas CSS y no ofrece zoom, arrastre libre ni exportación de imagen. Esas capacidades deberían añadirse solo si se confirma que hacen falta, para no aumentar complejidad del editor.

## Diagnóstico funcional: Evaluaciones de Universidad

**Actualizado:** 24 de noviembre de 2026.

### Flujo revisado

La sección combina formulario, lista de pendientes/historial y calendario mensual. El formulario crea y edita título, tipo, fecha, asignatura y temas de preparación. El calendario marca fechas con evaluaciones, filtra el listado por día, permite crear en un día vacío y navegar al día actual. Las evaluaciones se guardan en el arreglo global `datos.evaluaciones`; al borrar un semestre, las evaluaciones vinculadas se conservan y quedan sin asignatura. Al completar una evaluación, deja de aparecer en próximas y pasa al historial.

### Hallazgos y cambios aplicados

- La asignatura se presentaba como una elección obligatoria aunque el requisito funcional era poder vincularla. Ahora se puede seleccionar **General** o una materia; una materia elegida sí se valida contra las materias activas. Esto también permite seguir editando evaluaciones conservadas al borrar su semestre.
- La etiqueta anterior afirmaba que todas las próximas pertenecían al semestre activo, pero el listado incluye evaluaciones de cualquier semestre y las generales. El subtítulo ahora describe el alcance global.
- Una fecha pasada podía pasar la validación si se enviaba cualquier `idEditando`. La excepción ahora solo aplica cuando ese ID existe realmente en los datos cargados; una edición real de una evaluación histórica sí puede conservar/corregir su fecha.
- El tipo se validaba solo si venía informado. Ahora debe corresponder a un tipo permitido.
- Un doble clic rápido en guardar podía pasar dos validaciones contra el mismo render y crear dos IDs con evaluaciones repetidas. Se añadió un bloqueo sincrónico de envío y estado visual “Guardando…”.
- El error del formulario no se limpiaba al corregir campos. Cambiar título, fecha, materia, tipo o temas limpia la advertencia anterior.
- El botón Hoy actualizaba la cuadrícula pero no la fecha del formulario abierto. Ahora ambos se mantienen sincronizados al crear; al editar, el calendario se posiciona en la fecha de esa evaluación.
- La selección de tipos ahora puede saltar de línea en pantallas estrechas, y los campos de título/temas tienen nombres accesibles.

### Validaciones e invariantes

- Título requerido, recortado y hasta 120 caracteres.
- Fecha civil válida; al crear debe ser hoy o posterior.
- Tipo perteneciente a `TIPOS_EVALUACION`.
- Temas de preparación requeridos, recortados y hasta 2000 caracteres.
- Asignatura opcional. Si existe `asignaturaId`, debe estar entre las asignaturas disponibles para esa edición; las asignaturas anteriores se preservan marcadas al editar una evaluación histórica.
- No se permiten duplicados con el mismo nombre normalizado, fecha y asignatura. La validación ignora mayúsculas/acentos, pero permite repetir el nombre en otra fecha o materia.

### Cobertura y pendientes

Se ampliaron `tests/validacionesUniversidad.test.cjs` para probar tipo obligatorio, asignatura opcional, asignatura inválida, duplicados por ámbito y rechazo de `idEditando` inexistente. En esta revisión pasan 16 suites, lint, exportación web y `git diff --check`.

Falta una prueba e2e en Electron para el recorrido completo de crear desde fecha vacía, elegir una materia, cambiar a General, editar, completar, borrar y comprobar persistencia tras recargar. La cobertura actual prueba reglas puras y el build, pero no los eventos reales/foco del formulario y la cuadrícula.
