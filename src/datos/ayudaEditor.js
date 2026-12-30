// Lo que enseña Configuración → Editor de apuntes. Cada fila: [se escribe o pulsa, qué hace].
import { tr } from '../i18n';

export const AYUDA_EDITOR = [
  { titulo: tr('El menú «/»'), detalle: tr('Escriba / al principio de una línea o tras un espacio. Siga escribiendo para filtrar, elija con las flechas y pulse Intro.'), filas: [
    ['/', tr('Abre el menú con todo lo que se puede insertar')], [tr('/código'), tr('Bloque de código')], [tr('/gráfica'), tr('Plano para graficar funciones')], [tr('/fórmula'), tr('Editor de fórmulas')], ['/tabla', tr('Tabla')]
  ] },
  { titulo: tr('Texto, mientras escribe'), detalle: tr('Al principio de una línea, seguido de un espacio. Ctrl+Z deshace la conversión y deja lo que escribió.'), filas: [
    ['#  ##  ###', tr('Título 1, 2 y 3')], ['-  o  *', tr('Lista con viñetas')], ['1.', tr('Lista numerada')], ['[]  [x]', tr('Lista de tareas')], ['>', tr('Cita')], [`---  + ${tr('Intro')}`, tr('Línea divisoria')], [`\`\`\`js  + ${tr('Intro')}`, tr('Bloque de código en ese lenguaje')], [`$$  + ${tr('Intro')}`, tr('Editor de fórmulas')]
  ] },
  { titulo: tr('Formato dentro de la línea'), filas: [
    [tr('**negrita**'), tr('Negrita')], [tr('*cursiva*  o  _cursiva_'), tr('Cursiva')], [tr('~~tachado~~'), tr('Tachado')], [tr('==resaltado=='), tr('Resaltado')], [tr('`código`'), tr('Código en la línea')], [tr('[texto](https://…)'), tr('Enlace')], ['->  <-  =>  <=  >=  !=  +-', '→  ←  ⇒  ≤  ≥  ≠  ±']
  ] },
  { titulo: tr('Fórmulas'), detalle: tr('Se escriben en LaTeX y se dibujan al cerrar el signo. Doble clic para corregirlas.'), filas: [
    ['$x^2$', tr('Fórmula dentro de la línea')], ['$$ \\int_0^1 x\\,dx $$', tr('Fórmula centrada')], ['\\frac{a}{b}', tr('Fracción')], ['\\sqrt{x}', tr('Raíz')], ['x^{n}  x_{i}', tr('Potencia y subíndice')], ['\\sum  \\int  \\lim', tr('Sumatorio, integral y límite')], ['\\alpha  \\beta  \\pi', tr('Letras griegas')]
  ] },
  { titulo: tr('Formas y gráficas'), detalle: tr('Botón de formas de la barra, o /gráfica y /forma.'), filas: [
    ['x^2 - 3', tr('En «y =» se escribe la función como en clase: también 2sen(x), sqrt(x), 1/x, e^x')], [tr('Doble clic'), tr('Vuelve a editar una figura ya insertada')], [tr('Arrastrar'), tr('Mueve puntos y elementos; con Alt, sin ajustar a la cuadrícula')], [tr('Rueda'), tr('Acerca o aleja el plano')], [tr('Flechas, Supr, Ctrl+Z'), tr('Mover, borrar y deshacer en el lienzo')]
  ] },
  { titulo: tr('Bloques de código'), detalle: tr('Elija el lenguaje en la barra que aparece sobre el apunte para ver los colores.'), filas: [
    [tr('Tab  /  Mayús+Tab'), tr('Aumentar o quitar sangría')], [tr('Intro'), tr('Línea nueva con la misma sangría')], [`Ctrl+${tr('Intro')}`, tr('Salir del bloque')], [`Escape, Tab`, tr('Salir del editor con el teclado')]
  ] },
  { titulo: tr('Teclado'), filas: [
    ['Ctrl+B / I / U', tr('Negrita, cursiva y subrayado')], ['Ctrl+Shift+X', tr('Tachado')], ['Ctrl+Alt+0…3', tr('Texto normal y títulos')], ['Ctrl+Shift+7 / 8 / 9', tr('Lista numerada, con viñetas y de tareas')], [`Ctrl+${tr('Intro')}`, tr('Salto de página; en una tarea, marcarla')], ['Ctrl+Shift+M', tr('Insertar fórmula matemática')], ['Ctrl+Shift+V', tr('Pegar sin formato')], ['Ctrl+F', tr('Buscar y reemplazar')], ['Ctrl+Z / Ctrl+Y', tr('Deshacer y rehacer')], ['Alt+F10', tr('Ir a la barra de herramientas')]
  ] }
];
