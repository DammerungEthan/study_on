import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowLeft, ChevronDown, Layers3, ListChecks, Plus, RotateCcw, Search, X } from 'lucide-react-native';
import { ESTILOS_BASE } from '../datos/estilos';
import { PALETAS } from '../datos/constantes';
import { obtenerPreguntasVencidas } from '../datos/repasoEstudio';
import { crearDiasRepasosDelAnio } from '../datos/normalizacion';
import { PanelEstudioActivo } from '../componentes/PanelEstudioActivo';
import { BarraTituloVentana } from '../componentes/BarraTituloVentana';
import { MapaCalorEstudio } from '../componentes/MapaCalorEstudio';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { obtenerEstiloControles } from '../datos/presentacion';
import { anioMapaPorDefecto } from '../datos/preferenciasMapa';
import { leerGruposMazosAbiertos, guardarGruposMazosAbiertos } from '../datos/preferenciasEstudioActivo';

const vacio = { asignaturas: [], preguntas: [], historialRepasos: [], registrosAnuales: [], asignaturaId: null, tema: 'Violeta nocturno', estiloControles: 'clasico', tipografia: 'lato', escalaTexto: 100, reducirMovimiento: false };
const MENSAJES_ESTUDIO_VALIDOS = new Set([
  'La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.',
  'Una nota importada no pertenece a esta asignatura.',
  'El lote supera el límite de 5.000 tarjetas.',
  'Una tarjeta duplicada cambió antes de importar. Actualiza la vista previa.',
  'La nota no pertenece a esta asignatura.',
  'Has alcanzado el límite de 5000 tarjetas.',
  'La tarjeta ya no existe. Actualiza la ventana e inténtalo de nuevo.',
  'La asignatura ya no está disponible. Actualiza la ventana e inténtalo de nuevo.',
  'La asignatura ya no está disponible.',
  'El enunciado de tarjeta no es válido.',
  'La respuesta de tarjeta no es válida.',
  'La calificación de tarjeta no es válida.'
]);
const mensajeEstudioSeguro = error => MENSAJES_ESTUDIO_VALIDOS.has(error?.message)
  ? error.message
  : 'No se guardó el cambio. Actualiza el mazo y vuelve a intentarlo.';

export function VentanaEstudioActivo() {
  const [contexto, setContexto] = useState(vacio);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [asignaturaId, setAsignaturaId] = useState(null);
  const asignaturaSeleccionadaRef = useRef(null);
  const [seccion, setSeccion] = useState('mazo');
  const [vista, setVista] = useState('repasar');
  const [anioMapa, setAnioMapa] = useState(anioMapaPorDefecto);
  const [busquedaMazos, setBusquedaMazos] = useState('');
  const [gruposMazosAbiertos, setGruposMazosAbiertos] = useState(() => ({ universidad: true, proyectos: true, ...(typeof window !== 'undefined' ? leerGruposMazosAbiertos(window.localStorage) : {}) }));
  const T = PALETAS[contexto.tema] || PALETAS['Violeta nocturno'];
  const controles = obtenerEstiloControles(contexto.estiloControles);
  const C = useMemo(() => ({
    panel: [ESTILOS_BASE.panel, { backgroundColor: T.panel, borderColor: controles.bordeAcento ? T.accent : T.line, borderWidth: controles.anchoBorde, borderRadius: controles.radioPanel, shadowOpacity: controles.sombra, shadowRadius: controles.radioSombra, elevation: controles.elevacion }],
    subtle: [ESTILOS_BASE.sutil, { backgroundColor: T.panel2, borderColor: controles.bordeAcento ? T.accent : T.line, borderWidth: controles.anchoBorde, borderRadius: controles.radioSutil }],
    input: [ESTILOS_BASE.entrada, { backgroundColor: T.input, borderColor: controles.bordeAcento ? T.accent : T.line, borderWidth: Math.max(1, controles.anchoBorde), borderRadius: controles.radioControl, color: T.text }],
    button: [ESTILOS_BASE.boton, { backgroundColor: T.accent, borderWidth: controles.anchoBorde, borderRadius: controles.radioControl }]
  }), [T, controles]);

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    let style = document.getElementById('study-on-window-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'study-on-window-style';
      document.head.appendChild(style);
    }
    style.textContent = crearEstilosGlobales(T, contexto.tipografia, contexto.estiloControles, contexto.reducirMovimiento, contexto.escalaTexto);
    document.documentElement.dataset.studyReduceMotion = contexto.reducirMovimiento ? 'true' : 'false';
  }, [T, contexto.tipografia, contexto.estiloControles, contexto.reducirMovimiento, contexto.escalaTexto]);
  const asignaturaActual = contexto.asignaturas.find(item => item.id === asignaturaId) || null;
  const preguntasMazo = useMemo(() => contexto.preguntas.filter(item => item.asignaturaId === asignaturaId), [contexto.preguntas, asignaturaId]);
  const pendientesMigracion = useMemo(() => {
    const ids = new Set(contexto.asignaturas.map(item => item.id));
    return contexto.preguntas.filter(item => !ids.has(item.asignaturaId));
  }, [contexto.asignaturas, contexto.preguntas]);
  const cantidades = useMemo(() => contexto.asignaturas.map(asignatura => {
    const preguntas = contexto.preguntas.filter(item => item.asignaturaId === asignatura.id);
    return { id: asignatura.id, total: preguntas.length, nuevas: preguntas.filter(item => !item.intentos).length, vencidas: obtenerPreguntasVencidas(preguntas).length };
  }), [contexto.asignaturas, contexto.preguntas]);
  const consultaMazos = busquedaMazos.trim().toLocaleLowerCase('es');
  const gruposSemestre = useMemo(() => {
    const grupos = new Map();
    contexto.asignaturas.filter(item => item.tipoMazo !== 'proyecto').forEach(item => {
      const idGrupo = item.semestreId || 'sin-semestre';
      if (!grupos.has(idGrupo)) grupos.set(idGrupo, { id: idGrupo, nombre: item.semestreNombre || (idGrupo === 'sin-semestre' ? 'Sin semestre' : 'Semestre'), items: [] });
      grupos.get(idGrupo).items.push(item);
    });
    return [...grupos.values()];
  }, [contexto.asignaturas]);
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
    if (!api?.getStudyContext) { setError('Esta ventana necesita Study On para escritorio.'); setCargando(false); return undefined; }
    const quitar = api.onStudyUpdate?.(siguiente => {
      setContexto(siguiente || vacio);
      const idSiguiente = siguiente?.asignaturaId || (siguiente?.asignaturas?.some(item => item.id === asignaturaSeleccionadaRef.current) ? asignaturaSeleccionadaRef.current : siguiente?.asignaturas?.[0]?.id || null);
      if (idSiguiente && idSiguiente !== asignaturaSeleccionadaRef.current) {
        asignaturaSeleccionadaRef.current = idSiguiente;
        setSeccion('mazo'); setVista('repasar');
      }
      setAsignaturaId(idSiguiente);
      setError('');
    });
    api.getStudyContext().then(siguiente => {
      setContexto(siguiente || vacio);
      const idInicial = siguiente?.asignaturaId || siguiente?.asignaturas?.[0]?.id || null;
      asignaturaSeleccionadaRef.current = idInicial;
      setAsignaturaId(idInicial);
    }).catch(e => {
      console.error('No se pudo cargar el mazo de Estudio activo.', e?.name || 'Error');
      setError('No se pudo cargar el mazo. Cierra y vuelve a abrir la ventana; tus tarjetas siguen guardadas.');
    }).finally(() => setCargando(false));
    return () => quitar?.();
  }, []);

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
  const alImportar = (id, operaciones) => enviar({ tipo: 'importar', asignaturaId: id, operaciones });
  const seleccionarAsignatura = id => { asignaturaSeleccionadaRef.current = id; setAsignaturaId(id); setSeccion('mazo'); setVista('repasar'); };
  const elegirPendientes = () => { setSeccion('pendientes'); setVista('explorar'); };
  const botonNav = (titulo, icono, activo, accion, detalle, clave = titulo) => {
    const Icono = icono;
    return <Pressable key={clave} onPress={accion} accessibilityRole="button" accessibilityState={{ selected: activo }} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: activo ? T.accent + '20' : 'transparent', borderWidth: 0, borderColor: 'transparent' }}><Icono size={15} color={activo ? T.accent : T.muted} /><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: activo ? T.text : T.muted, fontSize: 10, fontWeight: '800' }}>{titulo}</Text>{detalle ? <Text style={{ color: T.muted, fontSize: 10, marginTop: 2 }}>{detalle}</Text> : null}</View></Pressable>;
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}>
    <BarraTituloVentana T={T} titulo="Study On" />
    <View style={{ flex: 1, flexDirection: 'row', minHeight: 0 }}>
      <View style={{ width: 245, maxWidth: '36%', borderRightWidth: 1, borderColor: T.line, padding: 14, gap: 10 }}>
        <View style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, borderRadius: 9, backgroundColor: T.input }}><Search size={13} color={T.muted} /><TextInput dataSet={{ studySearchInput: true }} value={busquedaMazos} onChangeText={setBusquedaMazos} placeholder="Buscar asignaturas o proyectos" placeholderTextColor={T.muted} accessibilityLabel="Buscar mazos" style={{ flex: 1, minWidth: 0, color: T.text, fontSize: 10, paddingVertical: 7, outlineStyle: 'none' }} />{busquedaMazos ? <Pressable onPress={() => setBusquedaMazos('')} accessibilityRole="button" accessibilityLabel="Limpiar búsqueda de mazos" style={{ padding: 2 }}><X size={12} color={T.muted} /></Pressable> : null}</View>
        <ScrollView dataSet={{ studyDeckSidebar: true }} contentContainerStyle={{ gap: 4 }}>
          {(() => {
            const universidadAbierta = gruposMazosAbiertos.universidad !== false || Boolean(consultaMazos);
            const proyectosAbiertos = gruposMazosAbiertos.proyectos !== false || Boolean(consultaMazos);
            const proyectos = contexto.asignaturas.filter(item => item.tipoMazo === 'proyecto');
            const activos = proyectos.filter(item => item.proyectoArchivado !== true);
            const archivados = proyectos.filter(item => item.proyectoArchivado === true);
            const grupoAbierto = (clave, predeterminado = false, seleccionado = false) => Boolean(consultaMazos) || (gruposMazosAbiertos[clave] ?? (seleccionado || predeterminado));
            const renderMazo = item => {
              const cantidad = cantidades.find(actual => actual.id === item.id);
              return botonNav(item.nombre, Layers3, seccion === 'mazo' && asignaturaId === item.id, () => seleccionarAsignatura(item.id), `${cantidad?.nuevas || 0} nuevas · ${cantidad?.vencidas || 0} vencidas`, item.id);
            };
            const encabezadoGrupo = (clave, titulo, total, abierto, alternar, nivel = 0) => <Pressable key={clave} dataSet={{ studyDeckGroupHeading: true }} onPress={alternar} accessibilityRole="button" accessibilityState={{ expanded: abierto }} style={{ minHeight: 27, flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: nivel ? 0 : 4, paddingHorizontal: 5 + nivel * 8, borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent', boxShadow: 'none' }}><ChevronDown size={11} color={T.muted} style={{ transform: [{ rotate: abierto ? '0deg' : '-90deg' }] }} /><Text style={{ flex: 1, color: T.muted, fontSize: nivel ? 9 : 10, fontWeight: '800', letterSpacing: 0.5 }}>{titulo}</Text><Text style={{ color: T.muted, fontSize: 10 }}>{total}</Text></Pressable>;
            return <>
              {encabezadoGrupo('universidad', 'UNIVERSIDAD', gruposSemestre.reduce((suma, grupo) => suma + grupo.items.length, 0), universidadAbierta, () => cambiarGrupoMazo('universidad', !universidadAbierta))}
              {universidadAbierta && gruposSemestre.map((grupo, indice) => {
                const items = grupo.items.filter(item => !consultaMazos || String(item.nombre || '').toLocaleLowerCase('es').includes(consultaMazos));
                const contieneSeleccion = grupo.items.some(item => item.id === asignaturaId);
                const abierto = grupoAbierto(`semestre:${grupo.id}`, contieneSeleccion || indice === gruposSemestre.length - 1);
                return <View key={grupo.id} style={{ gap: 3 }}>
                  {encabezadoGrupo(`semestre:${grupo.id}`, grupo.nombre, `${items.length}${consultaMazos ? `/${grupo.items.length}` : ''}`, abierto, () => cambiarGrupoMazo(`semestre:${grupo.id}`, !abierto), 1)}
                  {abierto && items.map(renderMazo)}
                  {abierto && consultaMazos && !items.length && <Text style={{ color: T.muted, fontSize: 10, paddingHorizontal: 20, paddingVertical: 4 }}>Sin coincidencias.</Text>}
                </View>;
              })}
              {encabezadoGrupo('proyectos', 'PROYECTOS', `${activos.length + archivados.length}`, proyectosAbiertos, () => cambiarGrupoMazo('proyectos', !proyectosAbiertos))}
              {proyectosAbiertos && [
                { id: 'proyectos-activos', titulo: 'Activos', lista: activos, predeterminado: true },
                { id: 'proyectos-archivados', titulo: 'Archivados', lista: archivados, predeterminado: false }
              ].map(grupo => {
                const items = grupo.lista.filter(item => !consultaMazos || String(item.nombre || '').toLocaleLowerCase('es').includes(consultaMazos));
                const abierto = grupoAbierto(grupo.id, grupo.predeterminado, grupo.lista.some(item => item.id === asignaturaId));
                return <View key={grupo.id} style={{ gap: 3 }}>
                  {encabezadoGrupo(grupo.id, grupo.titulo, `${items.length}${consultaMazos ? `/${grupo.lista.length}` : ''}`, abierto, () => cambiarGrupoMazo(grupo.id, !abierto), 1)}
                  {abierto && items.map(renderMazo)}
                  {abierto && consultaMazos && !items.length && <Text style={{ color: T.muted, fontSize: 10, paddingHorizontal: 20, paddingVertical: 4 }}>Sin coincidencias.</Text>}
                </View>;
              })}
            </>;
          })()}
          {!contexto.asignaturas.length && <Text style={{ color: T.muted, fontSize: 10, padding: 8 }}>Crea una asignatura o abre Tarjetas desde un proyecto para empezar.</Text>}
          {pendientesMigracion.length > 0 && <>{<View style={{ height: 1, backgroundColor: T.line, marginVertical: 8 }} />}{botonNav('Asignar materias', ListChecks, seccion === 'pendientes', elegirPendientes, `${pendientesMigracion.length} tarjetas heredadas`)}</>}
        </ScrollView>
        <Pressable onPress={() => window.electronAPI?.returnToMainWindow?.().catch(e => { console.error('No se pudo volver a Study On.', e?.name || 'Error'); setError('No se pudo volver a Study On. Tus cambios de tarjetas se conservan; inténtalo de nuevo.'); })} accessibilityRole="button" style={{ minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9, borderRadius: 9, backgroundColor: T.panel2 }}><ArrowLeft size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>Volver a Study On</Text></Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, padding: 18, gap: 12 }}>
        {seccion === 'mazo' && asignaturaActual && <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          {botonNav(`Repasar · ${cantidades.find(item => item.id === asignaturaId)?.vencidas || 0} vencidas`, RotateCcw, vista === 'repasar', () => setVista('repasar'), null, 'repasar')}
          {botonNav(`Explorar · ${cantidades.find(item => item.id === asignaturaId)?.total || 0}`, ListChecks, vista === 'explorar', () => setVista('explorar'), null, 'explorar')}
          {botonNav(`Crear tarjeta · ${cantidades.find(item => item.id === asignaturaId)?.nuevas || 0} nuevas`, Plus, vista === 'crear', () => setVista('crear'), null, 'crear')}
          {botonNav('Importar', Layers3, vista === 'importar', () => setVista('importar'), null, 'importar')}
        </View>}
        {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{error}</Text> : null}
        {cargando ? <Text style={{ color: T.muted, fontSize: 11, padding: 16 }}>Cargando tus mazos…</Text>
          : seccion === 'pendientes'
            ? <PanelEstudioActivo key="migracion" T={T} C={C} preguntas={contexto.preguntas} asignaturas={contexto.asignaturas} historialRepasos={contexto.historialRepasos} modoMigracion vista={vista} onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alImportar={alImportar} />
            : asignaturaActual
              ? <PanelEstudioActivo key={asignaturaId} T={T} C={C} preguntas={preguntasMazo} asignaturas={[asignaturaActual]} historialRepasos={contexto.historialRepasos} vista={vista} ocultarAsignatura onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alImportar={alImportar} />
              : <View style={[C.panel, { padding: 24, alignItems: 'center', gap: 8 }]}><Layers3 size={22} color={T.accent} /><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Selecciona una asignatura</Text><Text style={{ color: T.muted, fontSize: 10, textAlign: 'center' }}>Cada materia tiene su propio mazo para mantener la práctica enfocada.</Text></View>}
        <MapaCalorEstudio T={T} C={C} dias={diasMapa} anio={anioMapa} onCambiarAnio={cambiarAnioMapa} soloRepasos />
      </ScrollView>
    </View>
  </SafeAreaView>;
}
