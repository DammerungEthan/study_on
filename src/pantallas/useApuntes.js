import { tr } from '../i18n';
import { borrarContenidoNota } from '../datos/almacenamiento';
import { crearTarjetaDesdeNota, enviarAPapelera, moverNota, restaurarDeCarpeta, tituloLibre } from '../datos/apuntes';
import { CLAVE_ALMACENAMIENTO, id } from '../datos/constantes';
import { desvincularAsignaturas } from '../datos/desvincularAsignaturas';
import { validarNombreCarpetaProyecto, validarNotaProyecto } from '../datos/validacionesProyectos';

// Prepara la pantalla de apuntes abierta: `abierta` es { asignaturaId | proyectoId, notaId, crear }.
export function useApuntes({
  abierta, setAbierta, datos, setDatos, contenidosNotas, setContenidosNotas, versionContenidos,
  contenidosPendientesRef, temporizadoresNotasRef, actualizarContenidoNotaPorId,
  persistirCambioConfirmado, pedirConfirmacion, setAviso, setEstadoGuardado
}) {
  if (!abierta) return null;
  const esProyecto = Boolean(abierta.proyectoId);
  const propietarioId = abierta.proyectoId || abierta.asignaturaId;
  const buscar = origen => esProyecto
    ? (origen.proyectos || []).find(item => item.id === propietarioId)
    : (origen.semestres || []).flatMap(semestre => semestre.asignaturas || []).find(item => item.id === propietarioId);
  const propietario = buscar(datos);
  if (!propietario) return null;
  const semestre = esProyecto ? null : datos.semestres.find(item => (item.asignaturas || []).some(materia => materia.id === propietarioId));

  const cambiar = transformar => setDatos(prev => {
    const aplicar = item => item.id === propietarioId ? transformar(item) : item;
    if (esProyecto) return { ...prev, proyectos: prev.proyectos.map(item => item.id === propietarioId ? { ...transformar(item), actualizadoEn: Date.now() } : item) };
    return { ...prev, semestres: prev.semestres.map(actual => (actual.asignaturas || []).some(item => item.id === propietarioId)
      ? { ...actual, asignaturas: actual.asignaturas.map(aplicar) } : actual) };
  });
  const cambiarNota = (notaId, cambios) => cambiar(actual => ({ ...actual, notas: (actual.notas || []).map(nota => nota.id === notaId ? { ...nota, ...cambios } : nota) }));
  const seleccionar = notaId => setAbierta(actual => ({ ...actual, notaId }));

  const notas = propietario.notas || [];
  // Materias y proyectos tienen carpetas; los proyectos, además, agrupan por bloque.
  const listaCarpetas = esProyecto ? 'carpetasNotas' : 'carpetas';
  const carpetas = propietario[listaCarpetas] || [];
  const bloques = esProyecto ? propietario.bloques || [] : [];
  const nombreDeBloque = bloque => bloque.titulo || bloque.fecha || tr('Bloque');
  const grupos = [
    ...carpetas.map(carpeta => {
      const bloque = bloques.find(item => item.id === carpeta.bloqueId);
      return { id: carpeta.id, nombre: carpeta.nombre, creadoEn: carpeta.creadoEn, carpeta: true, ...(bloque ? { detalle: nombreDeBloque(bloque) } : {}) };
    }),
    ...bloques.map(bloque => ({ id: bloque.id, nombre: nombreDeBloque(bloque) }))
  ];
  const grupoDe = nota => [nota.carpetaId, nota.bloqueId].find(valor => valor && grupos.some(grupo => grupo.id === valor)) || null;
  // Campos de la nota que la colocan en un grupo.
  const ubicacion = grupoId => {
    const carpeta = carpetas.find(item => item.id === grupoId);
    if (!esProyecto) return { carpetaId: carpeta?.id || null };
    if (carpeta) return { carpetaId: carpeta.id, bloqueId: carpeta.bloqueId || null };
    return { carpetaId: null, bloqueId: bloques.some(item => item.id === grupoId) ? grupoId : null };
  };
  const notaId = notas.some(nota => nota.id === abierta.notaId) ? abierta.notaId : notas[0]?.id || null;
  const validar = (nota, idEditando) => validarNotaProyecto({ nota, proyecto: propietario, notas, idEditando });

  const comunes = {
    titulo: propietario.nombre,
    subtitulo: esProyecto ? tr('Proyecto') : `${semestre?.nombre || ''} ${tr('· Apuntes')}`.trim(),
    notas,
    papelera: propietario.notasEliminadas || [],
    grupos,
    grupoDe,
    notasHtml: esProyecto,
    orden: propietario.ordenArbol || 'manual',
    notaId,
    crearAlEntrar: abierta.crear,
    onCrearConsumido: () => setAbierta(actual => actual && { ...actual, crear: undefined }),
    onVolver: () => setAbierta(null),
    onSeleccionar: seleccionar,
    contenidoDe: nota => contenidosPendientesRef.current[nota.id] ?? contenidosNotas[nota.id] ?? nota.contenido ?? '',
    onOrden: ordenArbol => cambiar(actual => ({ ...actual, ordenArbol })),
    versionContenidos,
    onContenido: actualizarContenidoNotaPorId,
    onCrearNota: (titulo, grupoId, html) => {
      const limpio = titulo.trim();
      if (!limpio) return tr('Escribe un nombre para la nota.');
      if (notas.length >= 500 && esProyecto) return tr('Este proyecto ya tiene el máximo de 500 notas.');
      const nota = { id: id(), titulo: limpio, ...ubicacion(grupoId), colorHoja: 'blanco', formato: 'html', creadoEn: Date.now(), actualizadoEn: Date.now() };
      const error = esProyecto ? validar(nota) : '';
      if (error) return error;
      cambiar(actual => ({ ...actual, notas: [...(actual.notas || []), nota] }));
      actualizarContenidoNotaPorId(nota.id, html);
      seleccionar(nota.id);
      return '';
    },
    onTitulo: (idNota, titulo) => {
      const nota = notas.find(item => item.id === idNota);
      const error = esProyecto && nota ? validar({ ...nota, titulo }, idNota) : '';
      if (!error) cambiarNota(idNota, { titulo, actualizadoEn: Date.now() });
      return error;
    },
    onCambiarNota: cambiarNota,
    onMover: (idNota, grupoId, antesDeId) => {
      const nota = notas.find(item => item.id === idNota);
      if (!nota) return '';
      const destino = ubicacion(grupoId);
      const cambiaBloque = esProyecto && (nota.bloqueId || null) !== destino.bloqueId;
      const error = cambiaBloque ? validar({ ...nota, ...destino }, idNota) : '';
      if (error) return error;
      cambiar(actual => ({ ...actual, ordenArbol: 'manual', notas: moverNota(actual.notas || [], idNota, 'carpetaId', grupoId, antesDeId, destino) }));
      return '';
    },
    onPapelera: nota => pedirConfirmacion(tr('Mover nota a papelera'), tr('“{0}” se podrá restaurar desde la papelera.', nota.titulo || tr('Esta nota')), () => {
      const indice = notas.findIndex(item => item.id === nota.id);
      cambiar(actual => enviarAPapelera(actual, nota.id));
      if (nota.id === abierta.notaId) seleccionar((notas[indice + 1] || notas[indice - 1])?.id || null);
      setEstadoGuardado(tr('Nota movida a papelera'));
    }, tr('Mover')),
    onRestaurar: nota => {
      if (esProyecto) {
        if (notas.length >= 500) return tr('El proyecto ya tiene el máximo de 500 notas activas.');
        const { eliminadaEn, ...restaurada } = nota;
        const bloqueId = (propietario.bloques || []).some(bloque => bloque.id === restaurada.bloqueId) ? restaurada.bloqueId : null;
        const carpetaId = (propietario.carpetasNotas || []).some(carpeta => carpeta.id === restaurada.carpetaId && (carpeta.bloqueId || null) === bloqueId) ? restaurada.carpetaId : null;
        const titulo = tituloLibre(restaurada.titulo, notas.filter(item => (item.bloqueId || null) === bloqueId));
        const final = { ...restaurada, bloqueId, carpetaId, titulo };
        const error = validar(final);
        if (error) return error;
        cambiar(actual => ({ ...actual, notas: [...(actual.notas || []), final], notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id) }));
        if (titulo !== restaurada.titulo) setAviso(tr('Ya había una nota con ese nombre: se restauró como “{0}”.', titulo));
        if (restaurada.bloqueId && !bloqueId) setAviso(tr('El bloque original ya no existe. La nota se restauró en General.'));
      } else cambiar(actual => restaurarDeCarpeta(actual, nota.id));
      setEstadoGuardado(tr('Nota restaurada'));
      return '';
    },
    onEliminarPermanente: nota => pedirConfirmacion(tr('Eliminar nota permanentemente'), tr('Se borrará “{0}” y no se podrá restaurar.', nota.titulo || tr('esta nota')), () => {
      clearTimeout(temporizadoresNotasRef.current[nota.id]);
      delete temporizadoresNotasRef.current[nota.id];
      delete contenidosPendientesRef.current[nota.id];
      cambiar(actual => ({ ...actual, notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id) }));
      setDatos(prev => desvincularAsignaturas(prev, new Set(), [nota.id]));
      setContenidosNotas(actual => { const siguiente = { ...actual }; delete siguiente[nota.id]; return siguiente; });
      borrarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id).catch(error => { console.error('No se pudo limpiar el contenido de una nota eliminada.', error?.name || 'Error'); setAviso(tr('La nota se eliminó, pero parte de su contenido no se pudo limpiar del almacenamiento local.')); });
    }, undefined, {
      doble: true,
      sePierde: [[tr('Apuntes'), 1]],
      seConserva: [[tr('Tarjetas'), (datos.preguntasEstudio || []).filter(tarjeta => tarjeta.notaId === nota.id).length]]
    }),
    // Datos para abrir el mismo formulario de tarjeta que usa Mazos. Si aún no hay mazo, se crea al guardar.
    mazosTarjeta: (() => {
      const vinculados = (datos.mazosEstudio || []).filter(mazo => mazo.vinculoTipo === (esProyecto ? 'proyecto' : 'asignatura') && mazo.vinculoId === propietarioId);
      return (vinculados.length ? vinculados : [{ id: `nuevo-${propietarioId}`, nombre: propietario.nombre }]).map(mazo => ({ id: mazo.id, nombre: mazo.nombre, notas: propietario.notas || [], tipoMazo: 'personal' }));
    })(),
    preguntasTarjeta: datos.preguntasEstudio || [],
    historialTarjeta: datos.historialRepasosEstudio || [],
    onCrearTarjeta: async ({ asignatura, nota, ...campos }) => {
      await persistirCambioConfirmado(prev => {
        const actual = buscar(prev);
        if (!actual) throw new Error(tr('No se guardó el cambio. Comprueba los datos y actualiza el mazo.'));
        return crearTarjetaDesdeNota(prev, { ...campos, tipo: esProyecto ? 'proyecto' : 'asignatura', propietarioId, nombre: actual.nombre, mazoId: asignatura?.id, notaId: nota?.id }).datos;
      });
    }
  };
  return {
    ...comunes,
    carpetas: true,
    onCrearCarpeta: () => {
      let numero = carpetas.length + 1;
      while (carpetas.some(carpeta => carpeta.nombre === tr('Carpeta {0}', numero))) numero += 1;
      const carpeta = { id: id(), nombre: tr('Carpeta {0}', numero), creadoEn: Date.now(), ...(esProyecto ? { bloqueId: null } : {}) };
      const error = validarNombreCarpetaProyecto({ nombre: carpeta.nombre, carpetas });
      if (error) return { error };
      cambiar(actual => ({ ...actual, [listaCarpetas]: [...(actual[listaCarpetas] || []), carpeta] }));
      return carpeta;
    },
    onRenombrarCarpeta: (carpetaId, nombre) => {
      const error = validarNombreCarpetaProyecto({ nombre, carpetas, idEditando: carpetaId });
      if (!error) cambiar(actual => ({ ...actual, [listaCarpetas]: actual[listaCarpetas].map(carpeta => carpeta.id === carpetaId ? { ...carpeta, nombre: nombre.trim() } : carpeta) }));
      return error;
    },
    onEliminarCarpeta: carpetaId => pedirConfirmacion(tr('Eliminar carpeta'), tr('Las notas de la carpeta se moverán a la lista principal.'), () => cambiar(actual => ({
      ...actual,
      [listaCarpetas]: (actual[listaCarpetas] || []).filter(carpeta => carpeta.id !== carpetaId),
      notas: (actual.notas || []).map(nota => nota.carpetaId === carpetaId ? { ...nota, carpetaId: null } : nota)
    }))),
    onOrdenarCarpetas: (origenId, destinoId) => cambiar(actual => {
      const lista = [...(actual[listaCarpetas] || [])];
      const origen = lista.findIndex(carpeta => carpeta.id === origenId);
      const destino = lista.findIndex(carpeta => carpeta.id === destinoId);
      if (origen < 0 || destino < 0) return actual;
      const [movida] = lista.splice(origen, 1);
      lista.splice(destino, 0, movida);
      return { ...actual, [listaCarpetas]: lista, ordenArbol: 'manual' };
    })
  };
}
