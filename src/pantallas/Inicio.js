import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { crearDiasDelAnio, formatearAcumulado, normalizarDatos } from '../datos/normalizacion';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { calcularDesplazamientoTimeline } from '../datos/navegacion';
import { alargarBloquePorDias, cambiarDuracionEvento, moverBloquePorDias, moverEventoConDesplazamiento } from '../datos/arrastre';
import { obtenerEstiloControles } from '../datos/presentacion';
import { Animated, Dimensions, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { Activity, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flame, History, ListTodo, Menu, Pencil, Plus, Timer, Trash2, X } from 'lucide-react-native';
import { colorProyecto, diaDelAnio, diasEnAnio, diasEntre, fechaKey, fechaValida, horaTexto, id, inicial, CLAVE_ALMACENAMIENTO, pad, PALETAS, parseFecha } from '../datos/constantes';
import { validarBloqueProyecto, validarProyecto, validarNotaProyecto } from '../datos/validacionesProyectos';
import { cargarDatos, guardarDatos, guardarVersion, leerUltimaVersionValida, limpiarEspejo, exportarRespaldo, importarRespaldo, leerClave, escribirClave, borrarClave, leerContenidoNota, guardarContenidoNota, guardarContenidosNotasEnLote, borrarContenidoNota, incluirContenidosNotas, separarImagenesDeNota, restaurarContenidosRespaldo } from '../datos/almacenamiento';
import { sanitizarHtmlNotas } from '../datos/seguridad';
import { MAX_BYTES_RESPALDO } from '../datos/validacionRespaldo';
import { calcularRacha, milisegundosTranscurridos, lunesDeSemana } from '../datos/estadisticas';
import { normalizarTemporizadorPersistido } from '../datos/temporizadorPersistido';
import { prepararAudioTemporizador, reproducirTonoTemporizador } from '../datos/sonidoTemporizador';
import { ESTILOS_BASE } from '../datos/estilos';
import { CasillaVerificacion, BotonNavegacion, ContenidoDeslizable } from '../componentes/ElementosBase';
import { CuadriculaCalendario } from '../componentes/Calendario';
import { BloqueTimelineArrastrable, EventoSemanalArrastrable } from '../componentes/BloquesArrastrables';
import { TemporizadorEncabezado } from '../componentes/Temporizador';
import { ReproductorMusica } from '../componentes/ReproductorMusica';
import { PanelSemestres } from '../componentes/Semestres';
import { PanelSeguimientoSemanal } from '../componentes/PanelSeguimientoSemanal';
import { useTemporizador } from '../ganchos/useTemporizador';
import { useSincronizacionGithub } from '../ganchos/useSincronizacionGithub';
import { useResumenEstudio } from '../ganchos/useResumenEstudio';
import { ModalesInicio } from '../componentes/ModalesInicio';
import { PanelEstadisticas, PanelResumenEstudio } from '../componentes/PanelResumenEstudio';
import { PantallaApuntes } from '../componentes/PantallaApuntes';
import { PanelUniversidad } from '../componentes/PanelUniversidad';
import { DetalleProyectoUniversitario } from '../componentes/DetalleProyectoUniversitario';
import { CampoFecha } from '../componentes/CampoFecha';
import { obtenerFestivosColombia } from '../datos/festivosColombia';
import { useCalificaciones } from '../ganchos/useCalificaciones';
import { guardarAntesDeCerrar } from '../datos/flujoPersistencia';
import { actualizarPreguntaEstudio, calificarPregunta, crearEventoRepaso, crearPreguntaEstudio, LIMITE_HISTORIAL_REPASOS, LIMITE_PREGUNTAS_ESTUDIO } from '../datos/repasoEstudio';
const ICONOS_METRICAS = { anio: CalendarDays, mes: CalendarDays, semana: Clock3, dia: Clock3, racha: Flame };
export default function Inicio() {
  // Estado de los datos, del día seleccionado y del periodo visible en cada vista.
  const fechaInicialApp = useRef(new Date()).current;
  const [datos, setDatos] = useState(inicial),
    [cargando, setCargando] = useState(true),
    [cargaSegura, setCargaSegura] = useState(false),
    [dia, setDia] = useState(() => new Date(fechaInicialApp)),
    [anioTimeline, setAnioTimeline] = useState(() => fechaInicialApp.getFullYear()),
    [anioMapa, setAnioMapa] = useState(() => fechaInicialApp.getFullYear()),
    [mesCalendario, setMesCalendario] = useState(() => new Date(fechaInicialApp)),
    [semanaVisible, setSemanaVisible] = useState(() => lunesDeSemana(fechaInicialApp));
  const [modal, setModal] = useState(''),
    [edicion, setEdicion] = useState(null),
    [seleccion, setSeleccion] = useState(null),
    [ancho, setAncho] = useState(Dimensions.get('window').width),
    [altoPantalla, setAltoPantalla] = useState(Dimensions.get('window').height);
  const [registroAsignaturaAbierta, setRegistroAsignaturaAbierta] = useState(null);
  const [paginaActiva, setPaginaActiva] = useState('inicio');
  const rutaInicialAplicada = useRef(false);
  const [minutosTemporizador, setMinutosTemporizador] = useState(25);
  const [proyectoSeleccionadoId, setProyectoSeleccionadoId] = useState(null);
  const [bloqueNotasSeleccionadoId, setBloqueNotasSeleccionadoId] = useState(null);
  const [proyectosExpandido, setProyectosExpandido] = useState({});
  const [panelLateralAbierto, setPanelLateralAbierto] = useState(true);
  const [anchoVistaSemanal, setAnchoVistaSemanal] = useState(0);
  const anchoPanelLateralAnimado = useRef(new Animated.Value(0)).current;
  const [vistaSemanaCompacta, setVistaSemanaCompacta] = useState('cuadricula');
  const [revisionDetallada, setRevisionDetallada] = useState(false);
  const [fechaSemanaSeleccionada, setFechaSemanaSeleccionada] = useState(() => fechaKey(fechaInicialApp));
  const [borradorNota, setBorradorNota] = useState({
    titulo: '',
    colorHoja: 'blanco',
    carpetaId: null
  });
  const [estadoGuardado, setEstadoGuardado] = useState('Guardado');
  const [cerrandoApp, setCerrandoApp] = useState(false);
  const [contenidosNotas, setContenidosNotas] = useState({});
  const [confirmacion, setConfirmacion] = useState(null);
  const [aviso, setAviso] = useState('');
  const entradaRespaldoRef = useRef(null);
  const {
    temporizador,
    setTemporizador,
    iniciarTemporizador,
    pausarTemporizador,
    reanudarTemporizador
  } = useTemporizador();
  const iniciarTemporizadorConAudio = useCallback((...argumentos) => {
    if (argumentos[1] === 'countdown') prepararAudioTemporizador().catch(error => console.warn('No se pudo preparar el audio del temporizador:', error.message || error));
    iniciarTemporizador(...argumentos);
  }, [iniciarTemporizador]);
  const [asignaturaAbierta, setAsignaturaAbierta] = useState(null);
  const [notaPendienteAsignatura, setNotaPendienteAsignatura] = useState(null);
  const [carpetasAbiertas, setCarpetasAbiertas] = useState({});
  const arrastreArbol = useRef(null);
  const soltarArbolRef = useRef(null);
  const suprimirClicArrastre = useRef(false);
  const [destinoArbol, setDestinoArbol] = useState(null);
  const [vistaArrastre, setVistaArrastre] = useState(null);
  const [elementoAnimado, setElementoAnimado] = useState(null);
  const referenciaTimeline = useRef(null);
  const [anchoTimeline, setAnchoTimeline] = useState(0);
  const [revisionTimeline, setRevisionTimeline] = useState(0);
  const direccionAnioTimeline = useRef(1);
  const direccionAnioMapa = useRef(1);
  const direccionMes = useRef(1);
  const direccionSemana = useRef(1);
  const colaGuardado = useRef(Promise.resolve());
  const temporizadorGuardadoRef = useRef(null);
  const temporizadoresNotasRef = useRef({});
  const contenidosPendientesRef = useRef({});
  const datosActualesRef = useRef(datos);
  const temporizadorActualRef = useRef(temporizador);
  const prepararCierreRef = useRef(null);
  const bloquearPersistenciaTemporizadorRef = useRef(false);
  datosActualesRef.current = datos;
  temporizadorActualRef.current = temporizador;
  useEffect(() => {
    if (cargando || !cargaSegura || rutaInicialAplicada.current) return;
    const permitidas = ['inicio', 'calendario', 'universidad', 'proyectos'];
    setPaginaActiva(permitidas.includes(datos.paginaInicial) ? datos.paginaInicial : 'inicio');
    rutaInicialAplicada.current = true;
  }, [cargando, cargaSegura, datos.paginaInicial]);
  const {
    estado: estadoGithub,
    token: tokenGithub,
    setToken: setTokenGithub,
    mensaje: mensajeGithub,
    setMensaje: setMensajeGithub,
    sincronizando: sincronizandoGithub,
    conflicto: conflictoGithub,
    limpiarConflicto: limpiarConflictoGithub,
    sincronizarAhora: sincronizarGithubAhora,
    refrescarEstado: refrescarEstadoGithub,
    conectar: conectarGithub,
    desconectar: desconectarGithubReal
  } = useSincronizacionGithub({
    datos,
    contenidosNotas,
    contenidosPendientesRef,
    cargando,
    cargaSegura
  });
  const ultimoRespaldoRef = useRef(0);
  const compacto = ancho < 820;
  const anchoPanelLateral = ancho < 760 ? ancho * 0.58 : Math.min(270, Math.max(225, ancho * 0.21));
  useEffect(() => {
    Animated.timing(anchoPanelLateralAnimado, {
      toValue: panelLateralAbierto ? anchoPanelLateral : 0,
      duration: 210,
      useNativeDriver: false
    }).start();
  }, [panelLateralAbierto, anchoPanelLateral, anchoPanelLateralAnimado]);
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const controles = obtenerEstiloControles(datos.estiloControles);
  const fecha = fechaKey(dia);
  const C = useMemo(() => ({
    root: [ESTILOS_BASE.raiz, {
      backgroundColor: T.bg
    }],
    panel: [ESTILOS_BASE.panel, {
      backgroundColor: T.panel,
      borderColor: controles.bordeAcento ? T.accent : T.line,
      borderRadius: controles.radioPanel,
      borderWidth: controles.anchoBorde,
      shadowOpacity: controles.sombra,
      shadowRadius: controles.radioSombra,
      elevation: controles.elevacion
    }],
    subtle: [ESTILOS_BASE.sutil, {
      backgroundColor: T.panel2,
      borderRadius: controles.radioSutil,
      borderWidth: controles.anchoBorde,
      borderColor: controles.bordeAcento ? T.accent : T.line
    }],
    button: [ESTILOS_BASE.boton, {
      backgroundColor: T.accent,
      borderRadius: controles.radioControl,
      borderWidth: controles.anchoBorde,
      borderColor: controles.bordeAcento ? T.accent : T.line,
      minHeight: controles.altoBoton,
      shadowOpacity: controles.sombra,
      shadowRadius: controles.radioSombra,
      elevation: controles.elevacion
    }],
    input: [ESTILOS_BASE.entrada, {
      backgroundColor: T.input,
      borderColor: controles.bordeAcento ? T.accent : T.line,
      color: T.text,
      borderRadius: controles.radioControl,
      borderWidth: Math.max(1, controles.anchoBorde)
    }]
  }), [T, controles]);
  // Carga inicial y persistencia local en el orden de los cambios.
  useEffect(() => {
    (async () => {
      try {
        const resultado = await cargarDatos(CLAVE_ALMACENAMIENTO);
        if (resultado.datos) {
          const bruto = resultado.datos;
          const contenidos = {};
          const contenidosSinMigrar = {};
          const semestres = Array.isArray(bruto.semestres) ? bruto.semestres : [];
          const sanearContenidoGuardado = async (contenidoOriginal, notaId) => {
            const contenido = sanitizarHtmlNotas(typeof contenidoOriginal === 'string' ? contenidoOriginal : '');
            if (typeof contenidoOriginal === 'string' && contenido !== contenidoOriginal
              && !(await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenido))) {
              setEstadoGuardado('Aviso: una nota se abrió saneada, pero no se pudo guardar la copia segura en el almacenamiento local.');
            }
            return contenido;
          };
          for (const semestre of semestres) for (const asignatura of semestre.asignaturas || []) {
            asignatura.id ||= id();
            for (const nota of asignatura.notas || []) {
              if (!nota) continue;
              nota.id ||= id();
              let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
              if (contenido === null && typeof nota.contenido === 'string') {
                contenido = sanitizarHtmlNotas(nota.contenido);
                const migrado = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, contenido);
                if (!migrado) {
                  contenidosSinMigrar[nota.id] = contenido;
                  setEstadoGuardado('Aviso: no se pudo migrar el contenido de una nota; se conserva en los datos principales.');
                }
              }
              contenido = await sanearContenidoGuardado(contenido, nota.id);
              if (typeof contenido === 'string' && contenido.includes('data:image/')) {
                const separado = await separarImagenesDeNota(contenido, CLAVE_ALMACENAMIENTO, nota.id);
                if (separado !== contenido) {
                  if (await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, separado)) contenido = separado;
                  else setEstadoGuardado('Aviso: no se pudo mover una imagen al almacenamiento local; se conserva dentro de la nota.');
                }
              }
              contenidos[nota.id] = typeof contenido === 'string' ? contenido : '';
            }
            // Compatibilidad con apuntes creados antes del sistema de notas.
            if (!(asignatura.notas || []).length && typeof asignatura.apuntes === 'string') {
              const notaId = `nota-anterior-${asignatura.id || 'sin-id'}`;
              let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, notaId);
              if (contenido === null) {
                contenido = sanitizarHtmlNotas(asignatura.apuntes);
                const migrado = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenido);
                if (!migrado) {
                  contenidosSinMigrar[notaId] = contenido;
                  setEstadoGuardado('Aviso: no se pudo migrar una nota antigua; se conserva en los datos principales.');
                }
              }
              contenido = await sanearContenidoGuardado(contenido, notaId);
              if (typeof contenido === 'string' && contenido.includes('data:image/')) {
                const separado = await separarImagenesDeNota(contenido, CLAVE_ALMACENAMIENTO, notaId);
                if (separado !== contenido) {
                  if (await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, separado)) contenido = separado;
                  else setEstadoGuardado('Aviso: no se pudo separar una imagen de una nota antigua; se conserva dentro de la nota.');
                }
              }
              contenidos[notaId] = contenido || '';
            }
          }
          for (const proyecto of bruto.proyectos || []) for (const nota of [...(proyecto.notas || []), ...(proyecto.notasEliminadas || [])]) {
            if (!nota) continue;
            nota.id ||= id();
            let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
            if (contenido === null && typeof nota.contenido === 'string') {
              contenido = sanitizarHtmlNotas(nota.contenido);
              if (!await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, contenido)) {
                contenidosSinMigrar[nota.id] = contenido;
                setEstadoGuardado('Aviso: no se pudo migrar el contenido de una nota de proyecto.');
              }
            }
            contenido = await sanearContenidoGuardado(contenido, nota.id);
            if (typeof contenido === 'string' && contenido.includes('data:image/')) {
              const separado = await separarImagenesDeNota(contenido, CLAVE_ALMACENAMIENTO, nota.id);
              if (separado !== contenido && await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, separado)) contenido = separado;
            }
            contenidos[nota.id] = typeof contenido === 'string' ? contenido : '';
          }
          setContenidosNotas(contenidos);
          const datosCargados = normalizarDatos(bruto);
          if (Object.keys(contenidosSinMigrar).length) {
            datosCargados.semestres = datosCargados.semestres.map(s => ({
              ...s,
              asignaturas: s.asignaturas.map(a => ({
                ...a,
                notas: (a.notas || []).map(n => contenidosSinMigrar[n.id] === undefined ? n : {
                  ...n,
                  contenido: contenidosSinMigrar[n.id]
                })
              }))
            }));
            datosCargados.proyectos = datosCargados.proyectos.map(proyecto => ({
              ...proyecto,
              notas: (proyecto.notas || []).map(nota => contenidosSinMigrar[nota.id] === undefined ? nota : {
                ...nota,
                contenido: contenidosSinMigrar[nota.id]
              }),
              notasEliminadas: (proyecto.notasEliminadas || []).map(nota => contenidosSinMigrar[nota.id] === undefined ? nota : { ...nota, contenido: contenidosSinMigrar[nota.id] })
            }));
          }
          setDatos(datosCargados);
          const claveTemporizador = `${CLAVE_ALMACENAMIENTO}:temporizador`;
          try {
            const temporizadorGuardado = await leerClave(claveTemporizador);
            if (temporizadorGuardado) {
              const temporizadorValido = normalizarTemporizadorPersistido(temporizadorGuardado);
              if (temporizadorValido) {
                setTemporizador(temporizadorValido);
              } else {
                const copiaTemporal = await escribirClave(`${claveTemporizador}:corrupto:${Date.now()}`, temporizadorGuardado);
                if (copiaTemporal) await borrarClave(claveTemporizador);
                else bloquearPersistenciaTemporizadorRef.current = true;
                setAviso(copiaTemporal
                  ? 'El temporizador guardado estaba dañado. Tus demás datos se cargaron y el valor dañado quedó guardado para diagnóstico.'
                  : 'El temporizador guardado está dañado y no se pudo archivar. Tus demás datos se cargaron; no se modificará ese valor hasta que inicies otro temporizador.');
              }
            }
          } catch (error) {
            bloquearPersistenciaTemporizadorRef.current = true;
            setAviso(`No se pudo leer el temporizador (${error.message || error}). El resto de tus datos se cargó sin modificar esa copia.`);
          }
          if (resultado.corruptos) setEstadoGuardado('Datos recuperados; había una copia dañada');
          else if (resultado.avisosLectura?.length) setEstadoGuardado(`Datos cargados desde ${resultado.origen}; otra copia no se pudo leer.`);
          setCargaSegura(true);
        } else if (resultado.candidatos) {
          const respaldo = await leerUltimaVersionValida();
          if (respaldo?.datos) {
            await aplicarDatosRespaldo(respaldo.datos);
            setEstadoGuardado('Datos y notas recuperados desde una versión anterior');
            setCargaSegura(true);
          } else {
            setEstadoGuardado('No se pudieron leer los datos. La persistencia está pausada para proteger el contenido recuperable.');
            setCargaSegura(false);
          }
        } else if (resultado.error) {
          setEstadoGuardado(`No se pudo comprobar el almacenamiento local (${resultado.error}). La persistencia está pausada para proteger tus datos.`);
          setCargaSegura(false);
        } else {
          setDatos(normalizarDatos(inicial));
          setCargaSegura(true);
        }
      } catch (error) {
        console.error('Error al cargar Study On:', error);
        setEstadoGuardado(`Error de lectura: ${error.message || error}`);
        setCargaSegura(false);
      } finally {
        setCargando(false);
      }
    })();
  }, []);
  useEffect(() => {
    if (cargando || !cargaSegura) return undefined;
    clearTimeout(temporizadorGuardadoRef.current);
    setEstadoGuardado('Guardando…');
    temporizadorGuardadoRef.current = setTimeout(() => {
      const persistir = async () => {
        try {
          const resultado = await guardarDatos(CLAVE_ALMACENAMIENTO, datos, {
            inmediato: true
          });
          if (!resultado?.ok) {
            throw new Error(resultado?.error || 'No se pudo escribir en el almacenamiento local.');
          }
          setEstadoGuardado(resultado.aviso ? `Guardado con respaldo (${resultado.almacenamiento})` : 'Guardado');
          const unDia = 24 * 60 * 60 * 1000;
          if (Date.now() - ultimoRespaldoRef.current > unDia) {
            const datosConNotas = await incluirContenidosNotas(datos, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current);
            const version = await guardarVersion(datosConNotas, 'Automática', CLAVE_ALMACENAMIENTO);
            if (version) {
              ultimoRespaldoRef.current = Date.now();
            } else {
              setEstadoGuardado('Datos guardados; no se pudo crear la versión automática. Revisa el espacio disponible.');
            }
          }
          limpiarEspejo();
        } catch (error) {
          console.error('Error al guardar Study On:', error);
          setEstadoGuardado(`Error de guardado: ${error.message || error}`);
        }
      };
      colaGuardado.current = colaGuardado.current.catch(() => {}).then(persistir);
    }, 650);
    return () => clearTimeout(temporizadorGuardadoRef.current);
  }, [datos, cargando, cargaSegura]);
  useEffect(() => {
    if (cargando || !cargaSegura) return;
    if (bloquearPersistenciaTemporizadorRef.current) {
      if (!temporizador) return;
      bloquearPersistenciaTemporizadorRef.current = false;
    }
    const persistirTemporizador = temporizador ? escribirClave(`${CLAVE_ALMACENAMIENTO}:temporizador`, JSON.stringify(temporizador)) : borrarClave(`${CLAVE_ALMACENAMIENTO}:temporizador`);
    persistirTemporizador.catch(error => console.error('No se pudo guardar el temporizador:', error));
  }, [temporizador, cargando, cargaSegura]);
  useEffect(() => {
    if (cargando || !cargaSegura || !window.electronAPI?.updateTimer) return;
    window.electronAPI.updateTimer(temporizador).catch(error => console.error('No se pudo programar el aviso del temporizador:', error));
  }, [temporizador, cargando, cargaSegura]);
  prepararCierreRef.current = async () => {
    await guardarAntesDeCerrar({
      cargando,
      cargaSegura,
      limpiarTemporizadores: () => {
        clearTimeout(temporizadorGuardadoRef.current);
        Object.values(temporizadoresNotasRef.current).forEach(clearTimeout);
        temporizadoresNotasRef.current = {};
      },
      colaGuardado: colaGuardado.current,
      contenidosPendientes: contenidosPendientesRef.current,
      guardarContenido: (notaId, contenido) => guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenido),
      guardarDatos: (estado, opciones) => guardarDatos(CLAVE_ALMACENAMIENTO, estado, opciones),
      datos: datosActualesRef.current,
      temporizador: temporizadorActualRef.current,
      escribirTemporizador: timer => escribirClave(`${CLAVE_ALMACENAMIENTO}:temporizador`, JSON.stringify(timer)),
      borrarTemporizador: () => borrarClave(`${CLAVE_ALMACENAMIENTO}:temporizador`),
      temporizadorBloqueado: () => bloquearPersistenciaTemporizadorRef.current,
      desbloquearTemporizador: () => { bloquearPersistenciaTemporizadorRef.current = false; },
      limpiarEspejo
    });
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.electronAPI?.onPrepareClose) return undefined;
    let activo = true;
    const quitarPreparar = window.electronAPI.onPrepareClose(async () => {
      if (!activo) return;
      setCerrandoApp(true);
      setEstadoGuardado('Guardando antes de cerrar…');
      try {
        await prepararCierreRef.current?.();
        if (activo) await window.electronAPI.confirmClose(true);
      } catch (error) {
        console.error('No se pudieron guardar todos los cambios antes de cerrar:', error);
        setEstadoGuardado(`No se pudo cerrar sin riesgo: ${error.message || error}`);
        await window.electronAPI.confirmClose(false).catch(() => {});
      }
    });
    const quitarFallo = window.electronAPI.onCloseFailed(() => {
      setCerrandoApp(false);
      setEstadoGuardado(actual => actual.startsWith('No se pudo cerrar sin riesgo:')
        ? actual
        : 'Guardado pendiente; vuelve a intentar cerrar la app.');
    });
    return () => {
      activo = false;
      quitarPreparar?.();
      quitarFallo?.();
    };
  }, []);
  useEffect(() => () => {
    Object.entries(temporizadoresNotasRef.current).forEach(([notaId, temporizadorNota]) => {
      clearTimeout(temporizadorNota);
      const contenido = contenidosPendientesRef.current[notaId];
      if (contenido !== undefined) guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenido);
    });
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let style = document.getElementById('study-on-scrollbars');
    if (!style) {
      style = document.createElement('style');
      style.id = 'study-on-scrollbars';
      document.head.appendChild(style);
    }
    style.textContent = crearEstilosGlobales(T, datos.tipografia, datos.estiloControles);
  }, [T, datos.tipografia, datos.estiloControles]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const moverPuntero = e => {
      const arrastre = arrastreArbol.current;
      if (!arrastre) return;
      if (Math.abs(e.clientX - arrastre.x) + Math.abs(e.clientY - arrastre.y) > 6) {
        arrastre.movido = true;
        setVistaArrastre({
          x: e.clientX,
          y: e.clientY,
          tipo: arrastre.tipo,
          nombre: arrastre.nombre
        });
      }
    };
    const soltarPuntero = () => {
      const arrastre = arrastreArbol.current;
      if (!arrastre) return;
      if (arrastre.movido && arrastre.destino) soltarArbolRef.current?.(arrastre.tipo, arrastre.destino.id, arrastre.destino.carpetaId);
      suprimirClicArrastre.current = Boolean(arrastre.movido);
      arrastreArbol.current = null;
      setDestinoArbol(null);
      setVistaArrastre(null);
    };
    window.addEventListener('mousemove', moverPuntero);
    window.addEventListener('mouseup', soltarPuntero);
    return () => {
      window.removeEventListener('mousemove', moverPuntero);
      window.removeEventListener('mouseup', soltarPuntero);
    };
  }, []);
  useEffect(() => {
    if (paginaActiva !== 'proyectos' || !anchoTimeline) return undefined;
    const nodo = referenciaTimeline.current?.getScrollableNode?.() || referenciaTimeline.current;
    if (!nodo) return undefined;
    const anchoVisible = nodo.clientWidth || ancho;
    const posicion = calcularDesplazamientoTimeline(fecha, anioTimeline, nodo.scrollWidth || anchoTimeline, anchoVisible);
    referenciaTimeline.current?.scrollTo({ x: posicion, animated: true });
    if (nodo.scrollLeft !== undefined) nodo.scrollLeft = posicion;
    return undefined;
  }, [anioTimeline, fecha, paginaActiva, revisionTimeline, anchoTimeline, ancho]);
  const pedirConfirmacion = (titulo, mensaje, accion) => setConfirmacion({
    titulo,
    mensaje,
    accion
  });
  const actualizarDato = (key, val) => setDatos(d => ({
    ...d,
    [key]: val
  }));
  const crearSemestre = () => {
    const numeros = (datos.semestres || []).map(semestre => Number(String(semestre.nombre || '').match(/\d+/)?.[0]) || 0);
    const siguienteNumero = Math.max((datos.semestres || []).length, ...numeros) + 1;
    const semestre = {
      id: id(),
      nombre: `Semestre ${siguienteNumero}`,
      asignaturas: []
    };
    setDatos(prev => ({
      ...prev,
      semestres: [...(prev.semestres || []), semestre],
      semestreActivoId: semestre.id
    }));
  };
  const seleccionarSemestre = semestreActivoId => actualizarDato('semestreActivoId', semestreActivoId);
  const eliminarSemestre = semestre => {
    if (!semestre?.id || !semestres.some(actual => actual.id === semestre.id)) {
      setAviso('No se encontró el semestre que intentas eliminar.');
      return;
    }
    const asignaturasDelSemestre = semestre.asignaturas || [];
    const idsAsignaturas = new Set(asignaturasDelSemestre.map(asignatura => asignatura.id));
    const idsNotas = asignaturasDelSemestre.flatMap(asignatura => (asignatura.notas || []).map(nota => nota.id).filter(Boolean));
    pedirConfirmacion('Eliminar semestre', `Se eliminará “${semestre.nombre}” y sus ${idsAsignaturas.size} materias con sus apuntes. Las tareas, evaluaciones, eventos, proyectos y sesiones vinculados se conservarán desvinculados. Esta acción no se puede deshacer.`, () => {
      for (const notaId of idsNotas) {
        clearTimeout(temporizadoresNotasRef.current[notaId]);
        delete temporizadoresNotasRef.current[notaId];
        delete contenidosPendientesRef.current[notaId];
      }
      setContenidosNotas(actual => {
        const siguiente = { ...actual };
        idsNotas.forEach(notaId => delete siguiente[notaId]);
        return siguiente;
      });
      Promise.all(idsNotas.map(notaId => borrarContenidoNota(CLAVE_ALMACENAMIENTO, notaId)))
        .catch(error => setEstadoGuardado(`Aviso: no se pudieron limpiar todos los apuntes eliminados: ${error.message || error}`));
      setDatos(prev => {
        const restantes = (prev.semestres || []).filter(actual => actual.id !== semestre.id);
        return {
          ...prev,
          semestres: restantes,
          semestreActivoId: restantes[restantes.length - 1]?.id || null,
          proyectos: (prev.proyectos || []).map(item => idsAsignaturas.has(item.asignaturaId) ? { ...item, asignaturaId: null } : item),
          tareas: (prev.tareas || []).map(item => idsAsignaturas.has(item.asignaturaId) ? { ...item, asignaturaId: null } : item),
          eventosSemana: (prev.eventosSemana || []).map(item => idsAsignaturas.has(item.asignaturaId) ? { ...item, asignaturaId: null } : item),
          evaluaciones: (prev.evaluaciones || []).map(item => idsAsignaturas.has(item.asignaturaId) ? { ...item, asignaturaId: null } : item),
          registros: (prev.registros || []).map(item => idsAsignaturas.has(item.asignaturaId) ? { ...item, asignaturaId: null } : item)
        };
      });
      setAsignaturaAbierta(actual => actual && idsAsignaturas.has(actual.asignaturaId) ? null : actual);
    });
  };
  const agregarAsignatura = (semestreId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    asignaturas: [...(s.asignaturas || []), {
      id: id(),
      nombre,
      completada: false
    }]
  } : s));
  const { agregarCalificacion, editarCalificacion, eliminarCalificacion } = useCalificaciones({
    setDatos,
    mostrarAviso: setAviso,
    pedirConfirmacion
  });
  const alternarAsignaturaCompletada = (semestreId, asignaturaId) => actualizarDato('semestres', (datos.semestres || []).map(semestre => semestre.id === semestreId ? {
    ...semestre,
    asignaturas: (semestre.asignaturas || []).map(asignatura => asignatura.id === asignaturaId ? { ...asignatura, completada: !asignatura.completada } : asignatura)
  } : semestre));
  const renombrarAsignatura = (semestreId, asignaturaId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    asignaturas: s.asignaturas.map(a => a.id === asignaturaId ? {
      ...a,
      nombre
    } : a)
  } : s));
  const ejecutarEliminarAsignatura = (semestreId, asignaturaId) => setDatos(prev => ({
    ...prev,
    semestres: (prev.semestres || []).map(s => s.id === semestreId ? {
      ...s,
      asignaturas: s.asignaturas.filter(a => a.id !== asignaturaId)
    } : s),
    proyectos: (prev.proyectos || []).map(p => p.asignaturaId === asignaturaId ? {
      ...p,
      asignaturaId: null
    } : p),
    tareas: (prev.tareas || []).map(t => t.asignaturaId === asignaturaId ? {
      ...t,
      asignaturaId: null
    } : t),
    registros: (prev.registros || []).map(r => r.asignaturaId === asignaturaId ? {
      ...r,
      asignaturaId: null
    } : r)
  }));
  const eliminarAsignatura = (semestreId, asignaturaId) => {
    const asignatura = semestres.flatMap(s => s.asignaturas || []).find(a => a.id === asignaturaId);
    const notaIds = (asignatura?.notas || []).map(nota => nota.id).filter(Boolean);
    if (!notaIds.length && asignatura && typeof asignatura.apuntes === 'string') notaIds.push(`nota-anterior-${asignatura.id || 'sin-id'}`);
    pedirConfirmacion('Eliminar asignatura', `Se eliminará “${asignatura?.nombre || 'esta asignatura'}”, sus notas y se desvincularán sus proyectos, tareas y registros.`, () => {
      ejecutarEliminarAsignatura(semestreId, asignaturaId);
      for (const notaId of notaIds) {
        clearTimeout(temporizadoresNotasRef.current[notaId]);
        delete temporizadoresNotasRef.current[notaId];
        delete contenidosPendientesRef.current[notaId];
      }
      setContenidosNotas(actual => {
        const siguiente = { ...actual };
        notaIds.forEach(notaId => delete siguiente[notaId]);
        return siguiente;
      });
      Promise.all(notaIds.map(notaId => borrarContenidoNota(CLAVE_ALMACENAMIENTO, notaId)))
        .catch(error => setEstadoGuardado(`Aviso: no se pudieron limpiar todas las notas eliminadas: ${error.message || error}`));
    });
  };
  // Datos derivados y estadísticas del tablero.
  const {
    proyectos,
    proyectosPorId,
    tareasPorId,
    tareasDia,
    registros,
    semestres,
    semestreActual,
    asignaturas,
    hoy,
    segundosPorFecha,
    rangosEstudio,
    bloqueActivo,
    proyectoActual,
    asignaturaEnCursoId,
    proyectoSiguiente,
    tareaSiguiente,
    asignaturasOrdenadas,
    asignaturaMasAtencion,
    asignaturaMenosAtencion
  } = useResumenEstudio(datos, fecha, temporizador);
  const asignaturasTodas = useMemo(() => semestres.flatMap(semestre => semestre.asignaturas || []), [semestres]);
  const sesionesPorSemana = useMemo(() => {
    const grupos = new Map();
    registros.forEach(registro => {
      const fechaSesion = typeof registro.fecha === 'string' && fechaValida(registro.fecha)
        ? parseFecha(registro.fecha)
        : parseFecha(fechaKey(new Date()));
      const lunes = lunesDeSemana(fechaSesion);
      const inicio = fechaKey(lunes);
      if (!grupos.has(inicio)) grupos.set(inicio, { inicio, lunes, registros: [], segundos: 0 });
      const grupo = grupos.get(inicio);
      grupo.registros.push(registro);
      grupo.segundos += registro.segundos ?? (registro.minutos || 0) * 60;
    });
    return [...grupos.values()]
      .sort((a, b) => b.inicio.localeCompare(a.inicio))
      .map(grupo => ({
        ...grupo,
        registros: grupo.registros.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))
      }));
  }, [registros]);
  const actualizarBloque = (blockId, fn) => setDatos(prev => ({
    ...prev,
    proyectos: (prev.proyectos || []).map(p => ({
      ...p,
      ...(p.bloques || []).some(b => b.id === blockId) ? { actualizadoEn: Date.now() } : {},
      bloques: (p.bloques || []).map(b => b.id === blockId ? fn(b) : b)
    }))
  }));
  const guardarTiempoEstudio = useCallback(() => {
    if (!temporizador) return;
    const tiempoMs = milisegundosTranscurridos(temporizador);
    const tiempoRegistrableMs = temporizador.mode === 'countdown' ? Math.min(tiempoMs, temporizador.durationSec * 1000) : tiempoMs;
    const secs = Math.floor(tiempoRegistrableMs / 1000);
    if (secs > 0) {
      const rec = {
        id: id(),
        fecha: temporizador.target?.fecha || fechaKey(new Date()),
        segundos: secs,
        minutos: Math.round(secs / 60),
        proyectoId: temporizador.target?.proyectoId || null,
        bloqueId: temporizador.target?.bloqueId || null,
        subtareaId: temporizador.target?.subtareaId || null,
        tareaId: temporizador.target?.tareaId || null,
        asignaturaId: temporizador.target?.asignaturaId || null
      };
      setDatos(prev => ({
        ...prev,
        registros: [...(prev.registros || []), rec]
      }));
    }
    setTemporizador(null);
  }, [temporizador, setTemporizador]);
  const completarCuentaAtras = useCallback((detalle = {}) => {
    const timerActual = temporizadorActualRef.current;
    guardarTiempoEstudio();
    setAviso(detalle.recuperado
      ? 'El temporizador había terminado mientras Study On estaba cerrada. La sesión se guardó al volver.'
      : '¡Terminó el temporizador! La sesión se guardó.');
    if (!detalle.recuperado && timerActual?.mode === 'countdown') {
      const preferencias = datosActualesRef.current;
      reproducirTonoTemporizador(preferencias.tonoTemporizador, preferencias.volumenTemporizador).catch(error => console.warn('No se pudo reproducir el tono de fin:', error.message || error));
    }
  }, [guardarTiempoEstudio]);
  useEffect(() => {
    if (Platform.OS !== 'web' || !window.electronAPI?.onTimerExpired) return undefined;
    return window.electronAPI.onTimerExpired(detalle => {
      if (!detalle?.sessionId || temporizadorActualRef.current?.sessionId !== detalle.sessionId) return;
      completarCuentaAtras(detalle);
    });
  }, [completarCuentaAtras]);
  const actualizarRegistro = (registroId, cambios) => setDatos(prev => ({
    ...prev,
    registros: (prev.registros || []).map(registro => registro.id === registroId ? {
      ...registro,
      ...cambios
    } : registro)
  }));
  const eliminarRegistro = registroId => setDatos(prev => ({
    ...prev,
    registros: (prev.registros || []).filter(registro => registro.id !== registroId)
  }));
  const exportarRespaldoLocal = async () => {
    try {
      const datosConNotas = await incluirContenidosNotas(datos, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current, true);
      const contenido = exportarRespaldo(datosConNotas);
      const nombre = `study-on-respaldo-${fechaKey(new Date())}.json`;
      if (window.electronAPI?.saveFile) {
        const resultado = await window.electronAPI.saveFile({
          defaultPath: nombre,
          filters: [{
            name: 'Respaldo Study On',
            extensions: ['json']
          }]
        }, contenido);
        if (resultado?.canceled) return;
        if (resultado?.success === false) throw new Error(resultado.error || 'No se pudo guardar el respaldo.');
      } else {
        const enlace = document.createElement('a');
        const url = URL.createObjectURL(new Blob([contenido], {
          type: 'application/json'
        }));
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
      setEstadoGuardado('Respaldo exportado');
    } catch (error) {
      setEstadoGuardado(`Error al exportar respaldo: ${error.message || error}`);
    }
  };
  const aplicarDatosRespaldo = async paquete => {
    const restaurado = await restaurarContenidosRespaldo(paquete, {
      clave: CLAVE_ALMACENAMIENTO,
      sanitizar: sanitizarHtmlNotas,
      separarImagenes: separarImagenesDeNota,
      guardarContenido: guardarContenidoNota,
      guardarContenidos: guardarContenidosNotasEnLote,
      generarId: id
    });
    setContenidosNotas(restaurado.contenidos);
    setDatos(normalizarDatos(restaurado.datos));
    setEstadoGuardado('Respaldo importado; guardando…');
  };
  const importarRespaldoLocal = async archivo => {
    if (!archivo) return;
    try {
      if (archivo.size > MAX_BYTES_RESPALDO) throw new Error('El respaldo supera el límite de 50 MB.');
      const contenido = await archivo.text();
      await aplicarDatosRespaldo(importarRespaldo(contenido));
    } catch (error) {
      setEstadoGuardado(`No se importó el respaldo: ${error.message || error}`);
    }
  };
  const descargarGithub = (confirmar = true) => {
    const ejecutar = async () => {
    try {
      if (typeof window === 'undefined' || !window.electronAPI?.githubDownload) throw new Error('La restauración requiere la aplicación de escritorio Linux.');
      const remoto = await window.electronAPI.githubDownload();
      await aplicarDatosRespaldo(importarRespaldo(remoto.contenido));
      limpiarConflictoGithub();
      await refrescarEstadoGithub();
      setMensajeGithub('Copia remota restaurada en este equipo.');
    } catch (error) {
      setMensajeGithub(`No se pudo restaurar la copia: ${error.message || error}`);
    }
    };
    return confirmar ? pedirConfirmacion('Restaurar desde GitHub', 'Los datos locales actuales serán reemplazados por la copia del repositorio privado.', ejecutar) : ejecutar();
  };
  const reemplazarCopiaGithub = (confirmar = true) => confirmar ? pedirConfirmacion('Reemplazar respaldo remoto', 'La versión actual de este equipo reemplazará el archivo de respaldo en el repositorio privado. GitHub conservará las versiones previas en el historial.', () => sincronizarGithubAhora(true)) : sincronizarGithubAhora(true);
  const agregarProyecto = () => {
    setEdicion({
      nombre: '',
      descripcion: '',
      color: 'accent'
    });
    setModal('proyecto');
  };
  const guardarProyecto = v => {
    const error = validarProyecto({ proyecto: v, proyectos: datos.proyectos || [], asignaturas: asignaturasTodas, idEditando: v.id });
    if (error) {
      setAviso(error);
      return;
    }
    const { requiereAsignatura, ...proyectoGuardable } = v;
    if (v.id) actualizarDato('proyectos', datos.proyectos.map(p => p.id === v.id ? {
      ...p,
      ...proyectoGuardable,
      actualizadoEn: Date.now()
    } : p));else actualizarDato('proyectos', [...datos.proyectos, {
      ...proyectoGuardable,
      id: id(),
      creadoEn: Date.now(),
      actualizadoEn: Date.now(),
      archivado: false,
      enlaces: [],
      bloques: [],
      notas: []
    }]);
    setModal('');
  };
  const eliminarProyecto = proyecto => pedirConfirmacion('Eliminar proyecto', `¿Eliminar “${proyecto.nombre}” y sus bloques? Los registros de estudio se conservarán, pero quedarán sin vincular al proyecto.`, () => {
    const bloques = proyecto.bloques || [];
    const bloquesIds = new Set(bloques.map(bloque => bloque.id));
    const subtareasIds = new Set(bloques.flatMap(bloque => (bloque.subtareas || []).map(subtarea => subtarea.id)));
    const eliminacionesNotasProyecto = [...(proyecto.notas || []), ...(proyecto.notasEliminadas || [])].map(nota => {
      clearTimeout(temporizadoresNotasRef.current[nota.id]);
      delete contenidosPendientesRef.current[nota.id];
      return borrarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
    });
    Promise.all(eliminacionesNotasProyecto).catch(error => setEstadoGuardado(`No se pudieron limpiar todos los apuntes del proyecto: ${error.message || error}`));
    setContenidosNotas(actual => {
      const siguiente = { ...actual };
      (proyecto.notas || []).forEach(nota => delete siguiente[nota.id]);
      return siguiente;
    });
    setDatos(prev => ({
      ...prev,
      proyectos: prev.proyectos.filter(p => p.id !== proyecto.id),
      registros: (prev.registros || []).map(registro => {
        if (registro.proyectoId !== proyecto.id && !bloquesIds.has(registro.bloqueId)) return registro;
        const proyectoVinculado = registro.proyectoId === proyecto.id;
        const actualizado = { ...registro, proyectoId: null };
        if (proyectoVinculado || bloquesIds.has(registro.bloqueId)) actualizado.bloqueId = null;
        if (proyectoVinculado || subtareasIds.has(registro.subtareaId) || bloquesIds.has(registro.bloqueId)) actualizado.subtareaId = null;
        return actualizado;
      })
    }));
    setTemporizador(actual => {
      if (!actual) return actual;
      const proyectoVinculado = actual.target?.proyectoId === proyecto.id;
      const bloqueVinculado = bloquesIds.has(actual.target?.bloqueId);
      if (!proyectoVinculado && !bloqueVinculado) return actual;
      return {
        ...actual,
        target: {
          ...actual.target,
          proyectoId: null,
          ...(proyectoVinculado || bloqueVinculado ? { bloqueId: null, subtareaId: null } : {})
        }
      };
    });
  });
  const agregarBloque = (proyecto = null, date = fecha) => {
    setEdicion({
      proyectoId: proyecto?.id || datos.proyectos[0]?.id || '',
      fecha: date,
      dias: 1,
      titulo: '',
      subtareas: []
    });
    setModal('bloque');
  };
  const guardarBloque = v => {
    const error = validarBloqueProyecto({ bloque: v, proyectos: datos.proyectos || [] });
    if (error) {
      setAviso(error);
      return;
    }
    const proyectoAnterior = datos.proyectos.find(proyecto => (proyecto.bloques || []).some(bloque => bloque.id === v.id));
    const newProjects = datos.proyectos.map(p => ({
      ...p,
      bloques: (p.bloques || []).filter(b => b.id !== v.id)
    }));
    const index = newProjects.findIndex(p => p.id === v.proyectoId);
    if (index < 0) return;
    if (proyectoAnterior && proyectoAnterior.id !== v.proyectoId) {
      const notasTrasladadas = (proyectoAnterior.notas || []).filter(nota => nota.bloqueId === v.id);
      const notasEliminadasTrasladadas = (proyectoAnterior.notasEliminadas || []).filter(nota => nota.bloqueId === v.id);
      const carpetasTrasladadas = (proyectoAnterior.carpetasNotas || []).filter(carpeta => carpeta.bloqueId === v.id);
      for (const proyecto of newProjects) {
        if (proyecto.id === proyectoAnterior.id) {
          proyecto.notas = (proyecto.notas || []).filter(nota => nota.bloqueId !== v.id);
          proyecto.notasEliminadas = (proyecto.notasEliminadas || []).filter(nota => nota.bloqueId !== v.id);
          proyecto.carpetasNotas = (proyecto.carpetasNotas || []).filter(carpeta => carpeta.bloqueId !== v.id);
        }
        if (proyecto.id === v.proyectoId) {
          proyecto.notas = [...(proyecto.notas || []), ...notasTrasladadas];
          proyecto.notasEliminadas = [...(proyecto.notasEliminadas || []), ...notasEliminadasTrasladadas];
          proyecto.carpetasNotas = [...(proyecto.carpetasNotas || []), ...carpetasTrasladadas];
        }
      }
    }
    newProjects[index].bloques = [...newProjects[index].bloques, {
      ...v,
      id: v.id || id(),
      dias: Math.max(1, Number(v.dias) || 1),
      fecha: v.fecha || fecha
    }];
    newProjects[index].actualizadoEn = Date.now();
    setDatos(prev => ({ ...prev, proyectos: newProjects }));
    if (proyectoAnterior && proyectoAnterior.id !== v.proyectoId && proyectoSeleccionadoId === proyectoAnterior.id) {
      setProyectoSeleccionadoId(v.proyectoId);
      setBloqueNotasSeleccionadoId(v.id || null);
    }
    setModal('');
  };
  const eliminarBloque = () => {
    if (bloqueNotasSeleccionadoId === edicion?.id) setBloqueNotasSeleccionadoId(null);
    if (edicion?.id) setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(p => {
      if (!(p.bloques || []).some(bloque => bloque.id === edicion.id)) return p;
      return {
        ...p,
        actualizadoEn: Date.now(),
        bloques: p.bloques.filter(b => b.id !== edicion.id),
        notas: (p.notas || []).map(nota => nota.bloqueId === edicion.id ? { ...nota, bloqueId: null, carpetaId: (p.carpetasNotas || []).some(carpeta => carpeta.id === nota.carpetaId && (!carpeta.bloqueId || carpeta.bloqueId === edicion.id)) ? nota.carpetaId : null } : nota),
        notasEliminadas: (p.notasEliminadas || []).map(nota => nota.bloqueId === edicion.id ? { ...nota, bloqueId: null, carpetaId: (p.carpetasNotas || []).some(carpeta => carpeta.id === nota.carpetaId && (!carpeta.bloqueId || carpeta.bloqueId === edicion.id)) ? nota.carpetaId : null } : nota),
        carpetasNotas: (p.carpetasNotas || []).map(carpeta => carpeta.bloqueId === edicion.id ? { ...carpeta, bloqueId: null } : carpeta)
      };
    }) }));
    setModal('');
  };
  const agregarTarea = v => {
    if (!v.texto?.trim()) return;
    if (v.fecha && !fechaValida(v.fecha)) {
      setAviso('La tarea necesita una fecha válida (AAAA-MM-DD).');
      return;
    }
    actualizarDato('tareas', [...datos.tareas, {
      ...v,
      id: id(),
      fecha: v.fecha || fecha,
      minutos: Number(v.minutos) || 25,
      hecha: false
    }]);
    setModal('');
  };
  const agregarEventoSemanal = (date, hour, asignaturaId = null) => {
    setEdicion({
      titulo: '',
      fecha: date,
      asignaturaId,
      horaInicio: `${pad(hour)}:00`,
      horaFin: `${pad(hour + 1)}:00`
    });
    setModal('eventoSemana');
  };
  const validarHora = hora => {
    if (!hora) return false;
    const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    return regex.test(hora);
  };
  const validarFechaHora = fechaValida;
  const guardarEventoSemanal = v => {
    if (!v.titulo?.trim()) return;
    if (!validarFechaHora(v.fecha)) {
      setAviso('El evento necesita una fecha válida (AAAA-MM-DD).');
      return;
    }
    let horaInicio = v.horaInicio || '09:00';
    let horaFin = v.horaFin || '10:00';

    // Validar formato HH:MM
    if (!validarHora(horaInicio) || !validarHora(horaFin)) {
      setAviso('Escribe las horas con formato HH:MM.');
      return;
    }

    // Garantizar que horaFin sea posterior a horaInicio
    const [hi, mi] = horaInicio.split(':').map(Number);
    const [hf, mf] = horaFin.split(':').map(Number);
    const minutosInicio = hi * 60 + mi;
    const minutosFin = hf * 60 + mf;

    // Si horaFin <= horaInicio, swap them o usar defaults
    if (minutosFin <= minutosInicio) {
      setAviso('La hora final debe ser posterior a la inicial.');
      return;
    }
    const evento = {
      ...v,
      titulo: v.titulo.trim(),
      horaInicio,
      horaFin
    };
    setDatos(prev => ({
      ...prev,
      eventosSemana: v.id ? (prev.eventosSemana || []).map(e => e.id === v.id ? evento : e) : [...(prev.eventosSemana || []), {
        ...evento,
        id: id()
      }]
    }));
    setModal('');
  };
  const eliminarEventoSemanal = () => {
    if (edicion?.id) setDatos(prev => ({
      ...prev,
      eventosSemana: (prev.eventosSemana || []).filter(e => e.id !== edicion.id)
    }));
    setModal('');
  };
  const actualizarEventoSemanal = (eventId, updates) => setDatos(prev => ({
    ...prev,
    eventosSemana: (prev.eventosSemana || []).map(e => e.id === eventId ? {
      ...e,
      ...updates
    } : e)
  }));
  const moverEventoSemanal = (event, dx, dy, anchoDia = 116, pixelesPorHora = 52, inicioSemana = semanaVisible) => {
    actualizarEventoSemanal(event.id, moverEventoConDesplazamiento(event, dx, dy, inicioSemana, anchoDia, pixelesPorHora));
  };
  const ajustarDuracionEventoSemanal = (event, minutes) => {
    actualizarEventoSemanal(event.id, cambiarDuracionEvento(event, minutes));
  };
  const alternarTarea = t => actualizarDato('tareas', datos.tareas.map(x => x.id === t.id ? {
    ...x,
    hecha: !x.hecha
  } : x));
  const moverSemana = n => {
    direccionSemana.current = Math.sign(n) || 1;
    setSemanaVisible(inicio => {
      const nueva = new Date(inicio);
      nueva.setDate(nueva.getDate() + n);
      return nueva;
    });
  };
  const irAHoy = () => {
    const hoy = new Date();
    const claveHoy = fechaKey(hoy);
    direccionAnioTimeline.current = 1;
    direccionAnioMapa.current = 1;
    direccionMes.current = 1;
    direccionSemana.current = 1;
    setDia(hoy);
    setMesCalendario(new Date(hoy));
    setSemanaVisible(lunesDeSemana(hoy));
    setFechaSemanaSeleccionada(claveHoy);
    setAnioTimeline(hoy.getFullYear());
    setAnioMapa(hoy.getFullYear());
    setRevisionTimeline(valor => valor + 1);
  };
  // Cada resumen anual conserva su propio año visible.
  const diasMapa = useMemo(() => crearDiasDelAnio(anioMapa, registros), [registros, anioMapa]);
  const diasTimeline = useMemo(() => crearDiasDelAnio(anioTimeline, registros), [registros, anioTimeline]);
  const racha = useMemo(() => calcularRacha(registros), [registros]);
  const c = colorProyecto;
  // Paneles visibles de la pantalla principal.
  const stats = <PanelEstadisticas registros={registros} rangos={rangosEstudio} temporizador={temporizador} racha={racha} T={T} C={C} compacto={compacto} preferenciasMetricas={datos.preferenciasMetricas} iconos={ICONOS_METRICAS} />;
  const seguimientoSemanal = <PanelSeguimientoSemanal registros={registros} tareas={datos.tareas || []} eventos={datos.eventosSemana || []} rango={rangosEstudio.semana} temporizador={temporizador} metaMinutos={datos.metaSemanalMinutos} T={T} C={C} />;
  const fechasPorCorregir = useMemo(() => [...(datos.proyectos || []).flatMap(proyecto => proyecto.bloques || []), ...(datos.tareas || []), ...(datos.eventosSemana || []), ...(datos.registros || [])].filter(elemento => elemento.fechaOriginalInvalida).length, [datos.proyectos, datos.tareas, datos.eventosSemana, datos.registros]);
  const resumenAhora = <PanelResumenEstudio T={T} C={C} compacto={compacto} temporizador={temporizador} asignaturasOrdenadas={asignaturasOrdenadas} asignaturaEnCursoId={asignaturaEnCursoId} elementos={[{
    titulo: 'Proyecto actual',
    valor: proyectoActual?.nombre || 'Sin proyecto activo',
    detalle: proyectoActual && temporizador?.running ? 'En sesión' : bloqueActivo ? 'En curso' : 'Ahora',
    color: T.accent,
    Icono: BookOpen
  }, {
    titulo: 'Proyecto siguiente',
    valor: proyectoSiguiente?.nombre || 'Sin proyecto',
    detalle: proyectoSiguiente ? 'Próximo en timeline' : 'Agrega un bloque al timeline',
    color: T.accent2,
    Icono: BookOpen
  }, {
    titulo: 'Tarea siguiente',
    valor: tareaSiguiente?.texto || 'Sin tareas pendientes',
    detalle: tareaSiguiente ? `Para ${tareaSiguiente.fecha}` : 'Agrega una tarea',
    color: T.orange,
    Icono: ListTodo
  }]} />;
  const resumenAsignaturas = <PanelResumenEstudio T={T} C={C} compacto={compacto} temporizador={temporizador} asignaturasOrdenadas={asignaturasOrdenadas} asignaturaEnCursoId={asignaturaEnCursoId} elementos={[{
    tipo: 'masTiempo',
    titulo: 'Más tiempo registrado',
    valor: asignaturaMasAtencion?.nombre || 'Sin datos',
    detalle: asignaturaMasAtencion?.segundos ? `${formatearAcumulado(asignaturaMasAtencion.segundos)} estudiados` : 'Sin tiempo registrado',
    color: T.pink,
    Icono: Activity
  }, {
    tipo: 'menosTiempo',
    titulo: 'Menos tiempo registrado',
    valor: asignaturaMenosAtencion?.nombre || 'Sin asignaturas',
    detalle: asignaturaMenosAtencion?.segundos ? `${formatearAcumulado(asignaturaMenosAtencion.segundos)} estudiados` : 'Sin sesiones aún',
    color: T.muted,
    Icono: Activity
  }]} />;
  const graficaSemanal = <View style={[C.panel, {
    padding: 16
  }]}><Text style={{
      fontSize: 14,
      fontWeight: '700',
      color: T.text
    }}>Enfoque semanal</Text><Text style={{
      fontSize: 11,
      color: T.muted,
      marginTop: 3
    }}>Tiempo real registrado</Text><View style={{
      height: 105,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-around',
      marginTop: 13
    }}>{Array.from({
        length: 7
      }, (_, i) => {
        const d = new Date(dia);
        d.setDate(d.getDate() - (d.getDay() + 6) % 7 + i);
        const secs = segundosPorFecha[fechaKey(d)] || 0;
        const h = Math.max(5, Math.min(75, secs / 60 / 3));
        return <View key={i} style={{
          alignItems: 'center',
          gap: 6
        }}><View style={{
            height: 78,
            justifyContent: 'flex-end'
          }}><View style={{
              width: compacto ? 18 : 24,
              height: h,
              borderRadius: 7,
              backgroundColor: T.accent,
              opacity: secs ? 1 : .2
            }} /></View><Text style={{
            fontSize: 9,
            color: T.muted
          }}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'][i]}</Text></View>;
      })}</View></View>;
  const mapaCalor = <View style={[C.panel, {
    padding: 16
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '700',
          color: T.text
        }}>Mapa de calor · {anioMapa}</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>Sólo tiempo registrado</Text></View><View style={{
        flexDirection: 'row',
        gap: 5,
        alignItems: 'center'
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Año anterior" onPress={() => {
          direccionAnioMapa.current = -1;
          setAnioMapa(a => a - 1);
        }}><ChevronLeft size={16} color={T.text} /></BotonNavegacion><Text style={{
          color: T.text,
          fontSize: 11
        }}>{anioMapa}</Text><BotonNavegacion sentido={1} T={T} accessibilityLabel="Año siguiente" onPress={() => {
          direccionAnioMapa.current = 1;
          setAnioMapa(a => a + 1);
        }}><ChevronRight size={16} color={T.text} /></BotonNavegacion></View></View><ScrollView horizontal showsHorizontalScrollIndicator style={{
      marginTop: 13
    }}><ContenidoDeslizable clave={anioMapa} sentido={direccionAnioMapa.current}><View style={{
          height: 90,
          flexDirection: 'column',
          flexWrap: 'wrap',
          gap: 3
        }}>{diasMapa.map(cell => {
            const mins = cell.seconds / 60;
            const color = mins === 0 ? T.panel2 : mins < 25 ? T.accent + '55' : mins < 60 ? T.accent + '99' : mins < 120 ? T.accent : T.accent2;
            return <View key={cell.key} style={{
              width: 10,
              height: 10,
              borderRadius: 3,
              backgroundColor: color
            }} />;
          })}</View></ContenidoDeslizable></ScrollView></View>;
  const timelineAnual = <View style={[C.panel, {
    padding: compacto ? 12 : 16
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 14
    }}><View style={{
        flex: 1
      }}><Text style={{
          fontSize: 15,
          fontWeight: '800',
          color: T.text
        }}>Timeline · {anioTimeline}</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>Cada columna es un día del año</Text></View><View style={{
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center'
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Año anterior" onPress={() => {
          direccionAnioTimeline.current = -1;
          setAnioTimeline(a => a - 1);
        }}><ChevronLeft size={16} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel="Año siguiente" onPress={() => {
          direccionAnioTimeline.current = 1;
          setAnioTimeline(a => a + 1);
        }}><ChevronRight size={16} color={T.text} /></BotonNavegacion><Pressable onPress={() => agregarBloque()} style={[C.button, {
          paddingVertical: 9,
          paddingHorizontal: 10
        }]}><Plus size={14} color="white" /><Text style={{
            color: 'white',
            fontSize: 11,
            fontWeight: '700'
          }}>Bloque</Text></Pressable><Pressable onPress={agregarProyecto} style={[C.button, {
          paddingVertical: 9,
          paddingHorizontal: 10,
          backgroundColor: T.panel2
        }]}><Plus size={14} color={T.accent} /><Text style={{
            color: T.text,
            fontSize: 11,
            fontWeight: '700'
          }}>Proyecto</Text></Pressable></View></View>
 <ScrollView horizontal showsHorizontalScrollIndicator style={{
      marginBottom: 8
    }}><View style={{
        flexDirection: 'row',
        gap: 7
      }}>{proyectos.map(p => <View key={p.id} style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: T.line,
          backgroundColor: T.panel2,
          paddingHorizontal: 8,
          paddingVertical: 6
        }}><Pressable onPress={() => {
            setEdicion({
              ...p
            });
            setModal('proyecto');
          }} style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5
          }}><View style={{
              width: 5,
              height: 17,
              borderRadius: 4,
              backgroundColor: c(p.color, T)
            }} /><Text numberOfLines={1} style={{
              maxWidth: 105,
              color: T.text,
              fontSize: 9,
              fontWeight: '700'
            }}>{p.nombre}</Text></Pressable><Pressable hitSlop={6} onPress={() => agregarBloque(p)}><Plus size={12} color={T.muted} /></Pressable><Pressable hitSlop={6} accessibilityLabel={`Eliminar proyecto ${p.nombre}`} onPress={() => eliminarProyecto(p)}><Trash2 size={12} color={T.danger} /></Pressable></View>)}</View></ScrollView><ScrollView ref={referenciaTimeline} horizontal showsHorizontalScrollIndicator style={{
      flexGrow: 0
    }}><ContenidoDeslizable clave={anioTimeline} sentido={direccionAnioTimeline.current}><View onLayout={evento => setAnchoTimeline(evento.nativeEvent.layout.width)} style={{
          width: 44 + diasTimeline.length * 24
        }}><View style={{
            height: 37,
            flexDirection: 'row',
            marginLeft: 44
          }}>{diasTimeline.map(d => {
              const day = parseFecha(d.key);
              const actual = fechaKey(dia) === d.key;
              return <View key={d.key} style={{
                width: 24,
                borderLeftWidth: day.getDate() === 1 ? 1 : 0,
                borderColor: T.line,
                justifyContent: 'flex-end',
                paddingBottom: 3,
                backgroundColor: actual ? T.accent + '22' : 'transparent'
              }}>{day.getDate() === 1 && <Text numberOfLines={1} style={{
                  fontSize: 8,
                  color: T.muted,
                  position: 'absolute',
                  left: 2,
                  top: 0,
                  width: 38
                }}>{new Intl.DateTimeFormat('es', {
                    month: 'short'
                  }).format(day)}</Text>}<Text style={{
                  fontSize: 8,
                  textAlign: 'center',
                  color: actual ? T.accent : T.muted,
                  fontWeight: actual ? '800' : '500'
                }}>{day.getDate()}</Text></View>;
            })}</View>{proyectos.map((p, pi) => <View key={p.id} style={{
            height: 54,
            flexDirection: 'row',
            borderTopWidth: 1,
            borderColor: T.line
          }}><View style={{
              width: 44,
              justifyContent: 'center',
              paddingRight: 4
            }}><Text numberOfLines={1} style={{
                fontSize: 9,
                color: T.muted
              }}>{p.nombre}</Text></View><View style={{
              width: diasTimeline.length * 24,
              position: 'relative',
              backgroundColor: pi % 2 ? T.panel : T.bg + '33'
            }}>{diasTimeline.map(d => {
                const day = parseFecha(d.key);
                return <Pressable key={d.key} onPress={() => agregarBloque(p, d.key)} style={{
                  position: 'absolute',
                  left: diaDelAnio(d.key, anioTimeline) * 24,
                  width: 24,
                  height: '100%',
                  borderLeftWidth: day.getDate() === 1 ? 1 : 0,
                  borderColor: T.line + '99',
                  backgroundColor: fecha === d.key ? T.accent + '12' : 'transparent'
                }} />;
              })}{p.bloques.filter(b => String(b.fecha).startsWith(String(anioTimeline))).map(b => <BloqueTimelineArrastrable key={b.id} block={b} project={p} T={T} enabled={datos.arrastrarHabilitado} left={diaDelAnio(b.fecha, anioTimeline) * 24} width={Math.max(1, Number(b.dias) || 1) * 24} onPress={() => abrirDetalleBloque(b, p)} onMove={delta => actualizarBloque(b.id, x => moverBloquePorDias(x, delta))} onResize={delta => actualizarBloque(b.id, x => alargarBloquePorDias(x, delta))} />)}</View></View>)}</View></ContenidoDeslizable></ScrollView><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8
    }}><Text style={{
        fontSize: 9,
        color: T.muted
      }}>Ene</Text><Text style={{
        fontSize: 9,
        color: T.muted
      }}>Jun</Text><Text style={{
        fontSize: 9,
        color: T.muted
      }}>Dic</Text></View><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 7
    }}><Text style={{ fontSize: 9, color: T.muted }}>Configura el arrastre desde Configuración.</Text><Text style={{
        fontSize: 9,
        color: T.muted,
        flex: 1
      }}>Toca un día vacío para crear un bloque. Los números muestran cada día.</Text></View></View>;
  const crearNotaEnAsignatura = idAsignatura => {
    if (!idAsignatura) {
      setAviso('Agrega una asignatura para crear apuntes.');
      return;
    }
    setPaginaActiva('universidad');
    setAsignaturaAbierta({ asignaturaId: idAsignatura, notaId: null, carpetaId: null });
    setNotaPendienteAsignatura(idAsignatura);
  };
  const abrirEstudioActivo = async asignaturaId => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.openStudyWindow) { setAviso('Estudio activo en ventana independiente está disponible en Study On para escritorio.'); return; }
    try {
      const actual = datosActualesRef.current;
      await api.openStudyWindow({
        asignaturaId,
        tema: actual.tema,
        asignaturas: (actual.semestres || []).flatMap(semestre => semestre.asignaturas || []).filter(item => item && typeof item === 'object').map(item => ({
          id: item.id,
          nombre: item.nombre,
          notas: (item.notas || []).map(nota => ({ id: nota.id, titulo: nota.titulo }))
        })),
        preguntas: actual.preguntasEstudio || []
      });
    } catch (error) { setAviso(`No se pudo abrir Estudio activo: ${error.message || error}`); }
  };
  const panelSemestres = <PanelSemestres semestres={semestres} activoId={semestreActual?.id} ancho="100%" T={T} C={C} onSeleccionar={seleccionarSemestre} onCrear={crearSemestre} onEliminarSemestre={eliminarSemestre} onAgregarAsignatura={agregarAsignatura} onRenombrarAsignatura={renombrarAsignatura} onEliminarAsignatura={eliminarAsignatura} onAlternarAsignatura={alternarAsignaturaCompletada} onAgregarCalificacion={agregarCalificacion} onEditarCalificacion={editarCalificacion} onEliminarCalificacion={eliminarCalificacion} onAbrirEstudioActivo={abrirEstudioActivo} onAbrirAsignatura={idAsignatura => setAsignaturaAbierta({
    asignaturaId: idAsignatura,
    notaId: null
  })} onCrearNota={crearNotaEnAsignatura} />;
  function abrirDetalleBloque(b, p) {
    setSeleccion({
      ...b,
      proyecto: p
    });
    setModal('detalle');
  }
  const guardarFechaRegistro = (registro, fechaNueva) => {
    if (!fechaValida(fechaNueva)) {
      setAviso('La sesión necesita una fecha válida (AAAA-MM-DD).');
      return;
    }
    actualizarRegistro(registro.id, { fecha: fechaNueva, fechaOriginalInvalida: undefined });
  };
  const asignaturasParaRegistros = useMemo(() => (datos.semestres || []).flatMap(semestre => (semestre.asignaturas || []).map(asignatura => ({
    ...asignatura,
    semestreNombre: semestre.nombre
  }))), [datos.semestres]);
  const asignaturasRegistroPorId = useMemo(() => new Map(asignaturasParaRegistros.map(asignatura => [asignatura.id, asignatura])), [asignaturasParaRegistros]);
  const asignaturaRegistro = registro => asignaturasRegistroPorId.get(registro.asignaturaId)
    || asignaturasRegistroPorId.get(proyectosPorId.get(registro.proyectoId)?.asignaturaId)
    || asignaturasRegistroPorId.get(tareasPorId.get(registro.tareaId)?.asignaturaId);
  const asignarMateriaRegistro = (registro, asignaturaId) => {
    actualizarRegistro(registro.id, asignaturaId
      ? { asignaturaId }
      : { asignaturaId: null, proyectoId: null, bloqueId: null, tareaId: null, subtareaId: null });
    setRegistroAsignaturaAbierta(null);
  };
  const panelSesiones = revisionDetallada ? <View style={[C.panel, {
    padding: 14
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}><View><Text style={{
          color: T.text,
          fontSize: 13,
          fontWeight: '800'
        }}>Sesiones registradas</Text><Text style={{
          color: T.muted,
          fontSize: 9
        }}>{registros.length} sesiones · agrupadas por semana; doble clic en duración o fecha para editar</Text></View><History size={15} color={T.accent} /></View><ScrollView style={{
      height: 220,
      marginTop: 7
    }} nestedScrollEnabled>{sesionesPorSemana.map(grupo => <View key={grupo.inicio} style={{ marginBottom: 7 }}><View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 5,
        borderTopWidth: 1,
        borderColor: T.line
      }}><Text style={{ color: T.text, fontSize: 9, fontWeight: '800' }}>Semana del {new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(grupo.lunes)} · {grupo.registros.length} sesiones</Text><Text style={{ color: T.accent, fontSize: 9, fontWeight: '700' }}>{formatearAcumulado(grupo.segundos)}</Text></View>{grupo.registros.map(registro => <View key={registro.id} style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        borderTopWidth: 1,
        borderColor: T.line,
        paddingVertical: 6
      }}><View style={{ width: 150 }}>{registro.fechaOriginalInvalida && <Text numberOfLines={2} style={{ color: T.orange, fontSize: 8 }}>Original inválida: {registro.fechaOriginalInvalida}</Text>}<CampoFecha value={registro.fecha || ''} onChange={valor => guardarFechaRegistro(registro, valor)} T={T} compact style={{ color: T.muted, fontSize: 9, padding: 4, backgroundColor: T.panel2, borderRadius: 5 }} /></View><View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={{
          color: T.text,
          fontSize: 9
        }} numberOfLines={1}>{proyectosPorId.get(registro.proyectoId)?.nombre || tareasPorId.get(registro.tareaId)?.texto || 'Sesión de estudio'}</Text><Pressable onPress={() => setRegistroAsignaturaAbierta(actual => actual === registro.id ? null : registro.id)} accessibilityRole="button" accessibilityLabel="Cambiar asignatura de esta sesión" style={{ alignSelf: 'flex-start', paddingVertical: 2 }}><Text style={{ color: T.accent, fontSize: 8 }}>{asignaturaRegistro(registro)?.nombre || 'Sin asignatura'} · cambiar</Text></Pressable>{registroAsignaturaAbierta === registro.id && <ScrollView horizontal showsHorizontalScrollIndicator style={{ maxWidth: 200 }}><View style={{ flexDirection: 'row', gap: 4, paddingVertical: 2 }}><Pressable onPress={() => asignarMateriaRegistro(registro, null)} style={{ paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 8 }}>Sin asignatura</Text></Pressable>{asignaturasParaRegistros.map(asignatura => <Pressable key={asignatura.id} onPress={() => asignarMateriaRegistro(registro, asignatura.id)} style={{ paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 8 }}>{asignatura.nombre} · {asignatura.semestreNombre}</Text></Pressable>)}</View></ScrollView>}</View><TextInput key={`${registro.id}-${registro.segundos}`} defaultValue={String(Math.max(1, Math.round((registro.segundos || (registro.minutos || 0) * 60) / 60)))} keyboardType="number-pad" onSubmitEditing={e => actualizarRegistro(registro.id, {
          segundos: Math.max(1, Number(e.nativeEvent.text) || 1) * 60
        })} onBlur={e => {
          const segundos = Math.max(1, Number(e.nativeEvent.text) || 1) * 60;
          if (segundos !== registro.segundos) actualizarRegistro(registro.id, {
            segundos,
            minutos: Math.round(segundos / 60)
          });
        }} style={{
          width: 47,
          color: T.text,
          fontSize: 9,
          padding: 4,
          backgroundColor: T.panel2,
          borderRadius: 5
        }} /><Text style={{
          color: T.muted,
          fontSize: 8
      }}>min</Text><Pressable onPress={() => eliminarRegistro(registro.id)} accessibilityLabel="Eliminar sesión registrada" style={{
          padding: 4
        }}><Trash2 size={12} color={T.danger} /></Pressable></View>)}</View>)}</ScrollView></View> : null;

  const panelTareas = <View style={[C.panel, { flex: 1, minHeight: 0, padding: 14 }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 9 }}>
      <View><Text style={{ fontSize: 14, fontWeight: '700', color: T.text }}>Tareas · {new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(dia)}</Text><Text style={{ fontSize: 10, color: T.muted, marginTop: 3 }}>{tareasDia.filter(t => t.hecha).length}/{tareasDia.length} completadas</Text></View>
      <Pressable onPress={() => { setEdicion({ texto: '', minutos: 25, asignaturaId: null, fecha: fechaKey(dia) }); setModal('tarea'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Plus size={15} color={T.accent} /><Text style={{ fontSize: 11, color: T.accent, fontWeight: '700' }}>Nueva</Text></Pressable>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} nestedScrollEnabled showsVerticalScrollIndicator>
      {tareasDia.map(tarea => <View key={tarea.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: T.line }}>
        <Pressable onPress={() => alternarTarea(tarea)} style={{ width: 18, height: 18, borderRadius: 6, borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha && <Check size={12} color="white" />}</Pressable>
        <Text numberOfLines={2} style={{ flex: 1, color: tarea.hecha ? T.muted : T.text, fontSize: 11, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text>
        <Pressable onPress={() => iniciarTemporizadorConAudio({ tareaId: tarea.id, asignaturaId: tarea.asignaturaId }, 'countdown', tarea.minutos)}><Timer size={14} color={T.accent} /></Pressable>
        <Text style={{ color: T.muted, fontSize: 9 }}>{tarea.minutos}m</Text>
        <Pressable onPress={() => { setEdicion({ ...tarea }); setModal('editarTarea'); }}><Pencil size={13} color={T.muted} /></Pressable>
        <Pressable onPress={() => pedirConfirmacion('Eliminar tarea', `¿Eliminar “${tarea.texto}”?`, () => actualizarDato('tareas', datos.tareas.filter(item => item.id !== tarea.id)))}><X size={13} color={T.muted} /></Pressable>
      </View>)}
      {!tareasDia.length && <Text style={{ color: T.muted, fontSize: 11, paddingVertical: 8 }}>Sin tareas para este día.</Text>}
    </ScrollView>
  </View>;
  const objetivoTimer = temporizador?.target || {};
  const tareaTimer = datos.tareas.find(tarea => tarea.id === objetivoTimer.tareaId);
  const proyectoTimer = datos.proyectos.find(proyecto => proyecto.id === objetivoTimer.proyectoId);
  const asignaturaTimer = semestres.flatMap(semestre => semestre.asignaturas || []).find(asignatura => asignatura.id === objetivoTimer.asignaturaId);
  const contextoTimer = tareaTimer?.texto || proyectoTimer?.nombre || asignaturaTimer?.nombre || '';
  const claveNotaReanudacion = objetivoTimer.subtareaId ? `subtarea:${objetivoTimer.subtareaId}`
    : objetivoTimer.tareaId ? `tarea:${objetivoTimer.tareaId}`
      : objetivoTimer.bloqueId ? `bloque:${objetivoTimer.bloqueId}`
        : objetivoTimer.proyectoId ? `proyecto:${objetivoTimer.proyectoId}`
          : objetivoTimer.asignaturaId ? `asignatura:${objetivoTimer.asignaturaId}` : 'personal';
  const notaReanudacionActual = datos.notasReanudacion?.[claveNotaReanudacion] || '';
  const guardarNotaReanudacion = texto => actualizarDato('notasReanudacion', {
    ...(datos.notasReanudacion || {}),
    [claveNotaReanudacion]: texto.slice(0, 280)
  });
  const calendarioPanel = <View style={[C.panel, {
    padding: 16
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10
    }}><Text style={{
        fontSize: 14,
        fontWeight: '700',
        color: T.text,
        textTransform: 'capitalize'
      }}>{new Intl.DateTimeFormat('es', {
          month: 'long',
          year: 'numeric'
        }).format(mesCalendario)}</Text><View style={{
        flexDirection: 'row',
        gap: 10
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Mes anterior" onPress={() => {
          direccionMes.current = -1;
          const d = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
          setMesCalendario(d);
        }}><ChevronLeft size={17} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel="Mes siguiente" onPress={() => {
          direccionMes.current = 1;
          const d = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
          setMesCalendario(d);
        }}><ChevronRight size={17} color={T.text} /></BotonNavegacion></View></View><View style={{
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 5
    }}>{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => <Text key={i} style={{
        width: '14.285%',
        textAlign: 'center',
        color: T.muted,
        fontSize: 9,
        fontWeight: '700'
      }}>{d}</Text>)}</View><ContenidoDeslizable clave={`${mesCalendario.getFullYear()}-${mesCalendario.getMonth()}`} sentido={direccionMes.current}><CuadriculaCalendario compacto dia={mesCalendario} selectedDate={dia} T={T} datos={datos} festivos={obtenerFestivosColombia(mesCalendario.getFullYear())} evaluaciones={datos.evaluaciones || []} onSelect={d => {
        setDia(d);
      }} /></ContenidoDeslizable><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 6 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: T.danger }} /><Text style={{ color: T.muted, fontSize: 8 }}>Festivos de Colombia</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: T.orange }} /><Text style={{ color: T.muted, fontSize: 8 }}>Evaluaciones</Text></View></View></View>;
  // Preparación de la semana, de lunes a domingo.
  const semanaInicio = new Date(semanaVisible);
  const diasSemana = Array.from({
    length: 7
  }, (_, i) => {
    const d = new Date(semanaInicio);
    d.setDate(d.getDate() + i);
    return d;
  });
  const horasDia = Array.from({
    length: 24
  }, (_, i) => i);
  const festivosSemana = new Map([...new Set(diasSemana.map(diaSemana => diaSemana.getFullYear()))].flatMap(anio => obtenerFestivosColombia(anio)).map(festivo => [festivo.fecha, festivo.nombre]));
  const alturaHora = Math.max(16, Math.min(compacto ? 28 : 34, (Dimensions.get('window').height - 250) / 24));
  const anchoColumnaSemana = Math.max(1, (anchoVistaSemanal - (compacto ? 38 : 46)) / 7);
  const anchoGutterSemana = compacto ? 38 : 46;
  // Vista semanal independiente de los bloques del timeline anual.
  const vistaSemanalCuadricula = <View style={[C.panel, {
    padding: 16
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '800',
          color: T.text
        }}>Vista semanal</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>{new Intl.DateTimeFormat('es', {
            day: 'numeric',
            month: 'short'
          }).format(diasSemana[0])} — {new Intl.DateTimeFormat('es', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          }).format(diasSemana[6])}</Text></View><View style={{
        flexDirection: 'row',
        gap: 12
        }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Semana anterior" onPress={() => moverSemana(-7)}><ChevronLeft size={18} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel="Semana siguiente" onPress={() => moverSemana(7)}><ChevronRight size={18} color={T.text} /></BotonNavegacion></View></View><ContenidoDeslizable clave={fechaKey(semanaInicio)} sentido={direccionSemana.current} style={{ width: '100%' }}><View style={{ width: '100%' }} onLayout={evento => setAnchoVistaSemanal(evento.nativeEvent.layout.width)}><View style={{
            flexDirection: 'row',
            width: '100%'
          }}><View style={{ width: anchoGutterSemana, flexShrink: 0 }} />{diasSemana.map((d, i) => {
              const key = fechaKey(d);
              return <Pressable key={key} className="study-calendar-cell" onPress={() => setFechaSemanaSeleccionada(key)} style={{
                flex: 1,
                minWidth: 0,
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 2,
                borderColor: fechaSemanaSeleccionada === key ? T.accent : T.line
              }}><Text style={{
                  fontSize: 10,
                  color: fechaSemanaSeleccionada === key ? T.accent : T.muted,
                  fontWeight: '700'
                }}>{['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][i]}</Text><Text style={{
                  fontSize: 13,
                  color: T.text,
                  fontWeight: '800',
                  marginTop: 3
                }}>{pad(d.getDate())}</Text></Pressable>;
            })}</View><View style={{
            flexDirection: 'row'
          }}><View style={{
              width: anchoGutterSemana,
              flexShrink: 0
            }} /><View style={{
              flex: 1,
              minWidth: 0,
              flexDirection: 'row',
              gap: 0,
              paddingVertical: 6
            }}>{diasSemana.map(d => {
                const key = fechaKey(d);
                const list = (datos.eventosSemana || []).filter(e => e.fecha === key && !e.horaInicio);
                return <View key={key} style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 30,
                  gap: 3
                }}>{list.map(e => <Pressable key={e.id} onPress={() => {
                    setEdicion({
                      ...e
                    });
                    setModal('eventoSemana');
                  }} style={{
                    padding: 4,
                    borderRadius: 5,
                    backgroundColor: T.accent + '22',
                    borderLeftWidth: 2,
                    borderLeftColor: T.accent
                  }}><Text numberOfLines={1} style={{
                      fontSize: 8,
                      color: T.text,
                      fontWeight: '700'
                    }}>{e.titulo}</Text></Pressable>)}</View>;
              })}</View></View><View style={{
            flexDirection: 'row'
          }}><View style={{
              width: anchoGutterSemana,
              flexShrink: 0
            }}>{horasDia.map(h => <View key={h} style={{
                height: alturaHora,
                justifyContent: 'flex-start'
              }}><Text style={{
                  fontSize: 9,
                  color: T.muted,
                  marginTop: -6
                }}>{pad(h)}:00</Text></View>)}</View>{diasSemana.map(d => {
              const key = fechaKey(d);
              const eventos = (datos.eventosSemana || []).filter(e => e.fecha === key && e.horaInicio);
              return <View key={key} style={{
                flex: 1,
                minWidth: 0,
                height: horasDia.length * alturaHora,
                position: 'relative',
                borderLeftWidth: 1,
                borderColor: T.line
              }}>{horasDia.map(h => <Pressable key={h} onPress={() => agregarEventoSemanal(key, h)} style={{
                  height: alturaHora,
                  borderTopWidth: 1,
                  borderColor: T.line + '99'
                }} />)}{eventos.map(e => {
                  const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
                  const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
                  const top = (sh + sm / 60) * alturaHora;
                  const height = Math.max(24, (eh + em / 60 - (sh + sm / 60)) * alturaHora);
                  if (top < 0 || top >= horasDia.length * alturaHora) return null;
                  return <EventoSemanalArrastrable key={e.id} evento={e} T={T} anchoDia={anchoColumnaSemana} pixelesPorHora={alturaHora} fechaInicioSemana={fechaKey(semanaInicio)} top={top} height={Math.min(height, horasDia.length * alturaHora - top)} onSelect={() => {
                    setEdicion({
                      ...e
                    });
                    setModal('eventoSemana');
                  }} onMove={(dx, dy) => moverEventoSemanal(e, dx, dy, anchoColumnaSemana, alturaHora, semanaInicio)} onResize={minutes => ajustarDuracionEventoSemanal(e, minutes)} />;
                })}</View>;
            })}</View></View></ContenidoDeslizable><Text style={{
      fontSize: 9,
      color: T.muted,
      marginTop: 8
    }}>Eventos semanales independientes del timeline. Pulsa una franja para agregar uno.</Text></View>;

  const altoAgendaSemanal = Math.min(660, Math.max(450, Dimensions.get('window').height - 185));
  const vistaSemanalAgenda = <View style={[C.panel, { padding: 12, gap: 6, height: altoAgendaSemanal }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Agenda semanal</Text><Text style={{ color: T.muted, fontSize: 9 }}>Lunes a domingo · ordenada por hora</Text></View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel="Semana anterior" onPress={() => moverSemana(-7)}><ChevronLeft size={16} color={T.text} /></BotonNavegacion>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel="Semana siguiente" onPress={() => moverSemana(7)}><ChevronRight size={16} color={T.text} /></BotonNavegacion>
      </View>
    </View>
    <View style={{ flex: 1, minHeight: 0, gap: 4 }}>{diasSemana.map(diaSemana => {
      const claveDia = fechaKey(diaSemana);
      const eventosDia = (datos.eventosSemana || []).filter(evento => evento.fecha === claveDia).sort((a, b) => (a.horaInicio || '').localeCompare(b.horaInicio || ''));
      const festivo = festivosSemana.get(claveDia);
      return <View key={claveDia} style={{ flex: 1, minHeight: 0, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: T.panel2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: compacto ? 116 : 152 }}>
          <Text numberOfLines={1} style={{ color: festivo ? T.danger : T.text, fontSize: 9, fontWeight: '800' }}>{new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' }).format(diaSemana)}{festivo ? ` · ${festivo}` : ''}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 4, overflow: 'hidden' }}>{eventosDia.slice(0, 2).map(evento => <Pressable key={evento.id} onPress={() => { setEdicion({ ...evento }); setModal('eventoSemana'); }} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, borderRadius: 6, backgroundColor: T.panel, borderLeftWidth: 2, borderLeftColor: T.accent }}>
          <Text numberOfLines={1} style={{ color: T.accent, fontSize: 8, fontWeight: '700' }}>{evento.horaInicio || 'Todo el día'}</Text><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 9 }}>{evento.titulo}</Text>
        </Pressable>)}{eventosDia.length > 2 && <Text style={{ alignSelf: 'center', color: T.muted, fontSize: 8 }}>+{eventosDia.length - 2}</Text>}{!eventosDia.length && !festivo && <Text style={{ color: T.muted, fontSize: 8 }}>Sin eventos</Text>}</View>
        <Pressable onPress={() => agregarEventoSemanal(claveDia, 9)} accessibilityRole="button" accessibilityLabel={`Agregar evento el ${claveDia}`} style={{ width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: T.accent + '20' }}><Plus size={12} color={T.accent} /></Pressable>
      </View>;
    })}</View>
  </View>;
  const vistaSemanal = <View style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {[['cuadricula', 'Cuadrícula'], ['agenda', 'Agenda']].map(([modo, titulo]) => <Pressable key={modo} onPress={() => setVistaSemanaCompacta(modo)} accessibilityRole="button" accessibilityState={{ selected: vistaSemanaCompacta === modo }} style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: vistaSemanaCompacta === modo ? T.accent + '24' : T.panel2, borderWidth: 1, borderColor: vistaSemanaCompacta === modo ? T.accent : T.line }}><Text style={{ color: vistaSemanaCompacta === modo ? T.accent : T.muted, fontSize: 9, fontWeight: '700' }}>{titulo}</Text></Pressable>)}
    </View>
    <ContenidoDeslizable clave={vistaSemanaCompacta} style={{ width: '100%' }}>{vistaSemanaCompacta === 'agenda' ? vistaSemanalAgenda : vistaSemanalCuadricula}</ContenidoDeslizable>
  </View>;
  const abrirVentanaConfiguracion = () => {
    if (typeof window === 'undefined' || !window.electronAPI?.openSettingsWindow) {
      setAviso('La ventana de Configuración requiere Study On para escritorio.');
      return;
    }
    const estadoSeguroGithub = {
      disponible: estadoGithub?.disponible === true,
      conectado: estadoGithub?.conectado === true,
      almacenamientoSeguro: estadoGithub?.almacenamientoSeguro === true,
      branch: estadoGithub?.branch || 'main',
      ultimaSincronizacion: estadoGithub?.ultimaSincronizacion || null
    };
    void window.electronAPI.openSettingsWindow({
      datos: { tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles, escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador, arrastrarHabilitado: datos.arrastrarHabilitado, metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, sincronizacionGithub: datos.sincronizacionGithub },
      github: { estado: estadoSeguroGithub, mensaje: mensajeGithub, sincronizando: sincronizandoGithub, conflicto: conflictoGithub }
    }).catch(error => setAviso(`No se pudo abrir Configuración: ${error.message || error}`));
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.electronAPI?.updateSettingsContext) return undefined;
    const estado = { disponible: estadoGithub?.disponible === true, conectado: estadoGithub?.conectado === true, almacenamientoSeguro: estadoGithub?.almacenamientoSeguro === true, branch: estadoGithub?.branch || 'main', ultimaSincronizacion: estadoGithub?.ultimaSincronizacion || null };
    void window.electronAPI.updateSettingsContext({ datos: { tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles, escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador, arrastrarHabilitado: datos.arrastrarHabilitado, metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, sincronizacionGithub: datos.sincronizacionGithub }, github: { estado, mensaje: mensajeGithub, sincronizando: sincronizandoGithub, conflicto: conflictoGithub } }).catch(() => {});
  }, [datos.tema, datos.tipografia, datos.estiloControles, datos.escalaTexto, datos.paginaInicial, datos.tonoTemporizador, datos.volumenTemporizador, datos.arrastrarHabilitado, datos.metaSemanalMinutos, datos.preferenciasMetricas, datos.sincronizacionGithub, estadoGithub, mensajeGithub, sincronizandoGithub, conflictoGithub]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.electronAPI?.onSettingsAction) return undefined;
    return window.electronAPI.onSettingsAction(async accion => {
      try {
        if (accion.tipo === 'preferencia') actualizarDato(accion.campo, accion.valor);
        else if (accion.tipo === 'token') setTokenGithub(accion.valor);
        else if (accion.tipo === 'conectar') await conectarGithub(accion.token);
        else if (accion.tipo === 'desconectarConfirmado') await desconectarGithubReal();
        else if (accion.tipo === 'subir') await sincronizarGithubAhora(false);
        else if (accion.tipo === 'restaurarConfirmado') await descargarGithub(false);
        else if (accion.tipo === 'reemplazarConfirmado') await reemplazarCopiaGithub(false);
        else if (accion.tipo === 'exportar') await exportarRespaldoLocal();
        else if (accion.tipo === 'importarConfirmado') await aplicarDatosRespaldo(importarRespaldo(accion.contenido));
        else if (accion.tipo === 'restablecerConfirmado') setDatos(actual => ({ ...actual, tema: inicial.tema, tipografia: inicial.tipografia, estiloControles: inicial.estiloControles, escalaTexto: inicial.escalaTexto, paginaInicial: inicial.paginaInicial, tonoTemporizador: inicial.tonoTemporizador, volumenTemporizador: inicial.volumenTemporizador, arrastrarHabilitado: inicial.arrastrarHabilitado, metaSemanalMinutos: inicial.metaSemanalMinutos, preferenciasMetricas: inicial.preferenciasMetricas, sincronizacionGithub: inicial.sincronizacionGithub }));
      } catch (error) { setEstadoGuardado(`Configuración: ${error.message || error}`); }
    });
  }, [datos, estadoGithub, tokenGithub, conectarGithub, sincronizarGithubAhora, descargarGithub, reemplazarCopiaGithub, exportarRespaldoLocal]);
  const guardarPreguntaRepaso = valores => {
    const actuales = datosActualesRef.current.preguntasEstudio || [];
    if (actuales.length >= LIMITE_PREGUNTAS_ESTUDIO) throw new Error(`Has alcanzado el límite de ${LIMITE_PREGUNTAS_ESTUDIO} preguntas.`);
    const nueva = crearPreguntaEstudio(valores, fechaKey(new Date()));
    setDatos(prev => ({ ...prev, preguntasEstudio: [...(prev.preguntasEstudio || []), nueva] }));
  };
  const calificarPreguntaRepaso = (preguntaId, resultado) => setDatos(prev => {
    const tarjeta = (prev.preguntasEstudio || []).find(pregunta => pregunta.id === preguntaId);
    if (!tarjeta) return prev;
    const hoy = fechaKey(new Date());
    const evento = crearEventoRepaso(tarjeta, resultado, hoy);
    const historial = [...(prev.historialRepasosEstudio || []), evento].slice(-LIMITE_HISTORIAL_REPASOS);
    return {
      ...prev,
      historialRepasosEstudio: historial,
      preguntasEstudio: (prev.preguntasEstudio || []).map(pregunta => pregunta.id === preguntaId
        ? calificarPregunta(pregunta, resultado, hoy)
        : pregunta)
    };
  });
  const editarPreguntaRepaso = (preguntaId, valores) => {
    const actual = (datosActualesRef.current.preguntasEstudio || []).find(pregunta => pregunta.id === preguntaId);
    const actualizada = actualizarPreguntaEstudio(actual, valores);
    setDatos(prev => ({ ...prev, preguntasEstudio: (prev.preguntasEstudio || []).map(pregunta => pregunta.id === preguntaId ? actualizada : pregunta) }));
  };
  const eliminarPreguntaRepaso = preguntaId => setDatos(prev => ({
    ...prev,
    preguntasEstudio: (prev.preguntasEstudio || []).filter(pregunta => pregunta.id !== preguntaId)
  }));
  useEffect(() => {
    if (cargando || !cargaSegura || typeof window === 'undefined' || !window.electronAPI?.updateStudyContext) return;
    const asignaturasEstudio = (datos.semestres || []).flatMap(semestre => semestre.asignaturas || [])
      .filter(item => item && typeof item === 'object')
      .map(item => ({ id: item.id, nombre: item.nombre, notas: (item.notas || []).map(nota => ({ id: nota.id, titulo: nota.titulo })) }));
    window.electronAPI.updateStudyContext({ asignaturas: asignaturasEstudio, preguntas: datos.preguntasEstudio || [], historialRepasos: datos.historialRepasosEstudio || [], tema: datos.tema })
      .catch(error => console.error('No se pudo actualizar la ventana de Estudio activo:', error));
  }, [datos, cargando, cargaSegura]);
  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.onStudyAction) return undefined;
    return api.onStudyAction(async accion => {
      let confirmacionAccion = { solicitudId: accion.solicitudId, ok: true };
      try {
        if (accion.tipo === 'crear' || accion.tipo === 'editar') {
          const asignatura = asignaturasTodas.find(item => item.id === accion.asignaturaId);
          if (!asignatura) throw new Error('La asignatura ya no existe. Elige otra materia para guardar la tarjeta.');
          const nota = (asignatura.notas || []).find(item => item.id === accion.notaId) || null;
          if (accion.notaId && !nota) throw new Error('La nota ya no pertenece a esta asignatura. Revisa el vínculo antes de guardar.');
          const valores = { asignatura, nota, tema: accion.tema, pregunta: accion.pregunta, respuesta: accion.respuesta };
          if (accion.tipo === 'crear') guardarPreguntaRepaso(valores);
          else editarPreguntaRepaso(accion.preguntaId, valores);
        } else if (accion.tipo === 'calificar') calificarPreguntaRepaso(accion.preguntaId, accion.resultado);
        else if (accion.tipo === 'eliminar') eliminarPreguntaRepaso(accion.preguntaId);
        else if (accion.tipo === 'importar') {
          const asignatura = asignaturasTodas.find(item => item.id === accion.asignaturaId);
          if (!asignatura) throw new Error('La asignatura ya no existe. Actualiza la vista previa.');
          const tarjetasActuales = [...(datosActualesRef.current.preguntasEstudio || [])];
          const nuevas = [];
          for (const operacion of accion.operaciones) {
            const nota = operacion.notaId ? (asignatura.notas || []).find(item => item.id === operacion.notaId) : null;
            if (operacion.notaId && !nota) throw new Error('Una nota importada ya no pertenece a esta asignatura.');
            const valores = { asignatura, nota, tema: operacion.tema, pregunta: operacion.pregunta, respuesta: operacion.respuesta };
            if (operacion.tipo === 'crear') nuevas.push(crearPreguntaEstudio(valores, fechaKey(new Date())));
            else {
              const indice = tarjetasActuales.findIndex(item => item.id === operacion.preguntaId);
              if (indice < 0 || tarjetasActuales[indice].asignaturaId !== asignatura.id) throw new Error('Una tarjeta duplicada cambió antes de importar.');
              tarjetasActuales[indice] = actualizarPreguntaEstudio(tarjetasActuales[indice], valores);
            }
          }
          if (tarjetasActuales.length + nuevas.length > LIMITE_PREGUNTAS_ESTUDIO) throw new Error('El lote supera el límite de 5.000 tarjetas.');
          const idsActualizados = new Set(accion.operaciones.filter(item => item.tipo === 'actualizar').map(item => item.preguntaId));
          const actualizadasPorId = new Map(tarjetasActuales.filter(item => idsActualizados.has(item.id)).map(item => [item.id, item]));
          setDatos(prev => ({ ...prev, preguntasEstudio: (prev.preguntasEstudio || []).map(item => actualizadasPorId.get(item.id) || item).concat(nuevas) }));
        }
      } catch (error) {
        confirmacionAccion = { solicitudId: accion.solicitudId, ok: false, error: error.message || 'No se pudo aplicar el cambio.' };
        setAviso(error.message || 'No se pudo aplicar el cambio de Estudio activo.');
      }
      if (accion.solicitudId) await window.electronAPI.replyStudyAction(confirmacionAccion).catch(() => {});
    });
  }, [asignaturasTodas, guardarPreguntaRepaso, editarPreguntaRepaso, calificarPreguntaRepaso, eliminarPreguntaRepaso]);
  const contenidoInicio = <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 10 }}>
    <View style={{ flex: 1, minWidth: 0, gap: 12 }}>
      {stats}
      {resumenAhora}
      {mapaCalor}
      <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>{graficaSemanal}</View>
        {paginaActiva !== 'universidad' && <View style={{ flex: 1, minWidth: 0 }}>{resumenAsignaturas}</View>}
      </View>
      <Pressable onPress={() => setRevisionDetallada(abierta => !abierta)} accessibilityRole="button" accessibilityState={{ expanded: revisionDetallada }} style={[C.panel, { padding: 12 }]}>
        <Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{revisionDetallada ? 'Ocultar sesiones registradas' : 'Ver sesiones registradas'}</Text>
      </Pressable>
      {revisionDetallada && panelSesiones}
    </View>
    <View style={{ width: compacto ? '100%' : Math.min(330, Math.max(270, ancho * 0.27)), height: compacto ? Math.min(520, Math.max(300, Dimensions.get('window').height * 0.58)) : Math.max(440, Dimensions.get('window').height - 112) }}>
      {panelTareas}
    </View>
  </View>;
  const contenidoCalendario = <View style={{ gap: 10 }}>
    <View><Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>Calendario</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 3 }}>Vista semanal y mensual en un mismo espacio.</Text></View>
    <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ flex: compacto ? undefined : 1, width: compacto ? '100%' : undefined, minWidth: 0, gap: 10 }}>{vistaSemanal}</View>
      <View style={{ width: compacto ? '100%' : 280, gap: 8 }}>{calendarioPanel}{seguimientoSemanal}</View>
    </View>
  </View>;
  const idsMaterias = useMemo(() => new Set(semestres.flatMap(semestre => (semestre.asignaturas || []).map(asignatura => asignatura.id))), [semestres]);
  const tareasUniversidad = useMemo(() => (datos.tareas || []).filter(tarea => idsMaterias.has(tarea.asignaturaId)).sort((a, b) => Number(a.hecha) - Number(b.hecha) || String(a.fecha).localeCompare(String(b.fecha))), [datos.tareas, idsMaterias]);
  const eventosUniversidad = useMemo(() => (datos.eventosSemana || []).filter(evento => idsMaterias.has(evento.asignaturaId)).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || String(a.horaInicio || '').localeCompare(String(b.horaInicio || ''))), [datos.eventosSemana, idsMaterias]);
  const proyectosUniversidad = useMemo(() => (datos.proyectos || []).filter(proyecto => idsMaterias.has(proyecto.asignaturaId)), [datos.proyectos, idsMaterias]);
  const crearTareaUniversidad = () => {
    setEdicion({ texto: '', minutos: 25, asignaturaId: semestreActual?.asignaturas?.[0]?.id || null, fecha });
    setModal('tarea');
  };
  const crearEventoUniversidad = () => agregarEventoSemanal(fecha, 9, semestreActual?.asignaturas?.[0]?.id || null);
  const crearProyectoUniversidad = () => {
    if (!semestreActual?.asignaturas?.length) {
      setAviso('Crea primero una asignatura para vincular el proyecto universitario.');
      return;
    }
    setEdicion({ nombre: '', descripcion: '', color: 'accent', asignaturaId: semestreActual.asignaturas[0].id, requiereAsignatura: true });
    setModal('proyecto');
  };
  const cantidadNotasUltimoSemestre = (semestres[semestres.length - 1]?.asignaturas || []).reduce((total, asignatura) => total + (asignatura.notas || []).length, 0);
  const materiasCompletadas = semestres.flatMap(semestre => semestre.asignaturas || []).filter(asignatura => asignatura.completada).length;
  const evaluacionesUniversidad = datos.evaluaciones || [];
  const guardarEvaluacionUniversidad = evaluacion => setDatos(prev => {
    const anteriores = prev.evaluaciones || [];
    const existe = anteriores.some(actual => actual.id === evaluacion.id);
    return {
      ...prev,
      evaluaciones: existe
        ? anteriores.map(actual => actual.id === evaluacion.id ? evaluacion : actual)
        : [...anteriores, evaluacion]
    };
  });
  const eliminarEvaluacionUniversidad = evaluacion => pedirConfirmacion('Eliminar evaluación', `¿Eliminar “${evaluacion.titulo}”?`, () => actualizarDato('evaluaciones', (datos.evaluaciones || []).filter(actual => actual.id !== evaluacion.id)));
  const cambiarMetaMaterias = total => {
    if (total < materiasCompletadas) {
      setAviso(`El total no puede ser menor que las ${materiasCompletadas} materias ya completadas.`);
      return;
    }
    actualizarDato('metaMateriasTotal', total);
  };
  const archivarProyectoUniversidad = (proyecto, archivado) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyecto.id ? { ...actual, archivado, actualizadoEn: Date.now() } : actual));
  const agregarEnlaceProyectoUniversidad = (proyectoId, enlace) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyectoId ? { ...actual, actualizadoEn: Date.now(), enlaces: [...(actual.enlaces || []), enlace] } : actual));
  const eliminarEnlaceProyectoUniversidad = (proyecto, enlace) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyecto.id ? { ...actual, actualizadoEn: Date.now(), enlaces: (actual.enlaces || []).filter(item => item.id !== enlace.id) } : actual));
  const guardarNotasProyecto = (proyectoId, notas) => setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? { ...actual, notas, actualizadoEn: Date.now() } : actual) }));
  const guardarCarpetasNotasProyecto = (proyectoId, carpetasNotas) => setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? { ...actual, carpetasNotas, actualizadoEn: Date.now() } : actual) }));
  const eliminarNotaProyecto = (proyectoId, nota) => pedirConfirmacion('Mover nota a papelera', `“${nota.titulo || 'Esta nota'}” se podrá restaurar desde la papelera.`, () => {
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notas: (actual.notas || []).filter(item => item.id !== nota.id),
      notasEliminadas: [...(actual.notasEliminadas || []).filter(item => item.id !== nota.id), { ...nota, eliminadaEn: Date.now() }]
    } : actual) }));
    setEstadoGuardado('Nota movida a papelera');
  });
  const restaurarNotaProyecto = (proyectoId, nota) => {
    const proyecto = datos.proyectos.find(actual => actual.id === proyectoId);
    if (!proyecto) return false;
    if ((proyecto.notas || []).length >= 500) { setAviso('El proyecto ya tiene el máximo de 500 notas activas.'); return false; }
    const { eliminadaEn, ...restaurada } = nota;
    const bloqueValido = !restaurada.bloqueId || (proyecto.bloques || []).some(bloque => bloque.id === restaurada.bloqueId);
    const notaValidada = { ...restaurada, bloqueId: bloqueValido ? restaurada.bloqueId || null : null };
    const folderId = (proyecto.carpetasNotas || []).some(carpeta => carpeta.id === notaValidada.carpetaId && (carpeta.bloqueId || null) === (notaValidada.bloqueId || null)) ? notaValidada.carpetaId : null;
    const notaFinal = { ...notaValidada, carpetaId: folderId };
    const errorValidacion = validarNotaProyecto({ nota: notaFinal, proyecto, notas: proyecto.notas || [] });
    if (errorValidacion) { setAviso(errorValidacion); return false; }
    if (!bloqueValido) setAviso('El bloque original ya no existe. La nota se restauró en General.');
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notas: [...(actual.notas || []), { ...notaFinal, actualizadoEn: Date.now() }],
      notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id)
    } : actual) }));
    setEstadoGuardado('Nota restaurada');
    return true;
  };
  const abrirNotasProyecto = (proyecto, bloqueId = null) => {
    if (!proyecto || !(datos.proyectos || []).some(actual => actual.id === proyecto.id)) {
      setAviso('Este proyecto ya no está disponible.');
      return;
    }
    if (bloqueId && !(proyecto.bloques || []).some(bloque => bloque.id === bloqueId)) {
      setAviso('Este bloque ya no existe. Se abrió la pestaña General del proyecto.');
      bloqueId = null;
    }
    setProyectoSeleccionadoId(proyecto.id);
    setBloqueNotasSeleccionadoId(bloqueId);
    setPaginaActiva('proyectos');
    setAsignaturaAbierta(null);
  };
  const eliminarNotaPermanenteProyecto = (proyectoId, nota) => pedirConfirmacion('Eliminar nota permanentemente', `Se borrará “${nota.titulo || 'esta nota'}” y no se podrá restaurar.`, () => {
    clearTimeout(temporizadoresNotasRef.current[nota.id]);
    delete temporizadoresNotasRef.current[nota.id];
    delete contenidosPendientesRef.current[nota.id];
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id)
    } : actual) }));
    setContenidosNotas(actual => { const siguiente = { ...actual }; delete siguiente[nota.id]; return siguiente; });
    borrarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id).catch(error => setEstadoGuardado(`No se pudo borrar el contenido de la nota: ${error.message || error}`));
  });
  const contenidoUniversidad = <PanelUniversidad
    T={T} C={C} compacto={compacto} semestres={semestres} materiasTotal={datos.metaMateriasTotal || 0} materiasCompletadas={materiasCompletadas}
    cantidadNotas={cantidadNotasUltimoSemestre} tareas={tareasUniversidad} eventos={eventosUniversidad}
    evaluaciones={evaluacionesUniversidad} proyectos={proyectosUniversidad} asignaturas={asignaturasTodas} panelSemestres={panelSemestres}
    ancho={ancho}
    colorProyecto={colorProyecto}
    asignaturaMasAtencion={asignaturaMasAtencion} asignaturaMenosAtencion={asignaturaMenosAtencion}
    onCambiarMetaMaterias={cambiarMetaMaterias}
    onNuevaTarea={crearTareaUniversidad} onNuevoEvento={crearEventoUniversidad}
    onNuevoProyecto={crearProyectoUniversidad} onAlternarTarea={alternarTarea}
    onIniciarTarea={tarea => iniciarTemporizadorConAudio({ tareaId: tarea.id, asignaturaId: tarea.asignaturaId }, 'countdown', tarea.minutos)}
    onEditarTarea={tarea => { setEdicion({ ...tarea }); setModal('editarTarea'); }}
    onEliminarTarea={tarea => pedirConfirmacion('Eliminar tarea académica', `¿Eliminar “${tarea.texto}”?`, () => actualizarDato('tareas', datos.tareas.filter(actual => actual.id !== tarea.id)))}
    onEditarEvento={evento => { setEdicion({ ...evento }); setModal('eventoSemana'); }}
    onEditarProyecto={proyecto => { setEdicion({ ...proyecto }); setModal('proyecto'); }}
    onAbrirProyecto={proyecto => abrirNotasProyecto(proyecto)}
    onGuardarEvaluacion={guardarEvaluacionUniversidad} onCambiarEstadoEvaluacion={guardarEvaluacionUniversidad} onEliminarEvaluacion={eliminarEvaluacionUniversidad}
    onArchivarProyecto={archivarProyectoUniversidad} onAgregarEnlace={agregarEnlaceProyectoUniversidad} onEliminarEnlace={eliminarEnlaceProyectoUniversidad}
    onEliminarProyecto={eliminarProyecto}
    onAgregarBloque={agregarBloque}
  />;
  const contenidoProyectos = <View style={{ gap: 10 }}>
    <View><Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>Proyectos</Text><Text style={{ color: T.muted, fontSize: 11, marginTop: 3 }}>Organiza tus espacios de estudio y bloques en el timeline anual.</Text></View>
    {(() => {
      const proyecto = (datos.proyectos || []).find(actual => actual.id === proyectoSeleccionadoId && !actual.archivado);
      if (!proyecto) return timelineAnual;
      const asignatura = (datos.semestres || []).flatMap(semestre => semestre.asignaturas || []).find(item => item.id === proyecto.asignaturaId);
      return <DetalleProyectoUniversitario
        proyecto={proyecto} asignaturaNombre={asignatura?.nombre} registros={datos.registros || []} T={T} C={C} compacto={compacto} ancho={ancho}
        contenidosNotas={contenidosNotas} estadoGuardado={estadoGuardado} bloqueSeleccionadoId={bloqueNotasSeleccionadoId}
        onSeleccionarBloque={bloqueId => {
          if (bloqueId && !proyecto.bloques.some(bloque => bloque.id === bloqueId)) { setAviso('El bloque ya no existe.'); return; }
          setBloqueNotasSeleccionadoId(bloqueId || null);
        }}
        onBack={() => { setProyectoSeleccionadoId(null); setBloqueNotasSeleccionadoId(null); }}
        onEditar={() => { setEdicion({ ...proyecto }); setModal('proyecto'); }}
        onEliminarProyecto={() => eliminarProyecto(proyecto)} onAgregarBloque={() => agregarBloque(proyecto)}
        onEditarBloque={bloque => { setEdicion({ ...bloque }); setModal('bloque'); }}
        onCambiarSubtarea={(bloqueId, subtareaId, hecha) => actualizarBloque(bloqueId, bloque => ({ ...bloque, subtareas: (bloque.subtareas || []).map(subtarea => subtarea.id === subtareaId ? { ...subtarea, hecha } : subtarea) }))}
        onGuardarNotas={guardarNotasProyecto} onGuardarCarpetas={guardarCarpetasNotasProyecto} onCambiarContenido={actualizarContenidoNotaPorId}
        onEliminarNota={eliminarNotaProyecto} onRestaurarNota={restaurarNotaProyecto} onEliminarNotaPermanente={eliminarNotaPermanenteProyecto}
      />;
    })()}
  </View>;
  const contenidoPagina = paginaActiva === 'universidad'
    ? contenidoUniversidad
    : paginaActiva === 'proyectos' ? contenidoProyectos
      : paginaActiva === 'calendario' ? contenidoCalendario : contenidoInicio;

  // Inicio resume el estudio; Universidad y Proyectos tienen espacios propios.
  const tablero = <ScrollView contentContainerStyle={{
    padding: compacto ? 10 : 16,
    gap: 10,
    paddingBottom: 32
    }} showsVerticalScrollIndicator>{fechasPorCorregir > 0 && <View style={[C.panel, { padding: 10, borderColor: T.orange }]}><Text style={{ color: T.orange, fontSize: 10, fontWeight: '800' }}>{fechasPorCorregir} elemento(s) tenían una fecha inválida</Text><Text style={{ color: T.muted, fontSize: 9, marginTop: 3 }}>Se conservaron y ubicaron provisionalmente en hoy para que puedas abrirlos y corregirlos. El editor muestra la fecha original.</Text></View>}{!cargaSegura && !cargando ? <View style={[C.panel, {
      padding: 14,
      borderColor: T.danger
    }]}><Text style={{
        color: T.text,
        fontSize: 12,
        fontWeight: '800'
      }}>No se reemplazaron tus datos guardados</Text><Text style={{
        color: T.muted,
        fontSize: 10,
        marginTop: 5
      }}>La app no puede validar la copia local ni recuperar una versión anterior. El guardado automático está pausado para conservar el contenido que aún pueda recuperarse.</Text><View style={{
        flexDirection: 'row',
        gap: 8,
        marginTop: 10
      }}><Pressable onPress={async () => {
          try {
            const respaldo = await leerUltimaVersionValida();
            if (!respaldo?.datos) throw new Error('No hay una versión válida disponible.');
            await aplicarDatosRespaldo(respaldo.datos);
            setCargaSegura(true);
            setEstadoGuardado('Versión anterior y sus notas recuperadas');
          } catch (error) {
            setCargaSegura(false);
            setEstadoGuardado(`No se pudo recuperar la versión: ${error.message || error}`);
          }
        }} style={[C.button, {
          backgroundColor: T.panel2
        }]}><Text style={{
            color: T.text,
            fontSize: 10,
            fontWeight: '700'
          }}>Intentar recuperar versión</Text></Pressable><Pressable onPress={() => pedirConfirmacion('Iniciar con datos vacíos', 'Esto guardará una estructura nueva. Las copias corruptas quedan conservadas en el almacenamiento local.', () => {
          setDatos(normalizarDatos(inicial));
          setCargaSegura(true);
          setEstadoGuardado('Datos nuevos listos para guardar');
        })} style={[C.button, {
          backgroundColor: T.danger
        }]}><Text style={{
            color: '#fff',
            fontSize: 10,
            fontWeight: '700'
          }}>Continuar vacío…</Text></Pressable></View></View> : null}{contenidoPagina}</ScrollView>;
  const asignaturaEnVista = useMemo(() => asignaturaAbierta ? semestres.flatMap(s => (s.asignaturas || []).map(a => ({
    ...a,
    semestre: s
  }))).find(a => a.id === asignaturaAbierta.asignaturaId) : null, [asignaturaAbierta?.asignaturaId, semestres]);
  const notasAsignatura = Array.isArray(asignaturaEnVista?.notas) ? asignaturaEnVista.notas : asignaturaEnVista?.apuntes ? [{
    id: 'nota-anterior',
    titulo: 'Apuntes',
    contenido: asignaturaEnVista.apuntes
  }] : [];
  const carpetasAsignatura = Array.isArray(asignaturaEnVista?.carpetas) ? asignaturaEnVista.carpetas : [];
  const ordenArbol = asignaturaEnVista?.ordenArbol || 'manual';
  const compararCreacion = (a, b) => (Number(a.creadoEn) || 0) - (Number(b.creadoEn) || 0);
  const ordenarArbol = elementos => [...elementos].sort((a, b) => ordenArbol === 'recientes' ? compararCreacion(b, a) : ordenArbol === 'antiguas' ? compararCreacion(a, b) : ordenArbol === 'az' ? String(a.titulo || a.nombre || '').localeCompare(String(b.titulo || b.nombre || ''), 'es') : 0);
  const carpetasOrdenadas = useMemo(() => ordenarArbol(carpetasAsignatura), [carpetasAsignatura, ordenArbol]);
  const notasOrdenadas = useMemo(() => ordenarArbol(notasAsignatura), [notasAsignatura, ordenArbol]);
  const notasVisibles = useMemo(() => notasAsignatura.filter(n => (n.carpetaId || null) === (asignaturaAbierta?.carpetaId || null)), [notasAsignatura, asignaturaAbierta?.carpetaId]);
  const notaActivaBase = notasVisibles.find(n => n.id === asignaturaAbierta?.notaId) || null;
  const notaActiva = notaActivaBase ? {
    ...notaActivaBase,
    contenido: contenidosNotas[notaActivaBase.id] ?? notaActivaBase.contenido ?? ''
  } : null;
  const actualizarAsignaturaAbierta = cambios => {
    const asignaturaId = asignaturaEnVista?.id;
    const semestreId = asignaturaEnVista?.semestre?.id;
    if (!asignaturaId || !semestreId) return;
    setDatos(prev => ({
      ...prev,
      semestres: (prev.semestres || []).map(s => s.id === semestreId ? {
        ...s,
        asignaturas: (s.asignaturas || []).map(a => a.id === asignaturaId ? {
          ...a,
          ...cambios
        } : a)
      } : s)
    }));
  };
  const guardarNotasAsignatura = notas => actualizarAsignaturaAbierta({
    notas,
    apuntes: undefined
  });
  const guardarCarpetasAsignatura = carpetas => actualizarAsignaturaAbierta({
    carpetas
  });
  const guardarOrdenArbol = orden => actualizarAsignaturaAbierta({
    ordenArbol: orden
  });
  const reordenarElementos = (elementos, idOrigen, idDestino) => {
    const origen = elementos.findIndex(e => e.id === idOrigen);
    const destino = elementos.findIndex(e => e.id === idDestino);
    if (origen < 0 || destino < 0 || origen === destino) return elementos;
    const resultado = [...elementos];
    const [movido] = resultado.splice(origen, 1);
    resultado.splice(destino, 0, movido);
    return resultado;
  };
  const soltarEnElemento = (tipo, idDestino, carpetaId = null) => {
    const origen = arrastreArbol.current;
    arrastreArbol.current = null;
    if (!origen || origen.tipo !== tipo || origen.id === idDestino) return;
    if (tipo === 'carpeta') {
      setElementoAnimado({
        tipo,
        id: origen.id
      });
      setTimeout(() => setElementoAnimado(null), 650);
      actualizarAsignaturaAbierta({
        carpetas: reordenarElementos(carpetasAsignatura, origen.id, idDestino),
        ordenArbol: 'manual'
      });
      return;
    }
    if ((origen.carpetaId || null) !== (carpetaId || null)) return;
    const grupo = notasAsignatura.filter(n => (n.carpetaId || null) === (carpetaId || null));
    const reordenadas = reordenarElementos(grupo, origen.id, idDestino);
    if (reordenadas === grupo || reordenadas.every((nota, indice) => nota.id === grupo[indice]?.id)) return;
    setElementoAnimado({
      tipo,
      id: origen.id
    });
    setTimeout(() => setElementoAnimado(null), 650);
    let indice = 0;
    const notas = notasAsignatura.map(n => (n.carpetaId || null) === (carpetaId || null) ? reordenadas[indice++] : n);
    actualizarAsignaturaAbierta({
      notas,
      apuntes: undefined,
      ordenArbol: 'manual'
    });
  };
  soltarArbolRef.current = soltarEnElemento;
  const iniciarArrastre = (tipo, elemento, carpetaId = null) => e => {
    if (Platform.OS !== 'web' || e.button !== 0) return;
    e.preventDefault?.();
    arrastreArbol.current = {
      tipo,
      id: elemento.id,
      carpetaId,
      nombre: elemento.titulo || elemento.nombre || 'Elemento',
      x: e.clientX,
      y: e.clientY,
      movido: false,
      destino: null
    };
    suprimirClicArrastre.current = false;
  };
  const propsDestinoArrastre = (tipo, elemento, carpetaId = null) => ({
    onMouseEnter: () => {
      const arrastre = arrastreArbol.current;
      if (!arrastre || arrastre.tipo !== tipo || arrastre.id === elemento.id) return;
      if (tipo === 'nota' && (arrastre.carpetaId || null) !== (carpetaId || null)) return;
      arrastre.destino = {
        id: elemento.id,
        carpetaId
      };
      setDestinoArbol({
        tipo,
        id: elemento.id
      });
    }
  });
  const claseFilaArbol = (tipo, elemento) => {
    const arrastrandoEste = vistaArrastre && arrastreArbol.current?.id === elemento.id;
    const esDestino = destinoArbol?.tipo === tipo && destinoArbol?.id === elemento.id;
    const acabaDeMoverse = elementoAnimado?.tipo === tipo && elementoAnimado?.id === elemento.id;
    return `study-tree-row${esDestino ? ' is-target' : ''}${arrastrandoEste ? ' is-moving' : ''}${acabaDeMoverse ? ' is-arrived' : ''}`;
  };
  const manejarClicDespuesDeArrastre = accion => {
    if (suprimirClicArrastre.current) {
      suprimirClicArrastre.current = false;
      return;
    }
    accion();
  };
  const crearCarpetaAsignatura = () => {
    const carpeta = {
      id: id(),
      nombre: `Carpeta ${carpetasAsignatura.length + 1}`,
      creadoEn: Date.now()
    };
    guardarCarpetasAsignatura([...carpetasAsignatura, carpeta]);
    setCarpetasAbiertas(actual => ({
      ...actual,
      [carpeta.id]: true
    }));
    setAsignaturaAbierta(actual => ({
      ...actual,
      carpetaId: carpeta.id,
      notaId: null
    }));
  };
  const eliminarCarpetaAsignatura = carpetaId => pedirConfirmacion('Eliminar carpeta', 'Las notas de la carpeta se moverán a la lista principal.', () => {
    actualizarDato('semestres', semestres.map(s => s.id === asignaturaEnVista.semestre.id ? {
      ...s,
      asignaturas: s.asignaturas.map(a => a.id === asignaturaEnVista.id ? {
        ...a,
        carpetas: carpetasAsignatura.filter(c => c.id !== carpetaId),
        notas: notasAsignatura.map(n => n.carpetaId === carpetaId ? {
          ...n,
          carpetaId: null
        } : n),
        apuntes: undefined
      } : a)
    } : s));
    setAsignaturaAbierta(actual => ({
      ...actual,
      carpetaId: null,
      notaId: null
    }));
  });
  const abrirFormularioNota = (carpetaId = asignaturaAbierta?.carpetaId || null) => {
    const destinoCarpeta = typeof carpetaId === 'string' && carpetasAsignatura.some(c => c.id === carpetaId) ? carpetaId : null;
    setBorradorNota({
      titulo: `Nota ${notasAsignatura.length + 1}`,
      colorHoja: 'blanco',
      carpetaId: destinoCarpeta
    });
    setModal('nuevaNota');
  };
  useEffect(() => {
    if (!notaPendienteAsignatura || asignaturaEnVista?.id !== notaPendienteAsignatura) return;
    setNotaPendienteAsignatura(null);
    abrirFormularioNota(null);
  }, [notaPendienteAsignatura, asignaturaEnVista?.id]);
  const crearNotaAsignatura = () => {
    const destinoCarpeta = typeof borradorNota.carpetaId === 'string' && carpetasAsignatura.some(c => c.id === borradorNota.carpetaId) ? borradorNota.carpetaId : null;
    const titulo = borradorNota.titulo.trim();
    if (!titulo) return;
    const nota = {
      id: id(),
      titulo,
      colorHoja: borradorNota.colorHoja || 'blanco',
      carpetaId: destinoCarpeta,
      creadoEn: Date.now()
    };
    guardarNotasAsignatura([...notasAsignatura, nota]);
    setContenidosNotas(actual => ({
      ...actual,
      [nota.id]: ''
    }));
    guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, '').then(ok => {
      if (!ok) setEstadoGuardado('Error: no se pudo crear el contenido local de la nota.');
    });
    setAsignaturaAbierta(actual => ({
      ...actual,
      carpetaId: destinoCarpeta,
      notaId: nota.id
    }));
    setModal('');
  };
  const actualizarNotaActiva = cambios => guardarNotasAsignatura(notasAsignatura.map(n => n.id === notaActiva?.id ? {
    ...n,
    ...cambios
  } : n));
  function actualizarContenidoNotaPorId(notaId, contenido) {
    if (!notaId) return;
    contenidosPendientesRef.current[notaId] = contenido;
    clearTimeout(temporizadoresNotasRef.current[notaId]);
    setEstadoGuardado('Guardando nota…');
    temporizadoresNotasRef.current[notaId] = setTimeout(async () => {
      const pendiente = contenidosPendientesRef.current[notaId];
      setContenidosNotas(actual => ({
        ...actual,
        [notaId]: pendiente
      }));
      try {
        const ok = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, pendiente);
        if (!ok) throw new Error('No se pudo escribir en IndexedDB ni en el almacenamiento de respaldo.');
        delete contenidosPendientesRef.current[notaId];
        const editadaEn = Date.now();
        setDatos(prev => {
          if (!(prev.proyectos || []).some(proyecto => (proyecto.notas || []).some(nota => nota.id === notaId))) return prev;
          return { ...prev, proyectos: prev.proyectos.map(proyecto => proyecto.notas?.some(nota => nota.id === notaId) ? {
            ...proyecto,
            actualizadoEn: editadaEn,
            notas: proyecto.notas.map(nota => nota.id === notaId ? { ...nota, actualizadoEn: editadaEn } : nota)
          } : proyecto) };
        });
        setEstadoGuardado('Nota guardada');
      } catch (error) {
        console.error('Error al guardar nota:', error);
        setEstadoGuardado(`Error al guardar nota: ${error.message || error}`);
      }
    }, 350);
  }
  const actualizarContenidoNota = contenido => actualizarContenidoNotaPorId(notaActiva?.id, contenido);
  const eliminarNotaActiva = () => pedirConfirmacion('Eliminar nota', `¿Eliminar “${notaActiva?.titulo || 'esta nota'}” permanentemente?`, () => {
    const restantes = notasVisibles.filter(n => n.id !== notaActiva?.id);
    guardarNotasAsignatura(notasAsignatura.filter(n => n.id !== notaActiva?.id));
    if (notaActiva?.id) {
      clearTimeout(temporizadoresNotasRef.current[notaActiva.id]);
      delete contenidosPendientesRef.current[notaActiva.id];
      setContenidosNotas(actual => {
        const siguiente = {
          ...actual
        };
        delete siguiente[notaActiva.id];
        return siguiente;
      });
      borrarContenidoNota(CLAVE_ALMACENAMIENTO, notaActiva.id);
    }
    setAsignaturaAbierta(actual => ({
      ...actual,
      notaId: restantes[0]?.id || null
    }));
  });
  const propsApuntes = {
    C,
    T,
    abrirFormularioNota,
    actualizarContenidoNota,
    actualizarNotaActiva,
    ancho,
    asignaturaAbierta,
    asignaturaEnVista,
    carpetasAbiertas,
    carpetasAsignatura,
    carpetasOrdenadas,
    claseFilaArbol,
    compacto,
    crearCarpetaAsignatura,
    destinoArbol,
    eliminarCarpetaAsignatura,
    eliminarNotaActiva,
    guardarOrdenArbol,
    iniciarArrastre,
    manejarClicDespuesDeArrastre,
    notaActiva,
    notasAsignatura,
    notasOrdenadas,
    ordenArbol,
    propsDestinoArrastre,
    setAsignaturaAbierta,
    setCarpetasAbiertas
  };
  const pantalla = <ContenidoDeslizable clave={asignaturaEnVista ? `apuntes-${asignaturaEnVista.id}` : paginaActiva} style={{ flex: 1, minWidth: 0 }}>{asignaturaEnVista ? <PantallaApuntes {...propsApuntes} /> : tablero}</ContenidoDeslizable>;
  // Marco de pantalla y formularios modales.
  const propsModales = {
    C,
    T,
    actualizarBloque,
    actualizarDato,
    agregarTarea,
    ancho,
    asignaturas,
    aviso,
    borradorNota,
    c,
    carpetasAsignatura,
    compacto,
    confirmacion,
    crearNotaAsignatura,
    datos,
    edicion,
    eliminarBloque,
    eliminarEventoSemanal,
    guardarBloque,
    guardarEventoSemanal,
    guardarProyecto,
    iniciarTemporizador: iniciarTemporizadorConAudio,
    minutosTemporizador,
    setMinutosTemporizador,
    modal,
    onOpenBlockNotes: abrirNotasProyecto,
    proyectos,
    seleccion,
    setAviso,
    setBorradorNota,
    setConfirmacion,
    setEdicion,
    setModal,
    setSeleccion,
    vistaArrastre
  };
  const abrirPanelLateral = () => {
    if (panelLateralAbierto) {
      setPanelLateralAbierto(false);
      return;
    }
    setPanelLateralAbierto(true);
  };
  const cerrarPanelLateral = () => setPanelLateralAbierto(false);
  const seleccionarPagina = pagina => {
    if (pagina === 'proyectos') {
      const hoy = new Date();
      direccionAnioTimeline.current = 1;
      setDia(hoy);
      setAnioTimeline(hoy.getFullYear());
      setRevisionTimeline(valor => valor + 1);
    }
    setPaginaActiva(pagina);
    setAsignaturaAbierta(null);
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const alPresionarTecla = evento => {
      const destino = evento.target;
      const nombreEtiqueta = destino?.tagName?.toLowerCase();
      const escribiendo = ['input', 'textarea', 'select'].includes(nombreEtiqueta)
        || destino?.isContentEditable
        || destino?.closest?.('[contenteditable="true"]');
      if (escribiendo) return;
      if (evento.key === 'Escape') {
        if (modal) { evento.preventDefault(); setModal(''); }
        else if (confirmacion) { evento.preventDefault(); setConfirmacion(null); }
        else if (panelLateralAbierto) { evento.preventDefault(); cerrarPanelLateral(); }
        return;
      }
      if (!(evento.ctrlKey || evento.metaKey) || evento.altKey) return;
      const paginas = { '1': 'inicio', '2': 'calendario', '3': 'universidad', '4': 'proyectos' };
      if (paginas[evento.key]) {
        evento.preventDefault();
        seleccionarPagina(paginas[evento.key]);
      } else if (evento.key === ',') {
        evento.preventDefault();
        setPaginaActiva('inicio');
        abrirVentanaConfiguracion();
      }
    };
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [modal, confirmacion, panelLateralAbierto]);
  const etiquetaPagina = paginaActiva === 'universidad' ? 'Universidad' : paginaActiva === 'proyectos' ? 'Proyectos' : paginaActiva === 'calendario' ? 'Calendario' : 'Inicio';
  return <SafeAreaView style={C.root} onLayout={e => { setAncho(e.nativeEvent.layout.width); setAltoPantalla(e.nativeEvent.layout.height); }}><StatusBar barStyle={['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla'].includes(datos.tema) ? 'dark-content' : 'light-content'} backgroundColor={T.bg} />
    <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, backgroundColor: T.bg, borderBottomWidth: 1, borderColor: T.line }}>
      <Pressable onPress={abrirPanelLateral} accessibilityRole="button" accessibilityLabel={panelLateralAbierto ? 'Cerrar navegación' : 'Abrir navegación'} title={panelLateralAbierto ? 'Cerrar menú' : 'Abrir menú'} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><Menu size={18} color={T.text} /></Pressable>
      <View><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Study On</Text><Text style={{ color: T.muted, fontSize: 9 }}>{asignaturaEnVista?.nombre || etiquetaPagina}</Text></View>
      <TemporizadorEncabezado T={T} C={C} timer={temporizador} onStart={iniciarTemporizadorConAudio} onPause={pausarTemporizador} onResume={reanudarTemporizador} onStop={guardarTiempoEstudio} onComplete={completarCuentaAtras} contextoActual={contextoTimer} minutosIniciales={minutosTemporizador} onCambiarMinutos={setMinutosTemporizador} onOpenSettings={() => setModal('temporizador')} />
      <ReproductorMusica T={T} C={C} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: 'auto' }}>
        <Pressable onPress={irAHoy} accessibilityRole="button" accessibilityLabel="Ir al día actual" title="Ir al día actual" style={{ minHeight: 29, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, borderRadius: 8, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><CalendarDays size={12} color={T.accent} /><Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>Hoy</Text></Pressable>
        <Text numberOfLines={1} style={{ maxWidth: compacto ? 100 : 220, color: T.muted, fontSize: 9 }}>{estadoGuardado}</Text>
      </View>
    </View>
    <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', overflow: 'hidden' }}>
      <Animated.View pointerEvents={panelLateralAbierto ? 'auto' : 'none'} accessibilityElementsHidden={!panelLateralAbierto} importantForAccessibility={panelLateralAbierto ? 'auto' : 'no-hide-descendants'} style={{ width: anchoPanelLateralAnimado, flexShrink: 0, height: '100%', overflow: 'hidden', backgroundColor: T.bg, borderRightWidth: panelLateralAbierto ? 1 : 0, borderColor: T.line }}>
      <View className="study-navigation-drawer" style={{ width: anchoPanelLateral, height: '100%', backgroundColor: T.bg }}>
        <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: T.panel, borderBottomWidth: 1, borderColor: T.line }}>
          <View><Text style={{ color: T.text, fontSize: 14, fontWeight: '800' }}>Study On</Text><Text style={{ color: T.muted, fontSize: 9, marginTop: 2 }}>Navegación rápida</Text></View>
          <Pressable onPress={cerrarPanelLateral} accessibilityRole="button" accessibilityLabel="Cerrar panel" style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><X size={16} color={T.text} /></Pressable>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 24, gap: 8 }} showsVerticalScrollIndicator>
          {[
            ['inicio', 'Inicio', Activity],
            ['calendario', 'Calendario', CalendarDays],
            ['universidad', 'Universidad', BookOpen],
            ['proyectos', 'Proyectos', CalendarDays]
          ].map(([pagina, titulo, Icono]) => <Pressable key={pagina} onPress={() => seleccionarPagina(pagina)} accessibilityRole="button" accessibilityState={{ selected: paginaActiva === pagina }} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, borderRadius: 10, backgroundColor: paginaActiva === pagina ? T.accent + '22' : T.panel, borderWidth: 1, borderColor: paginaActiva === pagina ? T.accent : T.line }}><Icono size={15} color={paginaActiva === pagina ? T.accent : T.muted} /><Text style={{ color: paginaActiva === pagina ? T.accent : T.text, fontSize: 11, fontWeight: '800' }}>{titulo}</Text></Pressable>)}
          <View style={{ height: 1, backgroundColor: T.line, marginVertical: 4 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.5 }}>PROYECTOS</Text><Pressable onPress={() => { seleccionarPagina('proyectos'); agregarProyecto(); }} accessibilityLabel="Crear proyecto" title="Crear proyecto"><Plus size={14} color={T.accent} /></Pressable></View>
          {proyectos.filter(proyecto => !proyecto.archivado).map(proyecto => <View key={proyecto.id} style={{ gap: 3 }}>
            <View style={{ minHeight: 35, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 6, borderRadius: 8, backgroundColor: T.panel }}>
              <Pressable onPress={() => setProyectosExpandido(actual => ({ ...actual, [proyecto.id]: !actual[proyecto.id] }))} accessibilityRole="button" accessibilityLabel={`${proyectosExpandido[proyecto.id] ? 'Contraer' : 'Expandir'} bloques de ${proyecto.nombre}`} style={{ padding: 3 }}><ChevronRight size={12} color={T.muted} style={{ transform: [{ rotate: proyectosExpandido[proyecto.id] ? '90deg' : '0deg' }] }} /></Pressable>
              <View style={{ width: 5, height: 18, borderRadius: 4, backgroundColor: c(proyecto.color, T) }} />
              <Pressable onPress={() => abrirNotasProyecto(proyecto)} accessibilityRole="button" accessibilityLabel={`Abrir notas de ${proyecto.nombre}`} style={{ flex: 1, minWidth: 0, paddingVertical: 5 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>{proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 8 }}>{(proyecto.bloques || []).length} bloques · {(proyecto.notas || []).filter(nota => !nota.bloqueId).length} generales</Text></Pressable>
              <Pressable onPress={evento => { evento.stopPropagation?.(); setPaginaActiva('proyectos'); agregarBloque(proyecto); }} accessibilityLabel={`Agregar bloque a ${proyecto.nombre}`} title="Agregar bloque"><Plus size={13} color={T.accent} /></Pressable>
            </View>
            {proyectosExpandido[proyecto.id] && (proyecto.bloques || []).map(bloque => <Pressable key={bloque.id} onPress={() => abrirNotasProyecto(proyecto, bloque.id)} accessibilityRole="button" accessibilityLabel={`Abrir notas del bloque ${bloque.titulo || bloque.fecha} de ${proyecto.nombre}`} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: 17, paddingHorizontal: 8, borderRadius: 7, backgroundColor: bloqueNotasSeleccionadoId === bloque.id && proyectoSeleccionadoId === proyecto.id ? T.accent + '20' : T.bg, borderWidth: 1, borderColor: bloqueNotasSeleccionadoId === bloque.id && proyectoSeleccionadoId === proyecto.id ? T.accent : T.line }}><View style={{ width: 4, height: 14, borderRadius: 2, backgroundColor: c(proyecto.color, T) }} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 9 }}>{bloque.titulo || proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 7 }}>{(proyecto.notas || []).filter(nota => nota.bloqueId === bloque.id).length} notas</Text></Pressable>)}
            {proyectosExpandido[proyecto.id] && !(proyecto.bloques || []).length && <Text style={{ color: T.muted, fontSize: 8, marginLeft: 31, paddingVertical: 5 }}>Aún no tiene bloques.</Text>}
          </View>)}
          {!proyectos.some(proyecto => !proyecto.archivado) && <Text style={{ color: T.muted, fontSize: 10, paddingHorizontal: 7 }}>Aún no hay proyectos activos.</Text>}
          <View style={{ height: 1, backgroundColor: T.line, marginVertical: 4 }} />
          <Pressable onPress={abrirVentanaConfiguracion} accessibilityRole="button" style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, borderRadius: 9, backgroundColor: T.panel }}><Menu size={14} color={T.muted} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Configuración y temas</Text></Pressable>
        </ScrollView>
      </View>
      </Animated.View>
      <View style={{ flex: 1, minWidth: 0 }}>{pantalla}</View>
    </View>
    {cerrandoApp && <View style={{ position: 'absolute', top: 44, right: 0, bottom: 0, left: 0, zIndex: 10000, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg + 'E8' }}><View style={{ paddingHorizontal: 22, paddingVertical: 16, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Guardando tus cambios</Text><Text style={{ color: T.muted, fontSize: 11, marginTop: 5 }}>La ventana se cerrará cuando termine.</Text></View></View>}
    <ModalesInicio {...propsModales} />
  </SafeAreaView>;
}
