# Study On — guía de trabajo

Escritorio de estudio para Linux (Expo + Electron). Los datos son locales y portables. El objetivo es ayudar a recordar a largo plazo y cumplir compromisos académicos, no medir horas.

## Comandos

- `npm run dev:linux`: desarrollo.
- `npm test`, `npm run check`, `npm run smoke:linux`: verificación antes de dar algo por terminado.
- `npm run build:linux`: AppImage. Solo cuando el mantenedor lo pida.

## Reglas

- Probar en la app los cambios de interfaz; las pruebas no detectan fallos visuales ni de interacción.
- Respaldos: todo JSON de una versión publicada debe importarse en la siguiente. Cada versión añade su archivo a `tests/fixtures/`; los anteriores no se editan. Solo datos inventados.
- Respaldo con contraseña (`src/datos/cifradoRespaldo.js`): los archivos ya exportados deben seguir abriéndose. Si cambian los parámetros, sube `version` y conserva la lectura de la anterior. No guardar ni registrar contraseñas.
- Colores: se generan en `src/datos/temas.js`. No escribir hex sueltos en los componentes. No afirmar que un color mejora la concentración o la memoria.
- Estilo: fondo continuo, divisiones finas, pestañas subrayadas (`estiloPestana`), diálogos con `Dialogo` (sus esquinas siguen el estilo de controles). Configuración usa barra lateral agrupada y filas título/control (`ControlesAjustes.js`). Inicio separa sus secciones con líneas, sin bloques rellenos; Apuntes usa columnas (`ColumnaCuadernos.js`) y la navegación está en `BarraLateral.js`.
- Idiomas: todo texto visible va en `tr('frase en español')`, con su traducción en los seis archivos de `src/i18n/` (en, pt, fr, de, zh, ja), o de `electron/idiomas/` para el proceso de escritorio. `tests/idiomas.test.cjs` falla si falta. No envolver valores que se guardan en los datos o se comparan: traducirlos solo al mostrarlos.
- Columnas ajustables: usar `Divisor` y declarar sus límites en `src/datos/anchosPaneles.js`. Los anchos son una preferencia del equipo y no van en los respaldos.
- Mazos es una sección de la ventana principal; sus acciones pasan por la validación de `electron/estudio-activo.cjs`.
- Universidad y Proyectos comparten esquema: columna de elementos (`ColumnaMaterias` / `ColumnaProyectos`), tercera columna con General, Mazos y notas (`PantallaApuntes` con `accesos`), y todo se abre sin salir de la pantalla. Un cambio en una va también en la otra.
- Barra de apuntes: una sola línea; qué botones caben lo decide `datos/barraEditor.js` y el resto va a «Más opciones». Un botón nuevo se declara ahí.
- Fórmulas y formas salen de `datos/catalogoFormulas.js` y `datos/formas.js`; las formas se insertan como PNG para que viajen en los respaldos.
- Figuras editables (`datos/figura.js`, `DialogoFigura`): la imagen lleva su descripción en `data-figura`; las ya guardadas deben seguir abriéndose. Las funciones se leen con `datos/expresion.js`, nunca con `eval`.
- Bloques de código: `pre[data-lenguaje]`; los colores son resaltados CSS (`datos/codigoNota.js`), no etiquetas dentro de la nota.
- Atajos de escritura: se reconocen en `datos/atajosMarkdown.js`; al añadir uno, incluirlo en `datos/ayudaEditor.js` (Configuración → Editor de apuntes).
- «Acerca de»: al publicar, cambiar `FECHA_ACTUALIZACION`. La consulta de versiones solo pide la última publicación a GitHub, sin datos del usuario.
- Las fuentes de KaTeX no van en `dist/`: las sirve `electron/main.js` desde `node_modules/katex`.
- Crear una tarjeta usa siempre el formulario completo de `PanelEstudioActivo` (desde una nota: clic derecho, prop `borrador`). No hacer formularios reducidos aparte.
- Ventanas: título con ✕ arriba y, al pie, «Cancelar» y luego la acción, a la derecha (`PieDialogo` / `BotonDialogo`).
- Borrados importantes: `pedirConfirmacion(…, { doble: true, sePierde, seConserva })`, con los conteos de `src/datos/resumenBorrado.js`. Un borrado nuevo que pierda contenido debe usarlo.
- Acciones de una fila: `BotonAccion` dentro de un bloque `studyAcciones`, en una fila marcada `studyZona`; aparecen al pasar el ratón o con el teclado. Los «+» de sección igual (`studyMas` / `studySeccion`). Los botones principales con texto quedan siempre visibles.
- Imágenes de apuntes: no borrar durante la sesión las que pasaron por el editor (Deshacer y Pegar pueden devolverlas); la limpieza completa se hace al arrancar. Una imagen perdida no debe impedir exportar el resto.
- Estado inmutable: no modificar tarjetas ni eventos en su sitio; la validación y los índices se recuerdan por objeto.
- No usar `innerText` en observadores del DOM.
- Hojas de apuntes: el reparto está en `src/datos/paginasNota.js` y usa las mismas medidas que el PDF; si se cambia letra, márgenes o espaciado, comprobar que ambos dan las mismas hojas.
- Editor de apuntes: los cambios de bloques, listas, pegado y borrado van por `src/datos/documentoNota.js`; no usar `formatBlock`, `insertHTML` ni las listas de `execCommand`, que anidan bloques. Todo formato nuevo de la barra debe estar permitido en `src/datos/seguridad.js` o se pierde al reabrir la nota.
- Errores: mostrarlos en la ventana que inició la acción, sin rutas ni detalles técnicos, conservando el borrador.
- Electron: mantener `sandbox`, `contextIsolation`, CSP y la lista de operaciones IPC permitidas. No cargar imágenes remotas en las notas.
- Antes de subir: revisar el diff, buscar secretos y no incluir datos personales ni correos.

- Esquinas: usar `curva(n)` de `src/datos/curva.js`, nunca un `borderRadius` fijo; también en círculos e interruptores (con bordes rectos son cuadrados).
- Clic derecho: `MenuFilas` construye el menú con los `BotonAccion` de la fila (`data-study-zona` o `data-study-seccion`). Toda fila nueva con acciones los usa; las que no caben van en un contenedor oculto.
- Botones de cabecera: `BotonCabecera`; no crear botones rellenos sueltos.
- Festivos: `electron/festivos.cjs` (`date-holidays`, datos CC BY-SA 4.0 atribuidos en «Acerca de» y README). La interfaz usa `useFestivos`.
- Apuntes: materias y proyectos tienen carpetas (`carpetas` / `carpetasNotas`); los proyectos además agrupan por bloque.
- Licencia: propietaria, todos los derechos reservados desde la 1.7.0 (`LICENSE`). No añadir dependencias con licencias copyleft (GPL, AGPL) que obliguen a publicar el programa. La ficha «Acerca de» toma la versión de `package.json`.
- Zona de clic: `estilosWeb.js` amplía a 24 px los botones pequeños; no duplicarlo con `hitSlop` ni ocultar su desbordamiento.

## Fallos conocidos (revisión del 30-12-2026, sin arreglar)

- `Ctrl + 1–4` se anuncia en Configuración → Accesibilidad (`PanelConfiguracion.js`), pero no hay código que lo atienda. La prueba de humo (`electron/main.js`) pasa igual porque solo busca el nombre de la sección, que siempre está en el menú lateral: debe comprobar `data-study-active-page`.
- Calendario, cuadrícula semanal: dos eventos a la misma hora se pintan uno encima del otro y no se leen.
- `Ctrl + Tab` se detiene en Apuntes: el foco cae en el buscador y el atajo se ignora mientras se escribe.
- «Pestaña al abrir» no ofrece Apuntes ni Mazos (`normalizacion.js`, `electron/configuracion.cjs`, `PanelConfiguracion.js`).
- El orden de `Ctrl + Tab` no sigue el del menú lateral.
- Crear usa tres formatos: panel lateral (tareas, eventos), ventana centrada (mazos, tarjetas) y formulario en la página (evaluaciones).
- Quitar una canción usa `window.confirm` en vez de `Dialogo` (`ReproductorMusica.js`).
- Con bordes rectos, los círculos para completar evaluaciones siguen redondos (`PanelUniversidad.js`).
- Importar tarjetas: «CSV/TXT» y «.apkg Anki» no parecen botones.
- Proyectos dice «Toca un día vacío»; en el resto de la app se usa «Pulsa».

## Mejoras propuestas

- Atajos `Ctrl + 1–6` en el orden del menú lateral.
- Mostrar lado a lado los eventos que coinciden.
- Un mismo tipo de ventana para crear cualquier cosa (cambio grande; dejarlo para después).

## Pendiente

- Sin repasar en la revisión del 30-12-2026: editor de apuntes, otros idiomas y temas oscuros.
- Dependencias: `npm audit` avisa de problemas altos y moderados; requiere actualizar Expo y `react-native-svg` de forma coordinada.
- Repaso: evaluar FSRS, poder posponer y guardar confianza por intento.
- Plan de estudio: validar el reparto de tarjetas nuevas con uso real.
- Accesibilidad: controles sin rol y prueba con lector de pantalla.
- Idiomas: falta que hablantes nativos revisen las traducciones.
- Apuntes: la hoja solo admite tamaño carta y un título puede quedar solo al final de una hoja.
- Temas: validar en pantallas físicas; hay varios casi iguales.
- Sincronización con GitHub: experimental y oculta; hacerla configurable o quitarla.
- Verificación manual: música, importación `.apkg` (el selector se abre ahora desde la ventana principal), temporizador tras suspensión, respaldo con disco lleno o sin permisos, ventana compacta.
- Mantenimiento: dividir `Inicio.js`, `electron/main.js` y `EditorNotas.js`.

## Racha

Hoy solo cuenta días con tiempo registrado. Falta decidir si un día con repasos también cuenta.
