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
- Estilo: fondo continuo, divisiones finas, pestañas subrayadas (`estiloPestana`), diálogos con radio 14. Configuración usa barra lateral agrupada y filas título/control (`ControlesAjustes.js`). Inicio agrupa en tarjetas sin borde; Apuntes usa columnas (`ColumnaCuadernos.js`) y la navegación está en `BarraLateral.js`.
- Idiomas: todo texto visible va en `tr('frase en español')`, con su traducción en los seis archivos de `src/i18n/` (en, pt, fr, de, zh, ja), o de `electron/idiomas/` para el proceso de escritorio. `tests/idiomas.test.cjs` falla si falta. No envolver valores que se guardan en los datos o se comparan: traducirlos solo al mostrarlos.
- Estado inmutable: no modificar tarjetas ni eventos en su sitio; la validación y los índices se recuerdan por objeto.
- No usar `innerText` en observadores del DOM.
- Errores: mostrarlos en la ventana que inició la acción, sin rutas ni detalles técnicos, conservando el borrador.
- Electron: mantener `sandbox`, `contextIsolation`, CSP y la lista de operaciones IPC permitidas. No cargar imágenes remotas en las notas.
- Antes de subir: revisar el diff, buscar secretos y no incluir datos personales ni correos.

## Pendiente

- Dependencias: `npm audit` avisa de problemas altos y moderados; requiere actualizar Expo y `react-native-svg` de forma coordinada.
- Repaso: evaluar FSRS, poder posponer y guardar confianza por intento.
- Plan de estudio: validar el reparto de tarjetas nuevas con uso real.
- Accesibilidad: controles sin rol y prueba con lector de pantalla.
- Temas: validar en pantallas físicas; hay varios casi iguales.
- Sincronización con GitHub: experimental y oculta; hacerla configurable o quitarla.
- Verificación manual: música, importación `.apkg`, temporizador tras suspensión, respaldo con disco lleno o sin permisos, ventana compacta.
- Mantenimiento: dividir `Inicio.js`, `electron/main.js` y `EditorNotas.js`.

## Racha

Hoy solo cuenta días con tiempo registrado. Falta decidir si un día con repasos también cuenta.
