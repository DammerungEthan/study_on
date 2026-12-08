import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { ArrowLeft, BookOpenCheck, Layers3, ListChecks, Plus, RotateCcw, X } from 'lucide-react-native';
import { ESTILOS_BASE } from '../datos/estilos';
import { PALETAS } from '../datos/constantes';
import { obtenerPreguntasVencidas, resumirActividadRepasos } from '../datos/repasoEstudio';
import { crearDiasRepasosDelAnio } from '../datos/normalizacion';
import { PanelEstudioActivo } from '../componentes/PanelEstudioActivo';
import { MapaCalorEstudio } from '../componentes/MapaCalorEstudio';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { obtenerEstiloControles } from '../datos/presentacion';
import { anioMapaPorDefecto } from '../datos/preferenciasMapa';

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
  const [seccion, setSeccion] = useState('mazo');
  const [vista, setVista] = useState('repasar');
  const [anioMapa, setAnioMapa] = useState(anioMapaPorDefecto);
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
  const diasMapa = useMemo(() => crearDiasRepasosDelAnio(anioMapa, contexto.historialRepasos, asignaturaId), [anioMapa, contexto.historialRepasos, asignaturaId]);

  useEffect(() => {
    setAnioMapa(anioMapaPorDefecto());
  }, [asignaturaId]);

  const cambiarAnioMapa = anio => setAnioMapa(anio);

  const resumenRepasos = useMemo(() => resumirActividadRepasos(contexto.historialRepasos, asignaturaId, anioMapa), [contexto.historialRepasos, asignaturaId, anioMapa]);


  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.getStudyContext) { setError('Esta ventana necesita Study On para escritorio.'); setCargando(false); return undefined; }
    const quitar = api.onStudyUpdate?.(siguiente => {
      setContexto(siguiente || vacio);
      setAsignaturaId(actual => siguiente?.asignaturaId || (siguiente?.asignaturas?.some(item => item.id === actual) ? actual : siguiente?.asignaturas?.[0]?.id || null));
      if (siguiente?.asignaturaId) { setSeccion('mazo'); setVista('repasar'); }
      setError('');
    });
    api.getStudyContext().then(siguiente => {
      setContexto(siguiente || vacio);
      const idInicial = siguiente?.asignaturaId || siguiente?.asignaturas?.[0]?.id || null;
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
  const seleccionarAsignatura = id => { setAsignaturaId(id); setSeccion('mazo'); setVista('repasar'); };
  const elegirPendientes = () => { setSeccion('pendientes'); setVista('explorar'); };
  const cerrar = () => window.electronAPI?.closeStudyWindow?.().catch(e => { console.error('No se pudo cerrar Estudio activo.', e?.name || 'Error'); setError('No se pudo cerrar esta ventana. Vuelve a intentarlo.'); });
  const botonNav = (titulo, icono, activo, accion, detalle) => {
    const Icono = icono;
    return <Pressable key={titulo} onPress={accion} accessibilityRole="button" accessibilityState={{ selected: activo }} style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: activo ? T.accent + '22' : 'transparent', borderWidth: 1, borderColor: activo ? T.accent + '66' : 'transparent' }}><Icono size={15} color={activo ? T.accent : T.muted} /><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: activo ? T.text : T.muted, fontSize: 10, fontWeight: '800' }}>{titulo}</Text>{detalle ? <Text style={{ color: T.muted, fontSize: 10, marginTop: 2 }}>{detalle}</Text> : null}</View></Pressable>;
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}>
    <View style={{ flex: 1, flexDirection: 'row', minHeight: 0 }}>
      <View style={{ width: 245, maxWidth: '36%', borderRightWidth: 1, borderColor: T.line, padding: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingBottom: 7 }}><BookOpenCheck size={19} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '900' }}>Estudio activo</Text></View><Pressable onPress={cerrar} accessibilityRole="button" accessibilityLabel="Cerrar Estudio activo" style={{ padding: 5 }}><X size={15} color={T.muted} /></Pressable></View>
        <View style={{ height: 1, backgroundColor: T.line }} />
        <ScrollView contentContainerStyle={{ gap: 4 }}>
          <Text style={{ color: T.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.7, paddingHorizontal: 7, paddingTop: 3 }}>ASIGNATURAS</Text>
          {contexto.asignaturas.map(item => {
            const cantidad = cantidades.find(actual => actual.id === item.id);
            return botonNav(item.nombre, Layers3, seccion === 'mazo' && asignaturaId === item.id, () => seleccionarAsignatura(item.id), `${cantidad?.nuevas || 0} nuevas · ${cantidad?.vencidas || 0} vencidas`);
          })}
          {!contexto.asignaturas.length && <Text style={{ color: T.muted, fontSize: 10, padding: 8 }}>Crea una asignatura en Universidad para empezar un mazo.</Text>}
          {pendientesMigracion.length > 0 && <>{<View style={{ height: 1, backgroundColor: T.line, marginVertical: 8 }} />}{botonNav('Asignar materias', ListChecks, seccion === 'pendientes', elegirPendientes, `${pendientesMigracion.length} tarjetas heredadas`)}</>}
        </ScrollView>
        <Pressable onPress={() => window.electronAPI?.returnToMainWindow?.().catch(e => { console.error('No se pudo volver a Universidad.', e?.name || 'Error'); setError('No se pudo volver a Universidad. Tus cambios de tarjetas se conservan; inténtalo de nuevo.'); })} accessibilityRole="button" style={{ minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 9, borderRadius: 9, backgroundColor: T.panel2 }}><ArrowLeft size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>Volver a Universidad</Text></Pressable>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, padding: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 21, fontWeight: '900' }}>{seccion === 'pendientes' ? 'Tarjetas por asignar' : asignaturaActual?.nombre || 'Tus mazos'}</Text></View>{seccion === 'mazo' && asignaturaActual && <View style={[C.subtle, { paddingHorizontal: 10, paddingVertical: 8 }]}><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{cantidades.find(item => item.id === asignaturaId)?.vencidas || 0} vencidas</Text></View>}</View>
        {seccion === 'mazo' && asignaturaActual && <Text style={{ color: T.muted, fontSize: 10 }}>{cantidades.find(item => item.id === asignaturaId)?.nuevas || 0} nuevas · {cantidades.find(item => item.id === asignaturaId)?.vencidas || 0} vencidas · {cantidades.find(item => item.id === asignaturaId)?.total || 0} tarjetas en este mazo</Text>}
        {seccion === 'mazo' && asignaturaActual && <View style={[C.panel, { padding: 12, gap: 9 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 140 }}><Text style={{ color: T.text, fontSize: 11, fontWeight: '800' }}>Resumen anual · {anioMapa}</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 2 }}>{resumenRepasos.eventos.length} repasos calificados en el año</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: T.accent, fontSize: 11, fontWeight: '900' }}>{resumenRepasos.diasActivos}</Text><Text style={{ color: T.muted, fontSize: 10 }}>días activos</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ color: T.text, fontSize: 11, fontWeight: '900' }}>{resumenRepasos.mejorRacha} días</Text><Text style={{ color: T.muted, fontSize: 10 }}>mejor racha del año</Text></View>
          </View>
          <Text style={{ color: T.muted, fontSize: 10 }}>El resumen y el mapa abarcan todo el año seleccionado. Los días de descanso no reducen el historial.</Text>
        </View>}
        {seccion === 'mazo' && asignaturaActual && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {botonNav('Repasar', RotateCcw, vista === 'repasar', () => setVista('repasar'), 'Tarjetas que ya vencieron')}
          {botonNav('Explorar tarjetas', ListChecks, vista === 'explorar', () => setVista('explorar'), 'Buscar, editar y eliminar')}
          {botonNav('Crear tarjeta', Plus, vista === 'crear', () => setVista('crear'), 'Añadir al mazo actual')}
        </View>}
        {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{error}</Text> : null}
        {cargando ? <Text style={{ color: T.muted, fontSize: 11, padding: 16 }}>Cargando tus mazos…</Text>
          : seccion === 'pendientes'
            ? <PanelEstudioActivo key="migracion" T={T} C={C} preguntas={contexto.preguntas} asignaturas={contexto.asignaturas} modoMigracion vista={vista} onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alImportar={alImportar} />
            : asignaturaActual
              ? <PanelEstudioActivo key={asignaturaId} T={T} C={C} preguntas={preguntasMazo} asignaturas={[asignaturaActual]} vista={vista} ocultarAsignatura onCambiarVista={setVista} alCrear={alCrear} alEditar={alEditar} alEliminar={alEliminar} alCalificar={alCalificar} alImportar={alImportar} />
              : <View style={[C.panel, { padding: 24, alignItems: 'center', gap: 8 }]}><Layers3 size={22} color={T.accent} /><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Selecciona una asignatura</Text><Text style={{ color: T.muted, fontSize: 10, textAlign: 'center' }}>Cada materia tiene su propio mazo para mantener la práctica enfocada.</Text></View>}
        <MapaCalorEstudio T={T} C={C} dias={diasMapa} anio={anioMapa} onCambiarAnio={cambiarAnioMapa} soloRepasos />
      </ScrollView>
    </View>
  </SafeAreaView>;
}
