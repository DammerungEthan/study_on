// Reparte un apunte en hojas tamaño carta sin tocar su contenido: los cortes son
// flotantes colocados antes del texto, y el navegador hace que cada línea,
// tabla o fórmula los salte. Las medidas son las mismas que usa el PDF.
export const HOJA = { ancho: 816, alto: 1056, margen: 67, separacion: 20 };
export const ALTO_UTIL = HOJA.alto - HOJA.margen * 2;
const CORTE = HOJA.margen * 2 + HOJA.separacion;
const PASO = ALTO_UTIL + CORTE;
const MAX_HOJAS = 500;

export const hojaDe = posicion => Math.max(1, Math.floor(Math.max(0, posicion) / PASO) + 1);
// Hojas que ocupa un contenido que acaba en `final`. Si acaba en la separación,
// es que aún falta el corte que empuja esa línea a la hoja siguiente.
export const hojasNecesarias = final => {
  const ultimo = Math.max(0, final - 1);
  return Math.min(MAX_HOJAS, Math.floor(ultimo / PASO) + 1 + (ultimo % PASO >= ALTO_UTIL ? 1 : 0));
};
export const altoDeHojas = hojas => hojas * HOJA.alto + (hojas - 1) * HOJA.separacion;
// Alto de un salto manual para llegar al final de su hoja.
export const altoDeSalto = posicion => Math.max(0, ALTO_UTIL - Math.max(0, posicion) % PASO);

const ponerCortes = (cortes, hojas) => {
  while (cortes.children.length > (hojas - 1) * 2) cortes.lastChild.remove();
  while (cortes.children.length < (hojas - 1) * 2) {
    const columna = document.createElement('div');
    columna.className = 'hoja-columna';
    const corte = document.createElement('div');
    corte.className = 'hoja-corte';
    corte.append(document.createElement('span'));
    cortes.append(columna, corte);
  }
};

export const posicionEnHojas = (rectangulo, marco) => {
  const caja = marco.getBoundingClientRect();
  return (rectangulo.top - caja.top) / (caja.height / marco.offsetHeight || 1) - HOJA.margen;
};

export const paginar = (marco, cortes, editor) => {
  const escala = marco.getBoundingClientRect().height / marco.offsetHeight || 1;
  const alto = nodo => nodo.getBoundingClientRect().height / escala;
  // Lo que no cabe en una hoja se deja partir; lo demás pasa entero a la siguiente.
  editor.querySelectorAll('[data-larga]').forEach(nodo => nodo.removeAttribute('data-larga'));
  const largos = [...editor.querySelectorAll('table,.formula-matematica,.study-mindmap')].filter(nodo => alto(nodo) > ALTO_UTIL);
  largos.forEach(nodo => nodo.setAttribute('data-larga', 'true'));
  largos.forEach(tabla => tabla.querySelectorAll('tr').forEach(fila => { if (alto(fila) > ALTO_UTIL) fila.setAttribute('data-larga', 'true'); }));
  const saltos = editor.querySelectorAll('hr[data-salto-pagina]');
  let hojas = cortes.children.length / 2 + 1;
  for (let vuelta = 0; vuelta < 30; vuelta += 1) {
    saltos.forEach(salto => {
      salto.style.height = '0px';
      salto.style.height = `${altoDeSalto(posicionEnHojas(salto.getBoundingClientRect(), marco))}px`;
    });
    const ultimo = editor.lastElementChild;
    const final = ultimo ? posicionEnHojas(ultimo.getBoundingClientRect(), marco) + alto(ultimo) : 0;
    const nuevas = hojasNecesarias(final);
    // Al quitar un corte de más el texto no cambia; al añadirlo, sí: se vuelve a medir.
    if (nuevas === hojas) break;
    const menos = nuevas < hojas;
    hojas = nuevas;
    ponerCortes(cortes, hojas);
    marco.style.height = `${altoDeHojas(hojas)}px`;
    if (menos && !saltos.length) break;
  }
  marco.style.height = `${altoDeHojas(hojas)}px`;
  return hojas;
};
