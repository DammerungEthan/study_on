import { tr } from '../i18n';

// Catálogo de la ventana de fórmulas. Las categorías con nombre muestran el
// rótulo bajo cada muestra; las de símbolos, solo el signo.
const con = lista => lista.map(([nombre, latex]) => ({ nombre, latex }));
const signos = lista => lista.map(latex => ({ latex }));

export const CATEGORIAS_FORMULA = [
  { id: 'basicas', nombre: tr('Básicas'), plantillas: con([
    [tr('Fracción'), '\\frac{a}{b}'], [tr('Raíz cuadrada'), '\\sqrt{x}'], [tr('Raíz enésima'), '\\sqrt[n]{x}'], [tr('Potencia'), 'x^{n}'],
    [tr('Subíndice'), 'x_{i}'], [tr('Sumatoria'), '\\sum_{i=1}^{n} x_i'], [tr('Productorio'), '\\prod_{i=1}^{n} x_i'], [tr('Integral'), '\\int_{a}^{b} f(x)\\,dx'],
    [tr('Límite'), '\\lim_{x\\to 0} f(x)'], [tr('Derivada'), '\\frac{d}{dx} f(x)'], [tr('Vector'), '\\vec{v}'], [tr('Promedio'), '\\bar{x}'],
    [tr('Paréntesis'), '\\left( x \\right)'], [tr('Valor absoluto'), '\\left| x \\right|'], [tr('Norma'), '\\left\\lVert v \\right\\rVert'], [tr('Llave inferior'), '\\underbrace{x}_{n}']
  ]) },
  { id: 'matrices', nombre: tr('Matrices y sistemas'), plantillas: con([
    [tr('Matriz con corchetes'), '\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}'], [tr('Matriz con paréntesis'), '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],
    [tr('Matriz 3×3'), '\\begin{bmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{bmatrix}'], [tr('Determinante'), '\\begin{vmatrix} a & b \\\\ c & d \\end{vmatrix}'],
    [tr('Vector columna'), '\\begin{pmatrix} x \\\\ y \\\\ z \\end{pmatrix}'], [tr('Matriz identidad'), 'I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}'],
    [tr('Función por casos'), 'f(x)=\\begin{cases} a & x>0 \\\\ b & x\\le 0 \\end{cases}'], [tr('Sistema de ecuaciones'), '\\left\\{ \\begin{aligned} ax+by &= c \\\\ dx+ey &= f \\end{aligned} \\right.'],
    [tr('Ecuaciones alineadas'), '\\begin{aligned} y &= (x+1)^2 \\\\ &= x^2+2x+1 \\end{aligned}']
  ]) },
  { id: 'calculo', nombre: tr('Cálculo'), plantillas: con([
    [tr('Definición de derivada'), "f'(x)=\\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}"], [tr('Regla del producto'), "(uv)'=u'v+uv'"],
    [tr('Regla del cociente'), "\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^2}"], [tr('Regla de la cadena'), '\\frac{dy}{dx}=\\frac{dy}{du}\\cdot\\frac{du}{dx}'],
    [tr('Teorema fundamental'), '\\int_{a}^{b} f(x)\\,dx = F(b)-F(a)'], [tr('Integración por partes'), '\\int u\\,dv = uv - \\int v\\,du'],
    [tr('Límite notable'), '\\lim_{x\\to 0}\\frac{\\sin x}{x}=1'], [tr('Número e'), 'e=\\lim_{n\\to\\infty}\\left(1+\\frac{1}{n}\\right)^{n}'],
    [tr('Serie de Taylor'), 'f(x)=\\sum_{n=0}^{\\infty}\\frac{f^{(n)}(a)}{n!}(x-a)^n'], [tr('Serie geométrica'), '\\sum_{n=0}^{\\infty} r^n=\\frac{1}{1-r}'],
    [tr('Derivada parcial'), '\\frac{\\partial f}{\\partial x}'], [tr('Gradiente'), '\\nabla f=\\left(\\frac{\\partial f}{\\partial x},\\frac{\\partial f}{\\partial y}\\right)'],
    [tr('Integral doble'), '\\iint_{R} f(x,y)\\,dA'], [tr('Integral de línea cerrada'), '\\oint_{C} \\vec{F}\\cdot d\\vec{r}']
  ]) },
  { id: 'algebra', nombre: tr('Álgebra y trigonometría'), plantillas: con([
    [tr('Fórmula cuadrática'), 'x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}'], [tr('Binomio al cuadrado'), '(a+b)^2=a^2+2ab+b^2'], [tr('Diferencia de cuadrados'), 'a^2-b^2=(a-b)(a+b)'],
    [tr('Teorema del binomio'), '(a+b)^n=\\sum_{k=0}^{n}\\binom{n}{k}a^{n-k}b^k'], [tr('Logaritmo de un producto'), '\\log(xy)=\\log x+\\log y'], [tr('Cambio de base'), '\\log_b x=\\frac{\\ln x}{\\ln b}'],
    [tr('Teorema de Pitágoras'), 'c^2=a^2+b^2'], [tr('Identidad pitagórica'), '\\sin^2\\theta+\\cos^2\\theta=1'],
    [tr('Seno de una suma'), '\\sin(a+b)=\\sin a\\cos b+\\cos a\\sin b'], [tr('Coseno de una suma'), '\\cos(a+b)=\\cos a\\cos b-\\sin a\\sin b'],
    [tr('Ley de senos'), '\\frac{a}{\\sin A}=\\frac{b}{\\sin B}=\\frac{c}{\\sin C}'], [tr('Ley de cosenos'), 'c^2=a^2+b^2-2ab\\cos C'], [tr('Identidad de Euler'), 'e^{i\\pi}+1=0']
  ]) },
  { id: 'fisica', nombre: tr('Física'), plantillas: con([
    [tr('Velocidad media'), 'v=\\frac{\\Delta x}{\\Delta t}'], [tr('Posición con aceleración'), 'x=x_0+v_0t+\\tfrac{1}{2}at^2'], [tr('Velocidad sin el tiempo'), 'v^2=v_0^2+2a\\,\\Delta x'],
    [tr('Segunda ley de Newton'), '\\vec{F}=m\\vec{a}'], [tr('Gravitación universal'), 'F=G\\frac{m_1m_2}{r^2}'], [tr('Cantidad de movimiento'), '\\vec{p}=m\\vec{v}'],
    [tr('Energía cinética'), 'E_c=\\tfrac{1}{2}mv^2'], [tr('Energía potencial'), 'E_p=mgh'], [tr('Trabajo'), 'W=\\int \\vec{F}\\cdot d\\vec{r}'],
    [tr('Gas ideal'), 'PV=nRT'], [tr('Ley de Coulomb'), 'F=k\\frac{q_1q_2}{r^2}'], [tr('Ley de Ohm'), 'V=IR'], [tr('Potencia eléctrica'), 'P=VI'],
    [tr('Ley de Gauss'), '\\oint \\vec{E}\\cdot d\\vec{A}=\\frac{Q}{\\varepsilon_0}'], [tr('Ley de Faraday'), '\\mathcal{E}=-\\frac{d\\Phi_B}{dt}'], [tr('Onda'), 'v=\\lambda f'],
    [tr('Energía de un fotón'), 'E=hf'], [tr('Masa y energía'), 'E=mc^2'], [tr('Ecuación de Schrödinger'), 'i\\hbar\\frac{\\partial}{\\partial t}\\Psi=\\hat{H}\\Psi']
  ]) },
  { id: 'estadistica', nombre: tr('Estadística'), plantillas: con([
    [tr('Media'), '\\bar{x}=\\frac{1}{n}\\sum_{i=1}^{n}x_i'], [tr('Varianza'), 's^2=\\frac{1}{n-1}\\sum_{i=1}^{n}(x_i-\\bar{x})^2'], [tr('Desviación estándar'), '\\sigma=\\sqrt{\\frac{1}{N}\\sum_{i=1}^{N}(x_i-\\mu)^2}'],
    [tr('Combinaciones'), '\\binom{n}{k}=\\frac{n!}{k!\\,(n-k)!}'], [tr('Permutaciones'), 'P(n,k)=\\frac{n!}{(n-k)!}'], [tr('Probabilidad condicional'), 'P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}'],
    [tr('Teorema de Bayes'), 'P(A\\mid B)=\\frac{P(B\\mid A)\\,P(A)}{P(B)}'], [tr('Distribución normal'), 'f(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}']
  ]) },
  { id: 'griego', nombre: tr('Letras griegas'), simbolos: true, plantillas: signos([
    '\\alpha', '\\beta', '\\gamma', '\\delta', '\\epsilon', '\\varepsilon', '\\zeta', '\\eta', '\\theta', '\\iota', '\\kappa', '\\lambda', '\\mu', '\\nu', '\\xi', '\\pi', '\\rho', '\\sigma', '\\tau', '\\upsilon', '\\phi', '\\varphi', '\\chi', '\\psi', '\\omega',
    '\\Gamma', '\\Delta', '\\Theta', '\\Lambda', '\\Xi', '\\Pi', '\\Sigma', '\\Phi', '\\Psi', '\\Omega'
  ]) },
  { id: 'simbolos', nombre: tr('Símbolos'), simbolos: true, plantillas: signos([
    '\\pm', '\\mp', '\\times', '\\div', '\\cdot', '\\ast', '\\circ', '=', '\\ne', '\\approx', '\\equiv', '\\sim', '\\propto', '<', '>', '\\le', '\\ge', '\\ll', '\\gg',
    '\\to', '\\leftarrow', '\\leftrightarrow', '\\Rightarrow', '\\Leftarrow', '\\Leftrightarrow', '\\mapsto', '\\uparrow', '\\downarrow',
    '\\in', '\\notin', '\\subset', '\\subseteq', '\\supset', '\\cup', '\\cap', '\\setminus', '\\emptyset', '\\mathbb{N}', '\\mathbb{Z}', '\\mathbb{Q}', '\\mathbb{R}', '\\mathbb{C}',
    '\\forall', '\\exists', '\\neg', '\\land', '\\lor', '\\therefore', '\\because',
    '\\infty', '\\partial', '\\nabla', '\\int', '\\sum', '\\prod', '\\angle', '\\perp', '\\parallel', '\\triangle', '^{\\circ}', '\\hbar', '\\ell', '\\%'
  ]) }
];
