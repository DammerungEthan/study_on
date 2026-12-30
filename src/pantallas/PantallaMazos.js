import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ChevronDown, Layers3, ListChecks, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react-native';
import { ESTILOS_BASE } from '../datos/estilos';
import { fechaKey, id } from '../datos/constantes';
import { obtenerPreguntasAprenderDisponibles, resumirMazoEstudio } from '../datos/repasoEstudio';
import { crearDiasRepasosDelAnio } from '../datos/normalizacion';
import { PanelEstudioActivo } from '../componentes/PanelEstudioActivo';
import { Divisor } from '../componentes/Divisor';
import { MapaCalorEstudio } from '../componentes/MapaCalorEstudio';
import { BotonAccion, BotonCabecera, estiloPestana } from '../componentes/ElementosBase';
import { obtenerEstiloControles } from '../datos/presentacion';
import { anioMapaPorDefecto } from '../datos/preferenciasMapa';
import { leerGruposMazosAbiertos, guardarGruposMazosAbiertos, leerMetaDiariaMazo, resumirCuotaNuevasDiaria } from '../datos/preferenciasEstudioActivo';
import { curva } from '../datos/curva';

const ANCHO_CONTEO = 44;
const vacio = { asignaturas: [], materias: [], proyectos: [], preguntas: [], historialRepasos: [] };
const MENSAJES_ESTUDIO_VALIDOS = new Set([
  tr('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.'),
  tr('Una nota importada no pertenece a esta asignatura.'),
  tr('El lote supera el límite de 5.000 tarjetas.'),
  tr('Una tarjeta duplicada cambió antes de importar. Actualiza la vista previa.'),
  tr('La nota no pertenece a esta asignatura.'),
  tr('Has alcanzado el límite de 5000 tarjetas.'),
  tr('La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.'),
  tr('La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.'),
  tr('La asignatura ya no está disponible.'),
  tr('El enunciado de tarjeta no es válido.'),
  tr('La respuesta de tarjeta no es válida.'),
  tr('La calificación de tarjeta no es válida.'),
  tr('El vínculo elegido ya no existe.'),
  tr('El mazo ya existe.'),
  tr('No hay una calificación que deshacer.'),
  tr('La materia seleccionada ya no está disponible.'),
  tr('El proyecto seleccionado ya no está disponible.')
]);
const mensajeEstudioSeguro = error => {
  // Electron antepone el nombre de la operación al mensaje original.
  const mensaje = String(error?.message || '').replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/, '');
  return MENSAJES_ESTUDIO_VALIDOS.has(mensaje) ? mensaje : tr('No se guardó el cambio. Actualiza el mazo y vuelve a intentarlo.');
};

// `fuente` son los datos vigentes; el proceso de escritorio los valida y los devuelve listos para mostrar.
export function PantallaMazos({ T, compacto, anchos, fuente, estiloControles, mazoInicial, crearPara, alCrearParaAtendido, alElegirMazo, alAbrirNota, soloMateria, onRenombrarMazo, onEliminarMazo }) {
  const [renombrando, setRenombrando] = useState(null);
  const guardarNombre = () => {
    if (!renombrando) return;
    const fallo = onRenombrarMazo(renombrando.id, renombrando.nombre);
    setRenombrando(fallo ? { ...renombrando, error: fallo } : null);
  };
  const [contexto, setContexto] = useState(vacio);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [asignaturaId, setAsignaturaId] = useState(mazoInicial || null);
  const asignaturaSeleccionadaRef = useRef(mazoInicial || null);
  const [dialogoCrearMazo, setDialogoCrearMazo] = useState(false);
  const [nombreMazoNuevo, setNombreMazoNuevo] = useState('');
  const [tipoVinculoMazo, setTipoVinculoMazo] = useState('ninguno');
  const [idVinculoMazo, setIdVinculoMazo] = useState('');
  const [errorCrearMazo, setErrorCrearMazo] = useState('');
  const [guardandoMazo, setGuardandoMazo] = useState(false);
  const [seccion, setSeccion] = useState('mazo');
  const [vista, setVista] = useState('repasar');
  const [solicitudCrearTarjeta, setSolicitudCrearTarjeta] = useState(0);
  const [anioMapa, setAnioMapa] = useState(anioMapaPorDefecto);
  const [busquedaMazos, setBusquedaMazos] = useState('');
  const [fechaHoy, setFechaHoy] = useState(() => fechaKey(new Date()));
  const [, actualizarRevisionMeta] = useState(0);
  const [ahora, setAhora] = useState(() => Date.now());
  const [gruposMazosAbiertos, setGruposMazosAbiertos] = useState(() => ({ universidad: true, proyectos: true, ...(typeof window !== 'undefined' ? leerGruposMazosAbiertos(window.localStorage) : {}) }));
  const controles = obtenerEstiloControles(estiloControles);
  const C = useMemo(() => ({
    panel: [ESTILOS_BASE.panel, { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, borderBottomWidth: 1, borderBottomColor: T.line, borderRadius: 0, shadowOpacity: 0, elevation: 0 }],
    subtle: [ESTILOS_BASE.sutil, { backgroundColor: 'transparent', borderColor: 'transparent', borderWidth: 0, borderRadius: controles.radioSutil }],
    input: [ESTILOS_BASE.entrada, { backgroundColor: T.input, borderColor: controles.bordeAcento ? T.accent : T.lineField, borderWidth: Math.max(1, controles.anchoBorde), borderRadius: controles.radioControl, color: T.text }],
    button: [ESTILOS_BASE.boton, { backgroundColor: T.accent, borderWidth: 0, borderRadius: controles.radioControl }]
  }), [T, controles]);

  const asignaturaActual = contexto.asignaturas.find(item => item.id === asignaturaId) || null;
  // Dentro de una materia solo se ven sus mazos, sin la lista general.
  const esPropio = item => !soloMateria || item.id === soloMateria.id || (item.vinculoTipo === (soloMateria.tipo || 'asignatura') && item.vinculoId === soloMateria.id);
  const mazosPropios = soloMateria ? contexto.asignaturas.filter(esPropio) : [];
  const preguntasMazo = useMemo(() => contexto.preguntas.filter(item => item.asignaturaId === asignaturaId), [contexto.preguntas, asignaturaId]);
  const pendientesMigracion = useMemo(() => {
    const ids = new Set(contexto.asignaturas.map(item => item.id));
    return contexto.preguntas.filter(item => !ids.has(item.asignaturaId));
  }, [contexto.asignaturas, contexto.preguntas]);
  const cantidades = useMemo(() => contexto.asignaturas.map(asignatura => {
    const preguntas = contexto.preguntas.filter(item => item.asignaturaId === asignatura.id);
    const resumen = resumirMazoEstudio(preguntas, asignatura.id, fechaHoy);
    return { id: asignatura.id, total: resumen.total, nuevas: resumen.nuevas, aprender: resumen.aprender.length, programadas: resumen.vencidas.length + resumen.programadas, vencidas: resumen.vencidas.length, porRepasar: resumen.vencidas.length + obtenerPreguntasAprenderDisponibles(preguntas, ahora).length };
  }), [contexto.asignaturas, contexto.preguntas, fechaHoy, ahora]);
  useEffect(() => {
    const actualizarFecha = () => { setFechaHoy(fechaKey(new Date())); setAhora(Date.now()); };
    const intervalo = setInterval(actualizarFecha, 15_000);
    return () => clearInterval(intervalo);
  }, []);
  useEffect(() => {
    const actualizar = () => actualizarRevisionMeta(revision => revision + 1);
    window.addEventListener('study-on:quota-update', actualizar);
    window.addEventListener('storage', actualizar);
    return () => { window.removeEventListener('study-on:quota-update', actualizar); window.removeEventListener('storage', actualizar); };
  }, []);
  useEffect(() => {
    if (!crearPara) return;
    setNombreMazoNuevo(tr('{0} · Tarjetas', crearPara.nombre).slice(0, 200));
    setTipoVinculoMazo(crearPara.tipo);
    setIdVinculoMazo(crearPara.id);
    setErrorCrearMazo('');
    setDialogoCrearMazo(true);
    alCrearParaAtendido?.();
  }, [crearPara?.id]);
  const consultaMazos = busquedaMazos.trim().toLocaleLowerCase('es');
  const gruposSemestre = useMemo(() => {
    const grupos = new Map();
    contexto.asignaturas.filter(item => item.vinculoTipo === 'asignatura').forEach(item => {
      const idGrupo = item.semestreId || 'sin-semestre';
      if (!grupos.has(idGrupo)) grupos.set(idGrupo, { id: idGrupo, nombre: item.semestreNombre || (idGrupo === 'sin-semestre' ? tr('Sin semestre') : tr('Semestre')), items: [] });
      grupos.get(idGrupo).items.push(item);
    });
    return [...grupos.values()];
  }, [contexto.asignaturas]);
  const mazosSinVinculo = useMemo(() => contexto.asignaturas.filter(item => item.tipoMazo !== 'proyecto' && item.vinculoTipo !== 'asignatura' && item.vinculoTipo !== 'proyecto'), [contexto.asignaturas]);
  const diasMapa = useMemo(() => crearDiasRepasosDelAnio(anioMapa, contexto.historialRepasos, asignaturaId), [anioMapa, contexto.historialRepasos, asignaturaId]);

  useEffect(() => {
    setAnioMapa(anioMapaPorDefecto());
  }, [asignaturaId]);

  const cambiarAnioMapa = anio => setAnioMapa(anio);

  const cambiarGrupoMazo = (clave, abierto) => setGruposMazosAbiertos(actual => {
    const siguiente = { ...actual, [clave]: abierto };
    if (typeof window !== 'undefined') guardarGruposMazosAbiertos(siguiente, window.localStorage);
    return siguiente;
  });

  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.updateStudyContext || !fuente) { setError(tr('No se pudieron cargar los mazos. Tus tarjetas siguen guardadas; vuelve a abrir esta sección.')); setCargando(false); return undefined; }
    let vigente = true;
    api.updateStudyContext(fuente).then(siguiente => {
      if (!vigente) return;
      setContexto(siguiente);
      const actual = asignaturaSeleccionadaRef.current;
      const disponibles = siguiente.asignaturas.filter(esPropio);
      const elegido = disponibles.some(item => item.id === actual) ? actual : disponibles[0]?.id || null;
      if (elegido !== actual) { asignaturaSeleccionadaRef.current = elegido; setSeccion('mazo'); setVista('repasar'); }
      setAsignaturaId(elegido);
    }).catch(e => {
      console.error('No se pudieron cargar los mazos.', e?.name || 'Error');
      if (vigente) setError(tr('No se pudieron cargar los mazos. Tus tarjetas siguen guardadas; vuelve a abrir esta sección.'));
    }).finally(() => { if (vigente) setCargando(false); });
    return () => { vigente = false; };
  }, [fuente]);
  useEffect(() => { alElegirMazo?.(asignaturaId); }, [asignaturaId]);

  const enviar = async accion => {
    try {
      setError('');
      return await window.electronAPI.studyAction(accion);
    } catch (e) {
      const mensaje = mensajeEstudioSeguro(e);
      console.error('Falló una acción de Estudio activo.', e?.name || 'Error');
      setError(mensaje);
      throw new Error(mensaje);
    }
  };
  const abrirDialogoMazo = () => {
    setNombreMazoNuevo('');
    setTipoVinculoMazo('ninguno');
    setIdVinculoMazo('');
    setErrorCrearMazo('');
    setDialogoCrearMazo(true);
  };
  const cerrarDialogoMazo = () => {
    if (guardandoMazo) return;
    setDialogoCrearMazo(false);
  };
  const guardarMazoNuevo = async () => {
    const nombre = nombreMazoNuevo.trim();
    if (!nombre || nombre.length > 200) { setErrorCrearMazo(tr('Escribe un nombre de hasta 200 caracteres.')); return; }
    if (tipoVinculoMazo !== 'ninguno' && !idVinculoMazo) { setErrorCrearMazo(tr('Elige la materia o el proyecto que quieres vincular.')); return; }
    const idMazo = `mazo-${Date.now().toString(36)}-${id()}`;
    const mazo = { id: idMazo, nombre, vinculoTipo: tipoVinculoMazo === 'ninguno' ? null : tipoVinculoMazo, vinculoId: tipoVinculoMazo === 'ninguno' ? null : idVinculoMazo, creadoEn: Date.now() };
    setGuardandoMazo(true);
    try {
      await enviar({ tipo: 'crear-mazo', mazo });
      asignaturaSeleccionadaRef.current = idMazo;
      setAsignaturaId(idMazo);
      setSeccion('mazo');
      setVista('repasar');
      setDialogoCrearMazo(false);
      setNombreMazoNuevo('');
      setTipoVinculoMazo('ninguno');
      setIdVinculoMazo('');
    } catch (e) {
      setErrorCrearMazo(e.message || tr('No se pudo crear el mazo. Conservamos el formulario para que lo intentes de nuevo.'));
    } finally { setGuardandoMazo(false); }
  };
  const valoresAccion = valores => ({
    asignaturaId: valores.asignatura?.id || '',
    notaId: valores.nota?.id || null,
    tema: valores.tema || '',
    pista: valores.pista || '',
    tipoEjercicio: valores.tipoEjercicio || 'recordar',
    pregunta: valores.pregunta,
    respuesta: valores.respuesta,
    imagenesPregunta: valores.imagenesPregunta || [],
    imagenesRespuesta: valores.imagenesRespuesta || [],
    oclusionesPregunta: valores.oclusionesPregunta || []
  });
  const alCrear = valores => enviar({ tipo: 'crear', valores: valoresAccion(valores) });
  const alEditar = (preguntaId, valores) => enviar({ tipo: 'editar', preguntaId, valores: valoresAccion(valores) });
  const alEliminar = preguntaId => enviar({ tipo: 'eliminar', preguntaId });
  const alCalificar = (preguntaId, resultado) => enviar({ tipo: 'calificar', preguntaId, resultado });
  const alDeshacer = preguntaId => enviar({ tipo: 'deshacer', preguntaId });
  const alImportar = (id, operaciones) => enviar({ tipo: 'importar', asignaturaId: id, operaciones });
  const seleccionarAsignatura = id => { setError(''); asignaturaSeleccionadaRef.current = id; setAsignaturaId(id); setSeccion('mazo'); setVista('repasar'); };
  const elegirPendientes = () => { setError(''); setSeccion('pendientes'); setVista('explorar'); };
  const botonNav = (titulo, icono, activo, accion, detalle, clave = titulo) => {
    const Icono = icono;
    return <Pressable key={clave} dataSet={{ studyListRow: true }} onPress={accion} accessibilityRole="button" accessibilityState={{ selected: activo }} aria-pressed={activo} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingVertical: 5, borderRadius: curva(10), backgroundColor: activo ? T.accent + '20' : 'transparent', borderWidth: 0, borderColor: 'transparent' }}><Icono size={14} color={activo ? T.accent : T.muted} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={detalle ? 1 : 2} style={{ color: T.text, fontSize: 12, lineHeight: 14, fontWeight: activo ? '800' : '600' }}>{titulo}</Text>{detalle ? <Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{detalle}</Text> : null}</View></Pressable>;
  };

  const campoNombre = () => <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
    <TextInput autoFocus selectTextOnFocus value={renombrando.nombre} maxLength={200} accessibilityLabel={tr('Nombre del mazo')} onChangeText={nombre => setRenombrando({ ...renombrando, nombre, error: '' })} onSubmitEditing={guardarNombre} onBlur={guardarNombre}
      onKeyPress={evento => { if (evento.nativeEvent.key === 'Escape') setRenombrando(null); }} style={{ minHeight: 34, minWidth: 0, paddingHorizontal: 8, borderRadius: curva(8), borderWidth: 1, borderColor: T.lineField, color: T.text, fontSize: 12 }} />
    {renombrando.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{renombrando.error}</Text> : null}
  </View>;
  const botonesMazo = (mazo, lugar) => <>
    <BotonAccion T={T} etiqueta={tr('Renombrar mazo {0}', mazo.nombre)} Icono={Pencil} onPress={() => setRenombrando({ id: mazo.id, nombre: mazo.nombre, lugar, error: '' })} />
    <BotonAccion T={T} etiqueta={tr('Eliminar mazo {0}', mazo.nombre)} Icono={Trash2} onPress={() => onEliminarMazo(mazo)} peligro />
  </>;
  const anchoMazos = anchos.de('mazos');
  return <View style={{ flex: 1, minWidth: 0 }}>
    <View style={{ flex: 1, flexDirection: compacto ? 'column' : 'row', minHeight: 0 }}>
      {!soloMateria && <>
      <View dataSet={{ studySeccion: true }} style={{ width: compacto ? '100%' : anchoMazos, height: compacto ? 260 : undefined, flexShrink: 0, borderRightWidth: compacto ? 0 : 1, borderBottomWidth: compacto ? 1 : 0, borderColor: T.line }}>
        <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}><Text accessibilityRole="header" style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>{tr('Mazos')}</Text><View dataSet={{ studyMas: true, studyVacio: !contexto.asignaturas.length ? 'true' : undefined }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Crear mazo')} Icono={Plus} onPress={() => abrirDialogoMazo()} /></View></View>
        <View style={{ flex: 1, minHeight: 0, padding: 12, paddingTop: 0, gap: 8 }}>
        <View style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, borderRadius: curva(9), backgroundColor: T.input }}><Search size={13} color={T.muted} /><TextInput dataSet={{ studySearchInput: true }} value={busquedaMazos} onChangeText={setBusquedaMazos} placeholder={tr('Buscar asignaturas o proyectos')} placeholderTextColor={T.muted} accessibilityLabel={tr('Buscar mazos')} style={{ flex: 1, minWidth: 0, color: T.text, fontSize: 12, paddingVertical: 7, outlineStyle: 'none' }} />{busquedaMazos ? <Pressable onPress={() => setBusquedaMazos('')} accessibilityRole="button" accessibilityLabel={tr('Limpiar búsqueda de mazos')} style={{ padding: 2 }}><X size={12} color={T.muted} /></Pressable> : null}</View>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <Text style={{ flex: 1, color: T.muted, fontSize: 11, fontWeight: '700' }}>{tr('Mazo')}</Text>
          {[[tr('Nuevas'), tr('Nuevas hoy'), T.accentText], [tr('Apren.'), tr('Aprender'), T.orangeText], [tr('Repaso'), tr('Por repasar'), T.accent2Text]].map(([corto, largo, color]) => <Text key={corto} title={largo} numberOfLines={1} style={{ width: ANCHO_CONTEO, textAlign: 'right', color, fontSize: 11, fontWeight: '700' }}>{corto}</Text>)}
        </View>
        <ScrollView dataSet={{ studyDeckSidebar: true }} contentContainerStyle={{ gap: 2, paddingBottom: 4 }}>
          {(() => {
            const universidadAbierta = gruposMazosAbiertos.universidad !== false || Boolean(consultaMazos);
            const proyectosAbiertos = gruposMazosAbiertos.proyectos !== false || Boolean(consultaMazos);
            const proyectos = contexto.asignaturas.filter(item => item.vinculoTipo === 'proyecto' || item.tipoMazo === 'proyecto');
            const activos = proyectos.filter(item => item.proyectoArchivado !== true);
            const archivados = proyectos.filter(item => item.proyectoArchivado === true);
            const grupoAbierto = (clave, predeterminado = false, seleccionado = false) => Boolean(consultaMazos) || (gruposMazosAbiertos[clave] ?? (seleccionado || predeterminado));
            const renderMazo = item => {
              const cantidad = cantidades.find(actual => actual.id === item.id);
              const meta = leerMetaDiariaMazo(item.id, typeof window !== 'undefined' ? window.localStorage : null);
              const cuota = resumirCuotaNuevasDiaria(contexto.historialRepasos, item.id, fechaHoy, meta);
              const nuevasDisponiblesHoy = Math.min(cantidad?.nuevas || 0, cuota.restantes);
              const activo = seccion === 'mazo' && asignaturaId === item.id;
              const conteos = [
                { etiqueta: tr('Nuevas hoy'), valor: nuevasDisponiblesHoy, color: T.accentText },
                { etiqueta: tr('Aprender'), valor: cantidad?.aprender || 0, color: T.orangeText },
                { etiqueta: tr('Por repasar'), valor: cantidad?.vencidas || 0, color: T.accent2Text }
              ];
              const descripcion = `${item.nombre}. ${conteos.map(conteo => `${conteo.etiqueta}: ${conteo.valor}`).join(', ')}`;
              if (renombrando?.id === item.id && renombrando.lugar === 'lista') return <View key={item.id} style={{ gap: 3 }}>{campoNombre()}</View>;
              return <View key={item.id} dataSet={{ studyZona: true }}><Pressable dataSet={{ studyListRow: true, studySelected: activo ? 'true' : 'false' }} onPress={() => seleccionarAsignatura(item.id)} accessibilityRole="button" accessibilityLabel={descripcion} accessibilityState={{ selected: activo }} aria-pressed={activo} title={descripcion} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderRadius: curva(10), backgroundColor: activo ? T.accent + '20' : 'transparent', borderWidth: 0, borderColor: 'transparent' }}>
                <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, color: T.text, fontSize: 12, lineHeight: 15, fontWeight: activo ? '800' : '600' }}>{item.nombre}</Text>
                {conteos.map(conteo => <Text key={conteo.etiqueta} style={{ width: ANCHO_CONTEO, textAlign: 'right', color: conteo.valor ? conteo.color : T.muted, fontSize: 12, fontWeight: conteo.valor ? '800' : '500', fontVariant: ['tabular-nums'] }}>{conteo.valor}</Text>)}
              </Pressable>
                <View dataSet={{ studyAcciones: true }} style={{ position: 'absolute', right: 3, top: 0, bottom: 0, justifyContent: 'center' }}>
                  <View style={{ flexDirection: 'row', gap: 2, borderRadius: curva(8), backgroundColor: T.panel }}>{botonesMazo(item, 'lista')}</View>
                </View>
              </View>;
            };
            const encabezadoGrupo = (clave, titulo, total, abierto, alternar, nivel = 0) => <Pressable key={clave} dataSet={{ studyDeckGroupHeading: true }} onPress={alternar} accessibilityRole="button" accessibilityState={{ expanded: abierto }} aria-expanded={abierto} style={{ minHeight: nivel ? 29 : 31, flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: nivel ? 0 : 5, paddingHorizontal: 5 + nivel * 8, borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent', boxShadow: 'none' }}><ChevronDown size={11} color={T.muted} style={{ transform: [{ rotate: abierto ? '0deg' : '-90deg' }] }} /><Text style={{ flex: 1, color: T.muted, fontSize: nivel ? 11 : 12, fontWeight: '800', letterSpacing: 0.5 }}>{titulo}</Text><Text style={{ color: T.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{total}</Text></Pressable>;
            return <>
              {encabezadoGrupo('universidad', tr('UNIVERSIDAD'), gruposSemestre.reduce((suma, grupo) => suma + grupo.items.length, 0), universidadAbierta, () => cambiarGrupoMazo('universidad', !universidadAbierta))}
              {universidadAbierta && gruposSemestre.map((grupo, indice) => {
                const items = grupo.items.filter(item => !consultaMazos || String(item.nombre || '').toLocaleLowerCase('es').includes(consultaMazos));
                const contieneSeleccion = grupo.items.some(item => item.id === asignaturaId);
                const abierto = grupoAbierto(`semestre:${grupo.id}`, contieneSeleccion || indice === gruposSemestre.length - 1);
                return <View key={grupo.id} style={{ gap: 3 }}>
                  {encabezadoGrupo(`semestre:${grupo.id}`, grupo.nombre, `${items.length}${consultaMazos ? `/${grupo.items.length}` : ''}`, abierto, () => cambiarGrupoMazo(`semestre:${grupo.id}`, !abierto), 1)}
                  {abierto && items.map(renderMazo)}
                  {abierto && consultaMazos && !items.length && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 20, paddingVertical: 4 }}>{tr('Sin coincidencias.')}</Text>}
                </View>;
              })}
              {encabezadoGrupo('proyectos', tr('PROYECTOS'), `${activos.length + archivados.length}`, proyectosAbiertos, () => cambiarGrupoMazo('proyectos', !proyectosAbiertos))}
              {proyectosAbiertos && [
                { id: 'proyectos-activos', titulo: tr('Activos'), lista: activos, predeterminado: true },
                { id: 'proyectos-archivados', titulo: tr('Archivados'), lista: archivados, predeterminado: false }
              ].map(grupo => {
                const items = grupo.lista.filter(item => !consultaMazos || String(item.nombre || '').toLocaleLowerCase('es').includes(consultaMazos));
                const abierto = grupoAbierto(grupo.id, grupo.predeterminado, grupo.lista.some(item => item.id === asignaturaId));
                return <View key={grupo.id} style={{ gap: 3 }}>
                  {encabezadoGrupo(grupo.id, grupo.titulo, `${items.length}${consultaMazos ? `/${grupo.lista.length}` : ''}`, abierto, () => cambiarGrupoMazo(grupo.id, !abierto), 1)}
                  {abierto && items.map(renderMazo)}
                  {abierto && consultaMazos && !items.length && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 20, paddingVertical: 4 }}>{tr('Sin coincidencias.')}</Text>}
                </View>;
              })}
              {mazosSinVinculo.length > 0 && <>
                {encabezadoGrupo('sin-vinculo', tr('SIN VINCULAR'), mazosSinVinculo.length, grupoAbierto('sin-vinculo', true), () => cambiarGrupoMazo('sin-vinculo', !grupoAbierto('sin-vinculo', true)))}
                {grupoAbierto('sin-vinculo', true) && mazosSinVinculo.filter(item => !consultaMazos || String(item.nombre || '').toLocaleLowerCase('es').includes(consultaMazos)).map(renderMazo)}
              </>}
            </>;
          })()}
          {!contexto.asignaturas.length && <Text style={{ color: T.muted, fontSize: 12, padding: 8 }}>{tr('Crea tu primer mazo con +.')}</Text>}
          {pendientesMigracion.length > 0 && <>{<View style={{ height: 1, backgroundColor: T.line, marginVertical: 8 }} />}{botonNav(tr('Asignar materias'), ListChecks, seccion === 'pendientes', elegirPendientes, tr('{0} tarjetas heredadas', pendientesMigracion.length))}</>}
        </ScrollView>
        </View>
      </View>
      {!compacto && <Divisor panel="mazos" etiqueta={tr('Ancho de la lista de mazos')} ancho={anchoMazos} anchos={anchos} />}
      </>}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 12 }}>
        {mazosPropios.length > 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>{mazosPropios.map(item => <Pressable key={item.id} onPress={() => seleccionarAsignatura(item.id)} accessibilityRole="tab" aria-selected={item.id === asignaturaId} style={estiloPestana(T, item.id === asignaturaId)}><Text style={{ color: item.id === asignaturaId ? T.text : T.muted, fontSize: 12, fontWeight: '700' }}>{item.nombre}</Text></Pressable>)}</View>}
        {soloMateria && !cargando && !asignaturaActual && <View style={{ alignItems: 'center', gap: 10, padding: 24 }}><Layers3 size={22} color={T.accent} /><Text style={{ color: T.muted, fontSize: 12 }}>{soloMateria.tipo === 'proyecto' ? tr('Este proyecto todavía no tiene mazo.') : tr('Esta materia todavía no tiene mazo.')}</Text><Pressable accessibilityRole="button" onPress={() => { setNombreMazoNuevo(tr('{0} · Tarjetas', soloMateria.nombre).slice(0, 200)); setTipoVinculoMazo(soloMateria.tipo || 'asignatura'); setIdVinculoMazo(soloMateria.id); setErrorCrearMazo(''); setDialogoCrearMazo(true); }} style={C.button}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Crear mazo')}</Text></Pressable></View>}
        {seccion === 'mazo' && asignaturaActual && <View dataSet={{ studyZona: true }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          {renombrando?.id === asignaturaActual.id && renombrando.lugar === 'titulo' ? campoNombre() : <View style={{ flex: 1, minWidth: 0 }}><Text accessibilityRole="header" numberOfLines={1} style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{asignaturaActual.nombre}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{cantidades.find(item => item.id === asignaturaId)?.total || 0} {cantidades.find(item => item.id === asignaturaId)?.total === 1 ? tr('tarjeta') : tr('tarjetas')}</Text></View>}
          <View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', gap: 2 }}>{botonesMazo(asignaturaActual, 'titulo')}</View>
          <BotonCabecera T={T} principal Icono={Plus} texto={tr('Crear tarjeta')} title={tr('Crear tarjeta')} style={{ minWidth: 118, minHeight: 38 }} onPress={() => setSolicitudCrearTarjeta(actual => actual + 1)} />
        </View>}
        {seccion === 'mazo' && asignaturaActual && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, borderBottomWidth: 1, borderColor: T.line }}>
          {[
            { id: 'repasar', label: tr('Repasar'), value: cantidades.find(item => item.id === asignaturaId)?.porRepasar || 0, icon: RotateCcw },
            { id: 'explorar', label: tr('Explorar'), value: cantidades.find(item => item.id === asignaturaId)?.total || 0, icon: ListChecks },
            { id: 'importar', label: tr('Importar'), value: null, icon: Layers3 }
          ].map(item => { const Icono = item.icon; const activo = vista === item.id; return <Pressable key={item.id} onPress={() => { setError(''); setVista(item.id); }} accessibilityRole="tab" accessibilityState={{ selected: activo }} aria-selected={activo} style={estiloPestana(T, activo)}><Icono size={14} color={activo ? T.accent : T.muted} /><Text style={{ color: activo ? T.text : T.muted, fontSize: 12, fontWeight: activo ? '800' : '600' }}>{item.label}</Text>{item.value !== null && <Text style={{ color: activo ? T.accentText : T.muted, fontSize: 12, fontWeight: '800' }}>{item.value}</Text>}</Pressable>; })}
        </View>}
        {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
        {cargando ? <Text style={{ color: T.muted, fontSize: 12, padding: 16 }}>{tr('Cargando tus mazos…')}</Text>
          : soloMateria && !asignaturaActual ? null
          : seccion === 'pendientes'
            ? <PanelEstudioActivo key="migracion" T={T} C={C} preguntas={contexto.preguntas} asignaturas={contexto.asignaturas} historialRepasos={contexto.historialRepasos} modoMigracion vista={vista} solicitudCrearTarjeta={solicitudCrearTarjeta} onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alDeshacer={alDeshacer} alImportar={alImportar} alAbrirNota={alAbrirNota} />
            : asignaturaActual
              ? <PanelEstudioActivo key={asignaturaId} T={T} C={C} preguntas={preguntasMazo} asignaturas={[asignaturaActual]} historialRepasos={contexto.historialRepasos} vista={vista} ocultarAsignatura solicitudCrearTarjeta={solicitudCrearTarjeta} onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alDeshacer={alDeshacer} alImportar={alImportar} alAbrirNota={alAbrirNota} />
              : <View style={[C.panel, { padding: 24, alignItems: 'center', gap: 8 }]}><Layers3 size={22} color={T.accent} /><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Selecciona un mazo')}</Text><Text style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>{tr('Elige uno en la lista o crea el primero con +.')}</Text></View>}
        {(asignaturaActual || seccion === 'pendientes') && <MapaCalorEstudio T={T} C={C} dias={diasMapa} anio={anioMapa} onCambiarAnio={cambiarAnioMapa} soloRepasos />}
      </ScrollView>
    </View>
    <Modal transparent animationType="fade" visible={dialogoCrearMazo} onRequestClose={cerrarDialogoMazo}>
      <Pressable onPress={cerrarDialogoMazo} style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#0009' }}>
        <Pressable onPress={evento => evento.stopPropagation()} dataSet={{ studyDialog: true }} style={{ alignSelf: 'center', width: '100%', maxWidth: 460, padding: 20, gap: 13, borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Layers3 size={18} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 16, fontWeight: '800' }}>{tr('Crear mazo')}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Elige un nombre y, si quieres, vincúlalo a una materia o proyecto.')}</Text></View><Pressable onPress={cerrarDialogoMazo} disabled={guardandoMazo} accessibilityRole="button" accessibilityLabel={tr('Cerrar creación de mazo')} style={{ padding: 5 }}><X size={16} color={T.muted} /></Pressable></View>
          <TextInput autoFocus value={nombreMazoNuevo} onChangeText={valor => { setNombreMazoNuevo(valor); setErrorCrearMazo(''); }} onSubmitEditing={guardarMazoNuevo} maxLength={200} placeholder={tr('Nombre del mazo')} placeholderTextColor={T.muted} accessibilityLabel={tr('Nombre del mazo')} style={[C.input, { fontSize: 13 }]} />
          <View style={{ gap: 6 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Vincular a')}</Text><select aria-label={tr('Vincular mazo a')} value={tipoVinculoMazo} onChange={evento => { setTipoVinculoMazo(evento.target.value); setIdVinculoMazo(''); setErrorCrearMazo(''); }} style={{ minHeight: 38, width: '100%', padding: '4px 8px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, fontSize: 12 }}><option value="ninguno">{tr('Sin vínculo')}</option><option value="asignatura">{tr('Materia')}</option><option value="proyecto">{tr('Proyecto')}</option></select></View>
          {tipoVinculoMazo !== 'ninguno' && <select aria-label={tipoVinculoMazo === 'asignatura' ? tr('Materia para vincular') : tr('Proyecto para vincular')} value={idVinculoMazo} onChange={evento => { setIdVinculoMazo(evento.target.value); setErrorCrearMazo(''); }} style={{ minHeight: 38, width: '100%', padding: '4px 8px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, fontSize: 12 }}><option value="">{tr('Selecciona') + ' '}{tipoVinculoMazo === 'asignatura' ? tr('una materia') : tr('un proyecto')}</option>{(tipoVinculoMazo === 'asignatura' ? contexto.materias : contexto.proyectos).map(item => <option key={item.id} value={item.id}>{item.nombre}{item.semestreNombre ? ` · ${item.semestreNombre}` : ''}{item.archivado ? tr(' · Archivado') : ''}</option>)}</select>}
          {errorCrearMazo ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorCrearMazo}</Text> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 2 }}><Pressable onPress={cerrarDialogoMazo} disabled={guardandoMazo} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 12 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Cancelar')}</Text></Pressable><Pressable onPress={guardarMazoNuevo} disabled={guardandoMazo} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 14, borderRadius: curva(9), backgroundColor: T.accent, opacity: guardandoMazo ? .65 : 1 }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{guardandoMazo ? tr('Creando…') : tr('Crear mazo')}</Text></Pressable></View>
        </Pressable>
      </Pressable>
    </Modal>
  </View>;
}
