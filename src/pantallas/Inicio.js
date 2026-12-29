import { tr, INICIALES_DIAS, locale } from '../i18n';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { crearDiasActividadDelAnio, crearDiasDelAnio, formatearAcumulado, normalizarDatos } from '../datos/normalizacion';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { calcularDesplazamientoTimeline } from '../datos/navegacion';
import { alargarBloquePorDias, cambiarDuracionEvento, moverBloquePorDias, moverEventoConDesplazamiento } from '../datos/arrastre';
import { obtenerEstiloControles } from '../datos/presentacion';
import { ActivityIndicator, Animated, Dimensions, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Activity, ArchiveRestore, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flame, History, Layers3, ListTodo, Menu, Pencil, Plus, Settings, Timer, Trash2, X, NotebookPen } from 'lucide-react-native';
import { colorProyecto, diaDelAnio, diasEnAnio, diasEntre, fechaKey, fechaValida, horaTexto, id, inicial, CLAVE_ALMACENAMIENTO, pad, PALETAS, parseFecha, tituloMes } from '../datos/constantes';
import { validarBloqueProyecto, validarProyecto, validarNotaProyecto } from '../datos/validacionesProyectos';
import { desvincularRegistrosProyecto } from '../datos/eliminacionProyecto';
import { desvincularAsignaturas, resumirEliminacionAsignaturas } from '../datos/desvincularAsignaturas';
import { eliminarTareaConVinculos } from '../datos/eliminacionTarea';
import { cargarDatos, guardarDatos, guardarDatosConContenidos, guardarVersion, leerUltimaVersionValida, limpiarEspejo, exportarRespaldo, importarRespaldo, leerClave, escribirClave, borrarClave, leerContenidoNota, guardarContenidoNota, guardarContenidosNotasEnLote, borrarContenidoNota, incluirContenidosNotas, separarImagenesDeNota, restaurarContenidosRespaldo } from '../datos/almacenamiento';
import { sanitizarHtmlNotas } from '../datos/seguridad';
import { MAX_BYTES_RESPALDO, mensajeErrorImportacionRespaldo } from '../datos/validacionRespaldo';
import { cifrarRespaldo } from '../datos/cifradoRespaldo';
import { calcularRacha, milisegundosTranscurridos, lunesDeSemana } from '../datos/estadisticas';
import { normalizarTemporizadorPersistido } from '../datos/temporizadorPersistido';
import { prepararAudioTemporizador, reproducirTonoTemporizador } from '../datos/sonidoTemporizador';
import { ESTILOS_BASE } from '../datos/estilos';
import { CasillaVerificacion, BotonNavegacion, ContenidoDeslizable, estiloPestana } from '../componentes/ElementosBase';
import { CuadriculaCalendario } from '../componentes/Calendario';
import { BloqueTimelineArrastrable, EventoSemanalArrastrable } from '../componentes/BloquesArrastrables';
import { TemporizadorEncabezado } from '../componentes/Temporizador';
import { ReproductorMusica } from '../componentes/ReproductorMusica';
import { PanelSemestres } from '../componentes/Semestres';
import { PanelSeguimientoSemanal } from '../componentes/PanelSeguimientoSemanal';
import { PanelHoy } from '../componentes/PanelHoy';
import { recomendarEstudio } from '../datos/planEstudio';
import { useTemporizador } from '../ganchos/useTemporizador';
import { useSincronizacionGithub } from '../ganchos/useSincronizacionGithub';
import { useResumenEstudio } from '../ganchos/useResumenEstudio';
import { ModalesInicio } from '../componentes/ModalesInicio';
import { BarraTituloVentana } from '../componentes/BarraTituloVentana';
import { PanelEstadisticas, PanelResumenEstudio } from '../componentes/PanelResumenEstudio';
import { PantallaApuntes } from '../componentes/PantallaApuntes';
import { PanelApuntes } from '../componentes/PanelApuntes';
import { PanelUniversidad } from '../componentes/PanelUniversidad';
import { MapaCalorEstudio } from '../componentes/MapaCalorEstudio';
import { DetalleProyectoUniversitario } from '../componentes/DetalleProyectoUniversitario';
import { CampoFecha } from '../componentes/CampoFecha';
import { obtenerFestivosColombia } from '../datos/festivosColombia';
import { useCalificaciones } from '../ganchos/useCalificaciones';
import { guardarAntesDeAplicar, guardarAntesDeCerrar } from '../datos/flujoPersistencia';
import { actualizarPreguntaEstudio, calificarPregunta, crearEventoRepaso, crearPreguntaEstudio, deshacerCalificacion, desvincularTarjetasDeProyecto, idMazoProyecto, LIMITE_HISTORIAL_REPASOS, LIMITE_PREGUNTAS_ESTUDIO, moverTarjetasDeBloqueAlMazoGeneral, obtenerPreguntasAprender, obtenerPreguntasVencidas, trasladarTarjetasDeBloqueAProyecto } from '../datos/repasoEstudio';
import { actualizarSerieEventosCalendario, crearSerieEventosCalendario, eliminarEventoCalendario, validarEventoCalendario, MAX_EVENTOS_CALENDARIO, COLOR_EVENTO_PREDETERMINADO } from '../datos/eventosCalendario';
const ICONOS_METRICAS = { anio: CalendarDays, mes: CalendarDays, semana: Clock3, dia: Clock3, racha: Flame };
const mensajePersistencia = codigo => ({
  espacio: tr('No se guardaron los últimos cambios porque el almacenamiento está lleno. Libera espacio y vuelve a intentarlo; conserva el borrador abierto.'),
  permisos: tr('No se guardaron los últimos cambios porque el sistema bloqueó el acceso al almacenamiento. Revisa los permisos del perfil y vuelve a intentarlo; conserva el borrador abierto.'),
  escritura: tr('No se guardaron los últimos cambios por un fallo del almacenamiento local. Conserva el borrador abierto y vuelve a intentarlo.')
}[codigo] || tr('No se guardaron los últimos cambios. Conserva el borrador abierto y vuelve a intentarlo.'));
export default function Inicio() {
  const { width: anchoVentana } = useWindowDimensions();
  // Estado de los datos, del día seleccionado y del periodo visible en cada vista.
  const fechaInicialApp = useRef(new Date()).current;
  const [datos, setDatosEstado] = useState(inicial),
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
  const [estadoProyectosTimeline, setEstadoProyectosTimeline] = useState('activos');
  const [bloqueNotasSeleccionadoId, setBloqueNotasSeleccionadoId] = useState(null);
  const [contextoVentanaNotasProyecto, setContextoVentanaNotasProyecto] = useState(null);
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
  const [estadoGuardado, setEstadoGuardado] = useState(tr('Guardado'));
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
    if (argumentos[1] === 'countdown') prepararAudioTemporizador().catch(error => { console.warn('No se pudo preparar el audio del temporizador.', error?.name || 'Error'); setAviso(tr('El temporizador seguirá activo, pero no se pudo preparar el sonido de fin.')); });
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
  const [verMadrugada, setVerMadrugada] = useState(false);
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
  const errorContextoEstudioMostradoRef = useRef(false);
  datosActualesRef.current = datos;
  const setDatos = useCallback(actualizar => {
    const siguiente = typeof actualizar === 'function' ? actualizar(datosActualesRef.current) : actualizar;
    datosActualesRef.current = siguiente;
    setDatosEstado(siguiente);
  }, []);
  const persistirCambioConfirmado = useCallback(transformar => {
    if (!cargaSegura) return Promise.reject(new Error(tr('La carga local no terminó de forma segura; no se aceptó el cambio.')));
    const operacion = colaGuardado.current.then(async () => {
      for (let intento = 0; intento < 10; intento += 1) {
        const base = datosActualesRef.current;
        const siguiente = transformar(base);
        let aplicado = false;
        const resultado = await guardarAntesDeAplicar({
          siguiente,
          guardarDatos: (estado, opciones) => guardarDatos(CLAVE_ALMACENAMIENTO, estado, opciones),
          aplicarDatos: estado => {
            if (datosActualesRef.current !== base) return;
            datosActualesRef.current = estado;
            setDatosEstado(estado);
            aplicado = true;
          }
        });
        if (aplicado) {
          setEstadoGuardado(resultado.aviso ? tr('Guardado con respaldo (AsyncStorage)') : tr('Guardado'));
          return siguiente;
        }
      }
      throw new Error(tr('Los datos cambiaron mientras se guardaba. Vuelve a intentarlo.'));
    });
    colaGuardado.current = operacion.catch(() => {});
    return operacion;
  }, [cargaSegura]);
  temporizadorActualRef.current = temporizador;
  useLayoutEffect(() => {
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
  const anchoAdaptable = Math.min(ancho || anchoVentana, anchoVentana);
  const compacto = anchoAdaptable < 900;
  useEffect(() => {
    if (compacto) setPanelLateralAbierto(false);
  }, [compacto]);
  const anchoPanelLateral = ancho < 760 ? ancho * 0.58 : Math.min(270, Math.max(225, ancho * 0.21));
  useEffect(() => {
    Animated.timing(anchoPanelLateralAnimado, {
      toValue: panelLateralAbierto ? anchoPanelLateral : 0,
      duration: datos.reducirMovimiento ? 0 : 210,
      useNativeDriver: false
    }).start();
  }, [panelLateralAbierto, anchoPanelLateral, anchoPanelLateralAnimado, datos.reducirMovimiento]);
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const controles = obtenerEstiloControles(datos.estiloControles);
  const fecha = fechaKey(dia);
  const C = useMemo(() => ({
    root: [ESTILOS_BASE.raiz, {
      backgroundColor: T.bg
    }],
    panel: [ESTILOS_BASE.panel, {
      backgroundColor: T.panel,
      borderColor: 'transparent',
      borderRadius: controles.radioPanel,
      borderWidth: 0,
      shadowOpacity: 0,
      elevation: 0
    }],
    subtle: [ESTILOS_BASE.sutil, {
      backgroundColor: 'transparent',
      borderRadius: controles.radioSutil,
      borderWidth: 0,
      borderColor: 'transparent'
    }],
    button: [ESTILOS_BASE.boton, {
      backgroundColor: T.accent,
      borderRadius: controles.radioControl,
      borderWidth: 0,
      borderColor: controles.bordeAcento ? T.accent : T.lineField,
      minHeight: controles.altoBoton,
      shadowOpacity: 0,
      elevation: 0
    }],
    input: [ESTILOS_BASE.entrada, {
      backgroundColor: T.input,
      borderColor: controles.bordeAcento ? T.accent : T.lineField,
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
          // El saneado se aplica a la copia que se muestra. No reescribir cuerpos
          // históricos al abrir: una nueva regla de seguridad no debe migrar notas
          // antiguas de forma destructiva sin que el usuario las edite.
          const sanearContenidoGuardado = async contenidoOriginal => sanitizarHtmlNotas(typeof contenidoOriginal === 'string' ? contenidoOriginal : '');
          for (const semestre of semestres) for (const asignatura of semestre.asignaturas || []) {
            asignatura.id ||= id();
            for (const nota of asignatura.notas || []) {
              if (!nota) continue;
              nota.id ||= id();
              let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
              if (contenido === null && typeof nota.contenido === 'string') {
                contenido = nota.contenido;
                const migrado = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, contenido);
                if (!migrado) {
                  contenidosSinMigrar[nota.id] = contenido;
                  setEstadoGuardado(tr('Aviso: no se pudo migrar el contenido de una nota; se conserva en los datos principales.'));
                }
              }
              contenido = await sanearContenidoGuardado(contenido, nota.id);
              contenidos[nota.id] = typeof contenido === 'string' ? contenido : '';
            }
            // Compatibilidad con apuntes creados antes del sistema de notas.
            if (!(asignatura.notas || []).length && typeof asignatura.apuntes === 'string') {
              const notaId = `nota-anterior-${asignatura.id || 'sin-id'}`;
              let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, notaId);
              if (contenido === null) {
                contenido = asignatura.apuntes;
                const migrado = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenido);
                if (!migrado) {
                  contenidosSinMigrar[notaId] = contenido;
                  setEstadoGuardado(tr('Aviso: no se pudo migrar una nota antigua; se conserva en los datos principales.'));
                }
              }
              contenido = await sanearContenidoGuardado(contenido, notaId);
              contenidos[notaId] = contenido || '';
            }
          }
          for (const proyecto of bruto.proyectos || []) for (const nota of [...(proyecto.notas || []), ...(proyecto.notasEliminadas || [])]) {
            if (!nota) continue;
            nota.id ||= id();
            let contenido = await leerContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
            if (contenido === null && typeof nota.contenido === 'string') {
              contenido = nota.contenido;
              if (!await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, contenido)) {
                contenidosSinMigrar[nota.id] = contenido;
                setEstadoGuardado(tr('Aviso: no se pudo migrar el contenido de una nota de proyecto.'));
              }
            }
            contenido = await sanearContenidoGuardado(contenido, nota.id);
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
                  ? tr('El temporizador guardado estaba dañado. Tus demás datos se cargaron y el valor dañado quedó guardado para diagnóstico.')
                  : tr('El temporizador guardado está dañado y no se pudo archivar. Tus demás datos se cargaron; no se modificará ese valor hasta que inicies otro temporizador.'));
              }
            }
          } catch (error) {
            bloquearPersistenciaTemporizadorRef.current = true;
            console.error('No se pudo leer el temporizador guardado.', error?.name || 'Error');
            setAviso(tr('No se pudo recuperar el temporizador guardado. El resto de tus datos está disponible y esa copia se dejó intacta.'));
          }
          if (resultado.corruptos) setEstadoGuardado(tr('Datos recuperados; había una copia dañada'));
          else if (resultado.avisosLectura?.length) setEstadoGuardado(tr('Datos cargados desde {0}; otra copia no se pudo leer.', resultado.origen));
          setCargaSegura(true);
        } else if (resultado.candidatos) {
          const respaldo = await leerUltimaVersionValida();
          if (respaldo?.datos) {
            await aplicarDatosRespaldo(respaldo.datos);
            setEstadoGuardado(tr('Datos y notas recuperados desde una versión anterior'));
            setCargaSegura(true);
          } else {
            setEstadoGuardado(tr('No se pudieron leer los datos. La persistencia está pausada para proteger el contenido recuperable.'));
            setAviso(resultado.copiaDañadaNoArchivada
              ? tr('Se encontró una copia dañada y no se pudo apartar para recuperación. No se modificó; revisa espacio y permisos antes de volver a intentarlo.')
              : tr('No hay una copia local válida para cargar. Study On pausó los cambios para evitar reemplazar contenido recuperable. Revisa el almacenamiento o restaura un respaldo.'));
            setCargaSegura(false);
          }
        } else if (resultado.error) {
          setEstadoGuardado(tr('No se pudo comprobar el almacenamiento local. La persistencia está pausada para proteger tus datos.'));
          setAviso(resultado.copiaDañadaNoArchivada
            ? tr('Se encontró una copia dañada y no se pudo apartar para recuperación. No se guardaron cambios; revisa espacio y permisos antes de volver a intentarlo.')
            : tr('Study On no pudo comprobar el almacenamiento local y pausó los cambios para proteger tus datos. Revisa espacio y permisos antes de volver a intentarlo.'));
          setCargaSegura(false);
        } else {
          setDatos(normalizarDatos(inicial));
          setCargaSegura(true);
        }
      } catch (error) {
        console.error('Error al cargar Study On.', error?.name || 'Error');
        setEstadoGuardado(tr('No se pudieron cargar los datos; la persistencia está pausada para protegerlos.'));
        setAviso(tr('No se pudieron cargar tus datos y Study On pausó los cambios para evitar sobrescribirlos. Revisa el almacenamiento local y vuelve a abrir la app.'));
        setCargaSegura(false);
      } finally {
        setCargando(false);
      }
    })();
  }, []);
  useEffect(() => {
    if (cargando || !cargaSegura) return undefined;
    clearTimeout(temporizadorGuardadoRef.current);
    setEstadoGuardado(tr('Guardando…'));
    temporizadorGuardadoRef.current = setTimeout(() => {
      const persistir = async () => {
        try {
          const datosParaGuardar = datosActualesRef.current;
          const resultado = await guardarDatos(CLAVE_ALMACENAMIENTO, datosParaGuardar, {
            inmediato: true
          });
          if (!resultado?.ok) {
            const error = new Error(tr('No se pudo escribir en el almacenamiento local.'));
            error.code = resultado?.errorCode || 'escritura';
            throw error;
          }
          setEstadoGuardado(resultado.aviso ? tr('Guardado con respaldo ({0})', resultado.almacenamiento) : tr('Guardado'));
          const unDia = 24 * 60 * 60 * 1000;
          if (Date.now() - ultimoRespaldoRef.current > unDia) {
            const datosConNotas = await incluirContenidosNotas(datosParaGuardar, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current);
            const version = await guardarVersion(datosConNotas, tr('Automática'), CLAVE_ALMACENAMIENTO);
            if (version) {
              ultimoRespaldoRef.current = Date.now();
            } else {
              setEstadoGuardado(tr('Datos guardados; no se pudo crear la versión automática. Puedes exportar un respaldo desde Configuración.'));
            }
          }
          limpiarEspejo();
        } catch (error) {
          console.error('Error al guardar Study On.', error?.name || 'Error');
          setEstadoGuardado(tr('No se guardaron los últimos cambios.'));
          setAviso(mensajePersistencia(error?.code));
        }
      };
      colaGuardado.current = colaGuardado.current.then(persistir);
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
    Promise.resolve(persistirTemporizador).then(resultado => {
      if (resultado === false) throw new Error(tr('No se pudo persistir el temporizador.'));
    }).catch(error => {
      console.error('No se pudo guardar el temporizador.', error?.name || 'Error');
      setAviso(tr('No se pudo guardar el temporizador. La sesión puede seguir activa, pero el tiempo podría no recuperarse al reiniciar la app.'));
    });
  }, [temporizador, cargando, cargaSegura]);
  useEffect(() => {
    if (cargando || !cargaSegura || !window.electronAPI?.updateTimer) return;
    window.electronAPI.updateTimer(temporizador).catch(error => {
      console.error('No se pudo programar el aviso del temporizador.', error?.name || 'Error');
      setAviso(tr('No se pudo programar el aviso de escritorio. Mantén Study On abierta y revisa los permisos de notificación.'));
    });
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
      setEstadoGuardado(tr('Guardando antes de cerrar…'));
      try {
        await prepararCierreRef.current?.();
        if (activo) await window.electronAPI.confirmClose(true);
      } catch (error) {
        console.error('No se pudieron guardar todos los cambios antes de cerrar.', error?.name || 'Error');
        setEstadoGuardado(tr('No se pudo confirmar el guardado; la app seguirá abierta.'));
        setAviso(tr('No se pudo guardar todo antes del cierre. Study On seguirá abierta para proteger tus cambios. {0}', mensajePersistencia(error?.code)));
        await window.electronAPI.confirmClose(false).catch(errorConfirmacion => {
          console.error('No se pudo cancelar el cierre coordinado.', errorConfirmacion?.name || 'Error');
          setAviso(tr('No se pudo confirmar el guardado ni cancelar el cierre. Si la ventana sigue abierta, exporta un respaldo antes de continuar.'));
        });
      }
    });
    const quitarFallo = window.electronAPI.onCloseFailed(() => {
      setCerrandoApp(false);
      setEstadoGuardado(actual => actual.startsWith('No se pudo confirmar el guardado;')
        ? actual
        : tr('Guardado pendiente; vuelve a intentar cerrar la app.'));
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
    style.textContent = crearEstilosGlobales(T, datos.tipografia, datos.estiloControles, datos.reducirMovimiento, datos.escalaTexto);
    document.documentElement.dataset.studyReduceMotion = datos.reducirMovimiento ? 'true' : 'false';
  }, [T, datos.tipografia, datos.estiloControles, datos.reducirMovimiento, datos.escalaTexto]);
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
    const centrada = calcularDesplazamientoTimeline(fecha, anioTimeline, nodo.scrollWidth || anchoTimeline, anchoVisible);
    // El borde izquierdo cae al inicio de un día (44 px de etiqueta, 24 px por día).
    const posicion = centrada > 0 ? 44 + Math.ceil((centrada - 44) / 24) * 24 : 0;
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
      nombre: tr('Semestre {0}', siguienteNumero),
      asignaturas: []
    };
    setConfirmacion({
      titulo: tr('Crear semestre'),
      mensaje: tr('Se creará “{0}” y quedará seleccionado.', semestre.nombre),
      etiqueta: tr('Crear'),
      accion: () => setDatos(prev => ({
        ...prev,
        semestres: [...(prev.semestres || []), semestre],
        semestreActivoId: semestre.id
      }))
    });
  };
  const seleccionarSemestre = semestreActivoId => actualizarDato('semestreActivoId', semestreActivoId);
  const eliminarSemestre = semestre => {
    if (!semestre?.id || !semestres.some(actual => actual.id === semestre.id)) {
      setAviso(tr('No se encontró el semestre que intentas eliminar.'));
      return;
    }
    const asignaturasDelSemestre = semestre.asignaturas || [];
    const idsAsignaturas = new Set(asignaturasDelSemestre.map(asignatura => asignatura.id));
    const idsNotas = asignaturasDelSemestre.flatMap(asignatura => (asignatura.notas || []).map(nota => nota.id).filter(Boolean));
    const resumen = resumirEliminacionAsignaturas(datos, idsAsignaturas);
    pedirConfirmacion(tr('Eliminar semestre'), tr('Se eliminará “{0}”: {1} materias y {2} apuntes (incluidas sus imágenes). Se conservarán desvinculados {3} tareas, {4} evaluaciones, {5} eventos, {6} proyectos y {7} sesiones. Las tarjetas se conservarán sin materia y podrán reasignarse. Esta acción no se puede deshacer.', semestre.nombre, resumen.asignaturas, resumen.notas, resumen.tareas, resumen.evaluaciones, resumen.eventos, resumen.proyectos, resumen.sesiones), () => {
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
        .catch(error => { console.error('No se pudieron limpiar los apuntes del semestre eliminado.', error?.name || 'Error'); setAviso(tr('El semestre se eliminó, pero algunos datos de sus apuntes no se pudieron limpiar. Revisa espacio y permisos del almacenamiento local.')); });
      setDatos(prev => {
        const restantes = (prev.semestres || []).filter(actual => actual.id !== semestre.id);
        return desvincularAsignaturas({
          ...prev,
          semestres: restantes,
          semestreActivoId: restantes[restantes.length - 1]?.id || null
        }, idsAsignaturas, idsNotas);
      });
      setTemporizador(actual => actual?.target?.asignaturaId && idsAsignaturas.has(actual.target.asignaturaId)
        ? { ...actual, target: { ...actual.target, asignaturaId: null } }
        : actual);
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
  const ejecutarEliminarAsignatura = (semestreId, asignaturaId, notaIds) => setDatos(prev => {
    const datosActualizados = {
      ...prev,
      semestres: (prev.semestres || []).map(s => s.id === semestreId ? {
        ...s,
        asignaturas: s.asignaturas.filter(a => a.id !== asignaturaId)
      } : s)
    };
    return desvincularAsignaturas(datosActualizados, new Set([asignaturaId]), notaIds);
  });
  const eliminarAsignatura = (semestreId, asignaturaId) => {
    const asignatura = semestres.flatMap(s => s.asignaturas || []).find(a => a.id === asignaturaId);
    const notaIds = (asignatura?.notas || []).map(nota => nota.id).filter(Boolean);
    if (!notaIds.length && asignatura && typeof asignatura.apuntes === 'string') notaIds.push(`nota-anterior-${asignatura.id || 'sin-id'}`);
    const resumen = resumirEliminacionAsignaturas(datos, new Set([asignaturaId]));
    pedirConfirmacion(tr('Eliminar asignatura'), tr('Se eliminará “{0}” y {1} apuntes (incluidas sus imágenes). Se conservarán desvinculados {2} proyectos, {3} tareas, {4} evaluaciones, {5} eventos y {6} sesiones. Las tarjetas se conservarán sin materia y podrán reasignarse. Esta acción no se puede deshacer.', asignatura?.nombre || tr('esta asignatura'), resumen.notas, resumen.proyectos, resumen.tareas, resumen.evaluaciones, resumen.eventos, resumen.sesiones), () => {
      ejecutarEliminarAsignatura(semestreId, asignaturaId, notaIds);
      setTemporizador(actual => actual?.target?.asignaturaId === asignaturaId
        ? { ...actual, target: { ...actual.target, asignaturaId: null } }
        : actual);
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
        .catch(error => { console.error('No se pudieron limpiar las notas de la asignatura eliminada.', error?.name || 'Error'); setAviso(tr('La asignatura se eliminó, pero algunos datos de sus notas no se pudieron limpiar. Revisa espacio y permisos del almacenamiento local.')); });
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
  const asignaturasTodas = useMemo(() => semestres.flatMap(semestre => (semestre.asignaturas || []).map(materia => ({ ...materia, semestreId: semestre.id, semestreNombre: semestre.nombre }))), [semestres]);
  const asignaturasEstudio = useMemo(() => (datos.mazosEstudio || []).map(mazo => {
    const materia = mazo.vinculoTipo === 'asignatura' ? asignaturasTodas.find(item => item.id === mazo.vinculoId) : null;
    const proyecto = mazo.vinculoTipo === 'proyecto' ? (datos.proyectos || []).find(item => item.id === mazo.vinculoId) : null;
    return {
      id: mazo.id,
      nombre: mazo.nombre,
      notas: (materia?.notas || []).map(nota => ({ id: nota.id, titulo: nota.titulo })),
      tipoMazo: 'personal',
      vinculoTipo: mazo.vinculoTipo,
      vinculoId: mazo.vinculoId,
      ...(materia ? { semestreId: materia.semestreId, semestreNombre: materia.semestreNombre || '' } : {}),
      ...(proyecto ? { proyectoId: proyecto.id, bloqueId: null, contextoMazoId: mazo.id, proyectoNombre: proyecto.nombre, proyectoArchivado: proyecto.archivado === true, proyectoCompletado: proyecto.completado === true } : {})
    };
  }), [datos.mazosEstudio, datos.proyectos, asignaturasTodas, semestres]);
  const fuentesMazos = useMemo(() => ({
    materias: asignaturasTodas.map(materia => ({ id: materia.id, nombre: materia.nombre, semestreId: materia.semestreId, semestreNombre: materia.semestreNombre || '' })),
    proyectos: (datos.proyectos || []).map(proyecto => ({ id: proyecto.id, nombre: proyecto.nombre, archivado: proyecto.archivado === true, completado: proyecto.completado === true }))
  }), [asignaturasTodas, datos.proyectos, semestres]);
  const proyectosTimeline = useMemo(() => proyectos.filter(proyecto => estadoProyectosTimeline === 'archivados'
    ? proyecto.archivado === true
    : estadoProyectosTimeline === 'completados'
      ? proyecto.completado === true && proyecto.archivado !== true
      : proyecto.archivado !== true && proyecto.completado !== true), [proyectos, estadoProyectosTimeline]);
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
      ? tr('El temporizador había terminado mientras Study On estaba cerrada. La sesión se guardó al volver.')
      : tr('¡Terminó el temporizador! La sesión se guardó.'));
    if (!detalle.recuperado && timerActual?.mode === 'countdown') {
      const preferencias = datosActualesRef.current;
      if (preferencias.pausarMusicaAlTerminarTemporizador && typeof window !== 'undefined') window.dispatchEvent(new Event('study-on:temporizador-vencido'));
      reproducirTonoTemporizador(preferencias.tonoTemporizador, preferencias.volumenTemporizador).catch(error => { console.warn('No se pudo reproducir el tono de fin.', error?.name || 'Error'); setAviso(tr('Terminó el temporizador, pero no se pudo reproducir el sonido. La sesión quedó guardada.')); });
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
  const eliminarRegistro = registroId => {
    const registro = (datos.registros || []).find(actual => actual.id === registroId);
    if (!registro) return setAviso(tr('La sesión ya no está disponible. Actualiza la vista antes de volver a intentarlo.'));
    pedirConfirmacion(tr('Eliminar sesión registrada'), tr('Se eliminarán {0} minutos del historial. Esta acción no se puede deshacer.', Math.max(1, Math.round((Number(registro.segundos) || 0) / 60))), () => setDatos(prev => ({ ...prev, registros: (prev.registros || []).filter(actual => actual.id !== registroId) })));
  };
  const eliminarTarea = tarea => {
    if (!tarea?.id || !(datos.tareas || []).some(actual => actual.id === tarea.id)) {
      setAviso(tr('Esta tarea ya no está disponible. Actualiza la vista antes de volver a intentarlo.'));
      return;
    }
    const { cantidadRegistros } = eliminarTareaConVinculos(datos, tarea.id);
    pedirConfirmacion(tr('Eliminar tarea'), tr('¿Eliminar “{0}”? Se conservarán {1} sesiones de estudio, pero quedarán desvinculadas de la tarea. Esta acción no se puede deshacer.', tarea.texto, cantidadRegistros), () => {
      setDatos(prev => eliminarTareaConVinculos(prev, tarea.id).datos);
      setTemporizador(actual => actual?.target?.tareaId === tarea.id
        ? { ...actual, target: { ...actual.target, tareaId: null } }
        : actual);
    });
  };
  const exportarRespaldoLocal = async clave => {
    try {
      const datosConNotas = await incluirContenidosNotas(datos, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current, true);
      const enClaro = exportarRespaldo(datosConNotas);
      const contenido = clave ? await cifrarRespaldo(enClaro, clave) : enClaro;
      const nombre = `study-on-respaldo-${fechaKey(new Date())}.json`;
      if (window.electronAPI?.saveFile) {
        const resultado = await window.electronAPI.saveFile({
          defaultPath: nombre,
          filters: [{
            name: tr('Respaldo Study On'),
            extensions: ['json']
          }]
        }, contenido);
        if (resultado?.canceled) return { cancelada: true };
        if (resultado?.success === false) {
          const error = new Error(tr('No se pudo guardar el respaldo.'));
          error.code = resultado.errorCode || 'escritura';
          throw error;
        }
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
      setEstadoGuardado(tr('Respaldo exportado'));
      return { exportado: true };
    } catch (error) {
      console.error('No se pudo exportar el respaldo local.', error?.name || 'Error');
      const codigo = ['espacio', 'permisos', 'limite', 'escritura'].includes(error?.code)
        ? error.code
        : /supera|superaría.*límite|límite de 50 MB/i.test(error?.message || '') ? 'tamano' : 'preparacion';
      const mensajes = {
        tamano: tr('El respaldo supera el límite de 50 MB. Reduce o exporta aparte las imágenes grandes.'),
        limite: tr('El archivo supera el límite permitido. Elige una ubicación o contenido más pequeño.'),
        espacio: tr('No hay espacio suficiente para guardar el respaldo. Libera espacio y vuelve a intentarlo.'),
        permisos: tr('Study On no tiene permiso para guardar en esa carpeta. Elige otra ubicación o revisa sus permisos.'),
        escritura: tr('No se pudo escribir el archivo. Elige otra ubicación y comprueba que permita guardar.'),
        preparacion: 'No se pudo preparar el respaldo. Comprueba el almacenamiento local y vuelve a intentarlo.'
      };
      setEstadoGuardado(tr('No se pudo exportar el respaldo.'));
      setAviso(mensajes[codigo]);
      return { exportado: false, codigo, mensaje: mensajes[codigo] };
    }
  };
  const aplicarDatosRespaldo = async paquete => {
    const restaurado = await restaurarContenidosRespaldo(paquete, {
      clave: CLAVE_ALMACENAMIENTO,
      sanitizar: sanitizarHtmlNotas,
      separarImagenes: separarImagenesDeNota,
      guardarContenido: guardarContenidoNota,
      guardarContenidos: guardarContenidosNotasEnLote,
      generarId: id,
      diferirGuardado: true
    });
    const datosRestaurados = normalizarDatos(restaurado.datos);
    const resultadoGuardado = await guardarDatosConContenidos(CLAVE_ALMACENAMIENTO, datosRestaurados, restaurado.contenidos);
    if (!resultadoGuardado?.ok) {
      const error = new Error(tr('No se pudo instalar el respaldo completo. El perfil anterior se conserva.'));
      error.code = resultadoGuardado?.errorCode || 'escritura';
      throw error;
    }
    setContenidosNotas(restaurado.contenidos);
    setDatos(datosRestaurados);
    setEstadoGuardado(tr('Respaldo importado; guardando…'));
  };
  const importarRespaldoLocal = async archivo => {
    if (!archivo) return;
    try {
      if (archivo.size > MAX_BYTES_RESPALDO) throw new Error(tr('El respaldo supera el límite de 50 MB.'));
      const contenido = await archivo.text();
      await aplicarDatosRespaldo(importarRespaldo(contenido));
    } catch (error) {
      console.error('No se pudo importar el respaldo seleccionado.', error?.name || 'Error');
      setEstadoGuardado(tr('No se importó el respaldo.'));
      setAviso(mensajeErrorImportacionRespaldo(error));
    }
  };
  const descargarGithub = (confirmar = true) => {
    const ejecutar = async () => {
    try {
      if (typeof window === 'undefined' || !window.electronAPI?.githubDownload) throw new Error(tr('La restauración requiere la aplicación de escritorio Linux.'));
      const remoto = await window.electronAPI.githubDownload();
      await aplicarDatosRespaldo(importarRespaldo(remoto.contenido));
      limpiarConflictoGithub();
      await refrescarEstadoGithub();
      setMensajeGithub(tr('Copia remota restaurada en este equipo.'));
      return true;
    } catch (error) {
      console.error('No se pudo restaurar el respaldo de GitHub.', error?.name || 'Error');
      setMensajeGithub(tr('No se pudo restaurar el respaldo. Comprueba la conexión, los permisos y que la copia remota sea válida. Los datos locales se conservaron.'));
      return false;
    }
    };
    return confirmar ? pedirConfirmacion(tr('Restaurar desde GitHub'), tr('Los datos locales actuales serán reemplazados por la copia del repositorio privado.'), ejecutar) : ejecutar();
  };
  const reemplazarCopiaGithub = (confirmar = true) => confirmar ? pedirConfirmacion(tr('Reemplazar respaldo remoto'), tr('La versión actual de este equipo reemplazará el archivo de respaldo en el repositorio privado. GitHub conservará las versiones previas en el historial.'), () => sincronizarGithubAhora(true)) : sincronizarGithubAhora(true);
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
  const eliminarProyecto = proyecto => {
    const bloquesProyecto = proyecto.bloques || [];
    const notasActivas = proyecto.notas || [];
    const notasPapelera = proyecto.notasEliminadas || [];
    const carpetasNotas = proyecto.carpetasNotas || [];
    const enlacesProyecto = proyecto.enlaces || [];
    const tarjetasProyecto = (datos.preguntasEstudio || []).filter(tarjeta => tarjeta.proyectoId === proyecto.id).length;
    const repasosProyecto = (datos.historialRepasosEstudio || []).filter(evento => evento.proyectoId === proyecto.id).length;
    const cantidadSubtareas = bloquesProyecto.reduce((total, bloque) => total + (bloque.subtareas || []).length, 0);
    const { cantidad: cantidadRegistros } = desvincularRegistrosProyecto(datos.registros, proyecto);
    const detalle = [
      `${bloquesProyecto.length} bloques y ${cantidadSubtareas} subtareas`,
      `${notasActivas.length} apuntes y ${notasPapelera.length} apuntes en papelera, incluidas sus imágenes`,
      `${carpetasNotas.length} carpetas y ${enlacesProyecto.length} enlaces`,
      `${tarjetasProyecto} tarjetas conservadas y ${repasosProyecto} repasos preservados para reasignar`
    ].join('; ');
    pedirConfirmacion(tr('Eliminar proyecto'), tr('¿Eliminar “{0}”? Se borrarán {1}. {2} registros de estudio se conservarán, pero quedarán desvinculados del proyecto. Esta acción no se puede deshacer.', proyecto.nombre, detalle, cantidadRegistros), async () => {
    if (contextoVentanaNotasProyecto?.proyectoId === proyecto.id && window.electronAPI?.closeProjectNotesWindow) {
      try {
        await window.electronAPI.closeProjectNotesWindow();
        setContextoVentanaNotasProyecto(null);
      } catch (error) {
        console.error('No se borró el proyecto porque la nota abierta no confirmó el guardado.', error?.name || 'Error');
        setAviso(tr('No se eliminó el proyecto: la ventana de apuntes no pudo guardar los cambios. Revisa el error y vuelve a intentarlo.'));
        return;
      }
    }
    const bloques = proyecto.bloques || [];
    const bloquesIds = new Set(bloques.map(bloque => bloque.id));
    const eliminacionesNotasProyecto = [...(proyecto.notas || []), ...(proyecto.notasEliminadas || [])].map(nota => {
      clearTimeout(temporizadoresNotasRef.current[nota.id]);
      delete contenidosPendientesRef.current[nota.id];
      return borrarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id);
    });
    Promise.all(eliminacionesNotasProyecto).catch(() => setAviso(tr('El proyecto se eliminó, pero no se pudieron borrar todos los datos de sus apuntes e imágenes. Revisa que el almacenamiento local tenga espacio y permisos; conserva un respaldo antes de continuar.')));
    setContenidosNotas(actual => {
      const siguiente = { ...actual };
      (proyecto.notas || []).forEach(nota => delete siguiente[nota.id]);
      return siguiente;
    });
    setDatos(prev => {
      const tarjetas = desvincularTarjetasDeProyecto({ preguntas: prev.preguntasEstudio, historial: prev.historialRepasosEstudio, proyectoId: proyecto.id, proyectoNombre: proyecto.nombre });
      return { ...prev, proyectos: prev.proyectos.filter(p => p.id !== proyecto.id), mazosEstudio: (prev.mazosEstudio || []).map(mazo => mazo.vinculoTipo === 'proyecto' && mazo.vinculoId === proyecto.id ? { ...mazo, vinculoTipo: null, vinculoId: null } : mazo), preguntasEstudio: tarjetas.preguntas, historialRepasosEstudio: tarjetas.historial, registros: desvincularRegistrosProyecto(prev.registros, proyecto).registros };
    });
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
  };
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
  const guardarBloque = (v, movimientoConfirmado = false) => {
    const error = validarBloqueProyecto({ bloque: v, proyectos: datos.proyectos || [] });
    if (error) {
      setAviso(error);
      return;
    }
    const proyectoAnterior = datos.proyectos.find(proyecto => (proyecto.bloques || []).some(bloque => bloque.id === v.id));
    const proyectoDestino = datos.proyectos.find(proyecto => proyecto.id === v.proyectoId);
    if (proyectoAnterior && proyectoDestino && proyectoAnterior.id !== proyectoDestino.id && !movimientoConfirmado) {
      const tarjetas = (datos.preguntasEstudio || []).filter(item => item.proyectoId === proyectoAnterior.id && item.bloqueId === v.id).length;
      const repasos = (datos.historialRepasosEstudio || []).filter(item => item.proyectoId === proyectoAnterior.id && item.bloqueId === v.id).length;
      const notas = [...(proyectoAnterior.notas || []), ...(proyectoAnterior.notasEliminadas || [])].filter(nota => nota.bloqueId === v.id).length;
      pedirConfirmacion(tr('Mover bloque a otro proyecto'), tr('Se moverán “{0}”, {1} notas, {2} tarjetas y {3} repasos desde “{4}” a “{5}”. Los vínculos de las tarjetas e historial se actualizarán juntos.', v.titulo || tr('este bloque'), notas, tarjetas, repasos, proyectoAnterior.nombre, proyectoDestino.nombre), () => guardarBloque(v, true));
      return;
    }
    const newProjects = datos.proyectos.map(p => ({
      ...p,
      bloques: (p.bloques || []).filter(b => b.id !== v.id)
    }));
    const index = newProjects.findIndex(p => p.id === v.proyectoId);
    if (index < 0) return;
    const proyectoDestinoActualizado = newProjects[index];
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
    setDatos(prev => {
      const tarjetas = proyectoAnterior && proyectoAnterior.id !== v.proyectoId && v.id
        ? trasladarTarjetasDeBloqueAProyecto({ preguntas: prev.preguntasEstudio, historial: prev.historialRepasosEstudio, proyectoOrigenId: proyectoAnterior.id, proyectoDestinoId: proyectoDestinoActualizado.id, proyectoDestinoNombre: proyectoDestinoActualizado.nombre, bloqueId: v.id, bloqueTitulo: v.titulo || tr('Bloque') })
        : { preguntas: prev.preguntasEstudio || [], historial: prev.historialRepasosEstudio || [] };
      return ({
      ...prev,
      preguntasEstudio: tarjetas.preguntas,
      historialRepasosEstudio: tarjetas.historial,
      proyectos: newProjects
      });
    });
    if (proyectoAnterior && proyectoAnterior.id !== v.proyectoId && proyectoSeleccionadoId === proyectoAnterior.id) {
      setProyectoSeleccionadoId(v.proyectoId);
      setBloqueNotasSeleccionadoId(v.id || null);
    }
    setModal('');
  };
  const eliminarBloque = () => {
    const bloque = edicion?.id && (datos.proyectos || []).flatMap(proyecto => proyecto.bloques || []).find(actual => actual.id === edicion.id);
    if (!bloque) { setModal(''); return setAviso(tr('El bloque ya no está disponible.')); }
    const proyecto = (datos.proyectos || []).find(actual => (actual.bloques || []).some(item => item.id === bloque.id));
    const tarjetasBloque = (datos.preguntasEstudio || []).filter(tarjeta => tarjeta.proyectoId === proyecto?.id && tarjeta.bloqueId === bloque.id).length;
    const repasosBloque = (datos.historialRepasosEstudio || []).filter(evento => evento.proyectoId === proyecto?.id && evento.bloqueId === bloque.id).length;
    pedirConfirmacion(tr('Eliminar bloque'), tr('Se quitará “{0}”. Sus notas se conservarán en General; {1} tarjetas y {2} repasos pasarán al mazo general del proyecto.', bloque.titulo || bloque.fecha, tarjetasBloque, repasosBloque), () => eliminarBloqueConfirmado(bloque.id));
  };
  const eliminarBloqueConfirmado = bloqueId => {
    const proyectoDelBloque = (datos.proyectos || []).find(item => (item.bloques || []).some(bloque => bloque.id === bloqueId));
    if (bloqueNotasSeleccionadoId === bloqueId) setBloqueNotasSeleccionadoId(null);
    if (bloqueId) setDatos(prev => {
      const tarjetas = proyectoDelBloque ? moverTarjetasDeBloqueAlMazoGeneral({ preguntas: prev.preguntasEstudio, historial: prev.historialRepasosEstudio, proyectoId: proyectoDelBloque.id, proyectoNombre: proyectoDelBloque.nombre, bloqueId }) : { preguntas: prev.preguntasEstudio || [], historial: prev.historialRepasosEstudio || [] };
      return ({ ...prev, preguntasEstudio: tarjetas.preguntas, historialRepasosEstudio: tarjetas.historial, proyectos: (prev.proyectos || []).map(p => {
      if (!(p.bloques || []).some(bloque => bloque.id === bloqueId)) return p;
      return {
        ...p,
        actualizadoEn: Date.now(),
        bloques: p.bloques.filter(b => b.id !== bloqueId),
        notas: (p.notas || []).map(nota => nota.bloqueId === bloqueId ? { ...nota, bloqueId: null, carpetaId: (p.carpetasNotas || []).some(carpeta => carpeta.id === nota.carpetaId && (!carpeta.bloqueId || carpeta.bloqueId === bloqueId)) ? nota.carpetaId : null } : nota),
        notasEliminadas: (p.notasEliminadas || []).map(nota => nota.bloqueId === bloqueId ? { ...nota, bloqueId: null, carpetaId: (p.carpetasNotas || []).some(carpeta => carpeta.id === nota.carpetaId && (!carpeta.bloqueId || carpeta.bloqueId === bloqueId)) ? nota.carpetaId : null } : nota),
        carpetasNotas: (p.carpetasNotas || []).map(carpeta => carpeta.bloqueId === bloqueId ? { ...carpeta, bloqueId: null } : carpeta)
      };
      }) });
    });
    setModal('');
  };
  const agregarTarea = v => {
    if (!v.texto?.trim()) return;
    if (v.fecha && !fechaValida(v.fecha)) {
      setAviso(tr('La tarea necesita una fecha válida (AAAA-MM-DD).'));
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
      color: COLOR_EVENTO_PREDETERMINADO,
      frecuenciaRepeticion: 'nunca',
      cantidadRepeticiones: 2,
      horaInicio: `${pad(hour)}:00`,
      horaFin: `${pad(hour + 1)}:00`
    });
    setModal('eventoSemana');
  };
  const guardarEventoSemanal = v => {
    const existentes = datos.eventosSemana || [];
    const asignaturasDisponibles = (datos.semestres || []).flatMap(semestre => semestre.asignaturas || []);
    const mensaje = validarEventoCalendario({ evento: v, asignaturas: asignaturasDisponibles, eventos: existentes, idEditando: v.id });
    if (mensaje) {
      setAviso(mensaje);
      return;
    }
    try {
      const evento = { ...v, titulo: v.titulo.trim(), horaInicio: v.horaInicio || '09:00', horaFin: v.horaFin || '10:00' };
      const siguiente = v.id
        ? actualizarSerieEventosCalendario(existentes, evento, id)
        : [...existentes, ...crearSerieEventosCalendario({ ...evento, id: id() }, id)];
      if (siguiente.length > MAX_EVENTOS_CALENDARIO) throw new Error(tr('El calendario alcanzó su límite de eventos. Elimina eventos antiguos antes de crear esta serie.'));
      setDatos(prev => ({ ...prev, eventosSemana: siguiente }));
      setModal('');
    } catch (error) {
      setAviso(error?.message || tr('No se pudo guardar el evento. Revisa sus datos y vuelve a intentarlo.'));
    }
  };
  const eliminarEventoSemanal = (alcance = 'solo') => {
    if (edicion?.id) setDatos(prev => ({
      ...prev,
      eventosSemana: eliminarEventoCalendario(prev.eventosSemana || [], edicion.id, alcance)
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
  const diasMapa = useMemo(() => crearDiasActividadDelAnio(anioMapa, registros, datos.historialRepasosEstudio), [registros, datos.historialRepasosEstudio, anioMapa]);
  const diasTimeline = useMemo(() => crearDiasDelAnio(anioTimeline, registros), [registros, anioTimeline]);
  const racha = useMemo(() => calcularRacha(registros), [registros]);
  const c = colorProyecto;
  // Paneles visibles de la pantalla principal.
  const stats = <PanelEstadisticas registros={registros} rangos={rangosEstudio} temporizador={temporizador} racha={racha} T={T} C={C} compacto={compacto} preferenciasMetricas={datos.preferenciasMetricas} iconos={ICONOS_METRICAS} />;
  const seguimientoSemanal = <PanelSeguimientoSemanal registros={registros} tareas={datos.tareas || []} eventos={datos.eventosSemana || []} rango={rangosEstudio.semana} temporizador={temporizador} metaMinutos={datos.metaSemanalMinutos} T={T} C={C} />;
  const fechasPorCorregir = useMemo(() => [...(datos.proyectos || []).flatMap(proyecto => proyecto.bloques || []), ...(datos.tareas || []), ...(datos.eventosSemana || []), ...(datos.registros || [])].filter(elemento => elemento.fechaOriginalInvalida).length, [datos.proyectos, datos.tareas, datos.eventosSemana, datos.registros]);
  const resumenAhora = <PanelResumenEstudio T={T} C={C} compacto={compacto} temporizador={temporizador} asignaturasOrdenadas={asignaturasOrdenadas} asignaturaEnCursoId={asignaturaEnCursoId} elementos={[{
    titulo: tr('Proyecto actual'),
    valor: proyectoActual?.nombre || tr('Sin proyecto activo'),
    detalle: proyectoActual && temporizador?.running ? tr('En sesión') : bloqueActivo ? tr('En curso') : tr('Ahora'),
    color: T.accentText,
    Icono: BookOpen
  }, {
    titulo: tr('Proyecto siguiente'),
    valor: proyectoSiguiente?.nombre || tr('Sin proyecto'),
    detalle: proyectoSiguiente ? tr('Próximo en timeline') : tr('Agrega un bloque al timeline'),
    color: T.accent2Text,
    Icono: BookOpen
  }]} />;
  const resumenAsignaturas = <PanelResumenEstudio T={T} C={C} compacto={compacto} temporizador={temporizador} asignaturasOrdenadas={asignaturasOrdenadas} asignaturaEnCursoId={asignaturaEnCursoId} elementos={[{
    tipo: 'masTiempo',
    titulo: tr('Más tiempo registrado'),
    valor: asignaturaMasAtencion?.nombre || tr('Sin datos'),
    detalle: asignaturaMasAtencion?.segundos ? tr('{0} estudiados', formatearAcumulado(asignaturaMasAtencion.segundos)) : tr('Sin tiempo registrado'),
    color: T.pinkText,
    Icono: Activity
  }, {
    tipo: 'menosTiempo',
    titulo: tr('Menos tiempo registrado'),
    valor: asignaturaMenosAtencion?.nombre || tr('Sin asignaturas'),
    detalle: asignaturaMenosAtencion?.segundos ? tr('{0} estudiados', formatearAcumulado(asignaturaMenosAtencion.segundos)) : tr('Sin sesiones aún'),
    color: T.muted,
    Icono: Activity
  }]} />;
  const mapaCalorInicio = <MapaCalorEstudio T={T} C={C} dias={diasMapa} anio={anioMapa} onCambiarAnio={anio => { direccionAnioMapa.current = Math.sign(anio - anioMapa) || 1; setAnioMapa(anio); }} compacto />;
  const graficaSemanal = <View style={{
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: T.line
  }}><Text style={{
      fontSize: 14,
      fontWeight: '700',
      color: T.text
    }}>{tr('Enfoque semanal')}</Text><Text style={{
      fontSize: 12,
      color: T.muted,
      marginTop: 3
    }}>{tr('Tiempo real registrado')}</Text><View style={{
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
            fontSize: 12,
            color: T.muted
          }}>{INICIALES_DIAS[i]}</Text></View>;
      })}</View></View>;
  const timelineAnual = <View style={[C.panel, {
    backgroundColor: 'transparent',
    borderRadius: 0,
    paddingVertical: 12,
    paddingHorizontal: compacto ? 4 : 8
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
        }}>{tr('Timeline ·') + ' '}{anioTimeline}</Text><Text style={{
          fontSize: 12,
          color: T.muted,
          marginTop: 3
        }}>{tr('Cada columna es un día del año')}</Text></View><View style={{
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center'
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Año anterior')} onPress={() => {
          direccionAnioTimeline.current = -1;
          setAnioTimeline(a => a - 1);
        }}><ChevronLeft size={16} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Año siguiente')} onPress={() => {
          direccionAnioTimeline.current = 1;
          setAnioTimeline(a => a + 1);
        }}><ChevronRight size={16} color={T.text} /></BotonNavegacion><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => agregarBloque()} style={[C.button, {
          paddingVertical: 9,
          paddingHorizontal: 10
        }]}><Plus size={14} color={T.onAccent} /><Text style={{
            color: T.onAccent,
            fontSize: 12,
            fontWeight: '700'
          }}>{tr('Bloque')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={agregarProyecto} style={[C.button, {
          paddingVertical: 9,
          paddingHorizontal: 10,
          backgroundColor: T.panel2
        }]}><Plus size={14} color={T.accent} /><Text style={{
            color: T.text,
            fontSize: 12,
            fontWeight: '700'
          }}>{tr('Proyecto')}</Text></Pressable></View></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
      {[
        ['activos', tr('En curso'), proyectos.filter(proyecto => proyecto.archivado !== true && proyecto.completado !== true).length],
        ['completados', tr('Completados'), proyectos.filter(proyecto => proyecto.archivado !== true && proyecto.completado === true).length],
        ['archivados', tr('Archivados'), proyectos.filter(proyecto => proyecto.archivado === true).length]
      ].map(([estado, titulo, cantidad]) => <Pressable key={estado} onPress={() => setEstadoProyectosTimeline(estado)} accessibilityRole="tab" accessibilityState={{ selected: estadoProyectosTimeline === estado }} style={{ ...estiloPestana(T, estadoProyectosTimeline === estado) }}><Text style={{ color: estadoProyectosTimeline === estado ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{cantidad}</Text></Pressable>)}
    </View>
 <ScrollView horizontal showsHorizontalScrollIndicator style={{
      marginBottom: 8
    }}><View style={{
        flexDirection: 'row',
        gap: 7
      }}>{proyectosTimeline.map(p => <View key={p.id} style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          borderRadius: 9,
          borderWidth: 1,
          borderColor: T.line,
          backgroundColor: T.panel2,
          paddingHorizontal: 8,
          paddingVertical: 6
        }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => {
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
              fontSize: 12,
              fontWeight: '700'
            }}>{p.nombre}</Text></Pressable>{p.archivado ? <Pressable hitSlop={6} accessibilityRole="button" accessibilityLabel={tr('Restaurar proyecto {0}', p.nombre)} title={tr('Restaurar proyecto')} onPress={() => archivarProyectoUniversidad(p, false)}><ArchiveRestore size={12} color={T.accent} /></Pressable> : <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} hitSlop={6} onPress={() => agregarBloque(p)} accessibilityLabel={tr('Agregar bloque a {0}', p.nombre)}><Plus size={12} color={T.muted} /></Pressable>}<Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} hitSlop={6} accessibilityLabel={tr('Eliminar proyecto {0}', p.nombre)} onPress={() => eliminarProyecto(p)}><Trash2 size={12} color={T.danger} /></Pressable></View>)}</View></ScrollView><ScrollView ref={referenciaTimeline} horizontal showsHorizontalScrollIndicator style={{
      flexGrow: 0
    }}><ContenidoDeslizable clave={anioTimeline} sentido={direccionAnioTimeline.current}><View onLayout={evento => setAnchoTimeline(evento.nativeEvent.layout.width)} style={{
          width: 68 + diasTimeline.length * 24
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
                  fontSize: 12,
                  color: T.muted,
                  position: 'absolute',
                  left: 2,
                  top: 0,
                  width: 38
                }}>{new Intl.DateTimeFormat(locale, {
                    month: 'short'
                  }).format(day)}</Text>}<Text style={{
                  fontSize: 12,
                  textAlign: 'center',
                  color: actual ? T.accentText : T.muted,
                  fontWeight: actual ? '800' : '500'
                }}>{day.getDate()}</Text></View>;
            })}</View>{proyectosTimeline.map((p, pi) => <View key={p.id} style={{
            height: 54,
            flexDirection: 'row',
            borderTopWidth: 1,
            borderColor: T.line
          }}><View style={{
              width: 44,
              justifyContent: 'center',
              paddingRight: 4
            }}><Text numberOfLines={1} style={{
                fontSize: 12,
                color: T.muted
              }}>{p.nombre}</Text></View><View style={{
              width: diasTimeline.length * 24,
              position: 'relative',
              backgroundColor: pi % 2 ? T.panel : T.bg + '33'
            }}>{diasTimeline.map(d => {
                const day = parseFecha(d.key);
                return <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={d.key} disabled={p.archivado === true} onPress={() => agregarBloque(p, d.key)} style={{
                  position: 'absolute',
                  left: diaDelAnio(d.key, anioTimeline) * 24,
                  width: 24,
                  height: '100%',
                  borderLeftWidth: day.getDate() === 1 ? 1 : 0,
                  borderColor: T.line + '99',
                  backgroundColor: fecha === d.key ? T.accent + '12' : 'transparent',
                  opacity: p.archivado === true ? 0.45 : 1
                }} />;
              })}{p.bloques.filter(b => String(b.fecha).startsWith(String(anioTimeline))).map(b => <BloqueTimelineArrastrable key={b.id} block={b} project={p} T={T} enabled={datos.arrastrarHabilitado} left={diaDelAnio(b.fecha, anioTimeline) * 24} width={Math.max(1, Number(b.dias) || 1) * 24} onPress={() => abrirDetalleBloque(b, p)} onMove={delta => actualizarBloque(b.id, x => moverBloquePorDias(x, delta))} onResize={delta => actualizarBloque(b.id, x => alargarBloquePorDias(x, delta))} />)}</View></View>)}</View></ContenidoDeslizable></ScrollView><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8
    }}><Text style={{
        fontSize: 12,
        color: T.muted
      }}>{tr('Ene')}</Text><Text style={{
        fontSize: 12,
        color: T.muted
      }}>{tr('Jun')}</Text><Text style={{
        fontSize: 12,
        color: T.muted
      }}>{tr('Dic')}</Text></View><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 7
    }}><Text style={{ fontSize: 12, color: T.muted }}>{tr('Configura el arrastre desde Configuración.')}</Text><Text style={{
        fontSize: 12,
        color: T.muted,
        flex: 1
      }}>{tr('Toca un día vacío para crear un bloque. Los números muestran cada día.')}</Text></View></View>;
  const crearNotaEnAsignatura = idAsignatura => {
    if (!idAsignatura) {
      setAviso(tr('Agrega una asignatura para crear apuntes.'));
      return;
    }
    setPaginaActiva(pagina => pagina === 'apuntes' ? pagina : 'universidad');
    setAsignaturaAbierta({ asignaturaId: idAsignatura, notaId: null, carpetaId: null });
    setNotaPendienteAsignatura(idAsignatura);
  };
  const abrirEstudioActivo = async asignaturaId => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.openStudyWindow) { setAviso(tr('Estudio activo en ventana independiente está disponible en Study On para escritorio.')); return; }
    try {
      const actual = datosActualesRef.current;
      const deck = (actual.mazosEstudio || []).find(item => item.id === asignaturaId);
      const tipoFuente = (actual.proyectos || []).some(item => item.id === asignaturaId) ? 'proyecto' : (actual.semestres || []).some(semestre => (semestre.asignaturas || []).some(item => item.id === asignaturaId)) ? 'asignatura' : null;
      const mazoVinculado = tipoFuente ? (actual.mazosEstudio || []).find(item => item.vinculoTipo === tipoFuente && item.vinculoId === asignaturaId) : null;
      const materia = tipoFuente === 'asignatura' ? (actual.semestres || []).flatMap(semestre => semestre.asignaturas || []).find(item => item.id === asignaturaId) : null;
      const proyecto = tipoFuente === 'proyecto' ? (actual.proyectos || []).find(item => item.id === asignaturaId) : null;
      await api.openStudyWindow({
        asignaturaId: deck?.id || mazoVinculado?.id || null,
        crearMazoVinculo: null,
        tema: actual.tema,
        estiloControles: actual.estiloControles,
        tipografia: actual.tipografia,
        escalaTexto: actual.escalaTexto,
        reducirMovimiento: actual.reducirMovimiento,
        asignaturas: asignaturasEstudio,
        materias: fuentesMazos.materias,
        proyectos: fuentesMazos.proyectos,
        preguntas: actual.preguntasEstudio || [],
        historialRepasos: actual.historialRepasosEstudio || []
      });
    } catch (error) { console.error('No se pudo abrir Estudio activo.', error?.name || 'Error'); setAviso(tr('No se pudo abrir Estudio activo. Cierra otras ventanas de Study On y vuelve a intentarlo.')); }
  };
  const abrirMazoProyecto = async proyecto => abrirEstudioActivo(proyecto.id);
  const abrirNotaProyecto = async (proyecto, notaId) => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.openProjectNotesWindow) { setAviso(tr('Los apuntes de proyecto en ventana independiente están disponibles en Study On para escritorio.')); return; }
    try {
      const actual = datosActualesRef.current;
      await api.openProjectNotesWindow({ proyecto, notaId, tema: actual.tema, estiloControles: actual.estiloControles, tipografia: actual.tipografia, escalaTexto: actual.escalaTexto, reducirMovimiento: actual.reducirMovimiento });
      setContextoVentanaNotasProyecto({ proyectoId: proyecto.id, notaId });
    } catch (error) {
      console.error('No se pudo abrir el apunte del proyecto.', error?.name || 'Error');
      setAviso(tr('No se pudo abrir el apunte del proyecto. Comprueba que Study On siga abierto e inténtalo de nuevo.'));
    }
  };
  const panelSemestres = <PanelSemestres semestres={semestres} mazosEstudio={datos.mazosEstudio || []} activoId={semestreActual?.id} ancho="100%" T={T} C={C} onSeleccionar={seleccionarSemestre} onCrear={crearSemestre} onEliminarSemestre={eliminarSemestre} onAgregarAsignatura={agregarAsignatura} onRenombrarAsignatura={renombrarAsignatura} onEliminarAsignatura={eliminarAsignatura} onAlternarAsignatura={alternarAsignaturaCompletada} onAgregarCalificacion={agregarCalificacion} onEditarCalificacion={editarCalificacion} onEliminarCalificacion={eliminarCalificacion} onAbrirEstudioActivo={abrirEstudioActivo} onAbrirAsignatura={idAsignatura => setAsignaturaAbierta({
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
      setAviso(tr('La sesión necesita una fecha válida (AAAA-MM-DD).'));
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
  const panelSesiones = revisionDetallada ? <View style={{
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: T.line
  }}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}><View><Text style={{
          color: T.text,
          fontSize: 13,
          fontWeight: '800'
        }}>{tr('Sesiones registradas')}</Text><Text style={{
          color: T.muted,
          fontSize: 12
        }}>{registros.length}{' ' + tr('sesiones · agrupadas por semana; doble clic en duración o fecha para editar')}</Text></View><History size={15} color={T.accent} /></View><ScrollView style={{
      height: 220,
      marginTop: 7
    }} nestedScrollEnabled>{sesionesPorSemana.map(grupo => <View key={grupo.inicio} style={{ marginBottom: 7 }}><View style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 5,
        borderTopWidth: 1,
        borderColor: T.line
      }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Semana del') + ' '}{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(grupo.lunes)} · {grupo.registros.length}{' ' + tr('sesiones')}</Text><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{formatearAcumulado(grupo.segundos)}</Text></View>{grupo.registros.map(registro => <View key={registro.id} style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 7,
        rowGap: 6,
        borderTopWidth: 1,
        borderColor: T.line,
        paddingVertical: 8
      }}><View style={{ width: 190, flexShrink: 0 }}>{registro.fechaOriginalInvalida && <Text numberOfLines={2} style={{ color: T.orangeText, fontSize: 12 }}>{tr('Original inválida:') + ' '}{registro.fechaOriginalInvalida}</Text>}<CampoFecha value={registro.fecha || ''} onChange={valor => guardarFechaRegistro(registro, valor)} T={T} compact style={{ color: T.muted, fontSize: 12, padding: 4, backgroundColor: T.panel2, borderRadius: 5 }} /></View><View style={{ flex: 1, minWidth: 160, gap: 2 }}><Text style={{
          color: T.text,
          fontSize: 12
        }} numberOfLines={1}>{proyectosPorId.get(registro.proyectoId)?.nombre || tareasPorId.get(registro.tareaId)?.texto || tr('Sesión de estudio')}</Text><Pressable dataSet={{ studySessionSubjectButton: true }} onPress={() => setRegistroAsignaturaAbierta(actual => actual === registro.id ? null : registro.id)} accessibilityRole="button" accessibilityLabel={tr('Cambiar asignatura de esta sesión')} style={{ alignSelf: 'flex-start', paddingVertical: 2 }}><Text style={{ color: T.accentText, fontSize: 12 }}>{asignaturaRegistro(registro)?.nombre || tr('Sin asignatura')}{' ' + tr('· cambiar')}</Text></Pressable>{registroAsignaturaAbierta === registro.id && <ScrollView horizontal showsHorizontalScrollIndicator style={{ maxWidth: 200 }}><View style={{ flexDirection: 'row', gap: 4, paddingVertical: 2 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => asignarMateriaRegistro(registro, null)} style={{ paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin asignatura')}</Text></Pressable>{asignaturasParaRegistros.map(asignatura => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={asignatura.id} onPress={() => asignarMateriaRegistro(registro, asignatura.id)} style={{ paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{asignatura.nombre} · {asignatura.semestreNombre}</Text></Pressable>)}</View></ScrollView>}</View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0 }}><TextInput key={`${registro.id}-${registro.segundos}`} defaultValue={String(Math.max(1, Math.round((registro.segundos || (registro.minutos || 0) * 60) / 60)))} keyboardType="number-pad" onSubmitEditing={e => actualizarRegistro(registro.id, {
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
          fontSize: 12,
          padding: 4,
          backgroundColor: T.panel2,
          borderRadius: 5
        }} /><Text style={{
          color: T.muted,
          fontSize: 12
      }}>{tr('min')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => eliminarRegistro(registro.id)} accessibilityLabel={tr('Eliminar sesión registrada')} style={{
          padding: 4
        }}><Trash2 size={12} color={T.danger} /></Pressable></View></View>)}</View>)}</ScrollView></View> : null;

  const panelTareas = <View style={{ flex: 1, minHeight: 0, paddingVertical: 8 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2, paddingBottom: 9, borderBottomWidth: 1, borderColor: T.line }}>
      <View><Text style={{ fontSize: 14, fontWeight: '700', color: T.text }}>{tr('Tareas ·') + ' '}{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(dia)}</Text><Text style={{ fontSize: 12, color: T.muted, marginTop: 3 }}>{tareasDia.filter(t => t.hecha).length}/{tareasDia.length}{' ' + tr('completadas')}</Text></View>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setEdicion({ texto: '', minutos: 25, asignaturaId: null, fecha: fechaKey(dia) }); setModal('tarea'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}><Plus size={15} color={T.accent} /><Text style={{ fontSize: 12, color: T.accentText, fontWeight: '700' }}>{tr('Nueva')}</Text></Pressable>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} nestedScrollEnabled showsVerticalScrollIndicator>
      {tareasDia.map((tarea, indice) => <View key={tarea.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: T.line }}>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => alternarTarea(tarea)} style={{ width: 18, height: 18, borderRadius: 6, borderWidth: 1, borderColor: tarea.hecha ? T.accent : T.line, backgroundColor: tarea.hecha ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{tarea.hecha && <Check size={12} color={T.onAccent} />}</Pressable>
        <Text numberOfLines={2} style={{ flex: 1, color: tarea.hecha ? T.muted : T.text, fontSize: 12, textDecorationLine: tarea.hecha ? 'line-through' : 'none' }}>{tarea.texto}</Text>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => iniciarTemporizadorConAudio({ tareaId: tarea.id, asignaturaId: tarea.asignaturaId }, 'countdown', tarea.minutos)}><Timer size={14} color={T.accent} /></Pressable>
        <Text style={{ color: T.muted, fontSize: 12 }}>{tarea.minutos}m</Text>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setEdicion({ ...tarea }); setModal('editarTarea'); }}><Pencil size={13} color={T.muted} /></Pressable>
        <Pressable onPress={() => eliminarTarea(tarea)} accessibilityRole="button" accessibilityLabel={tr('Eliminar tarea {0}', tarea.texto)}><X size={13} color={T.muted} /></Pressable>
      </View>)}
      {!tareasDia.length && <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 8 }}>{tr('Sin tareas para este día.')}</Text>}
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
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderBottomWidth: 1,
    borderColor: T.line,
    padding: 12
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
      paddingBottom: 9,
      borderBottomWidth: 1,
      borderColor: T.line
    }}><Text style={{
        fontSize: 14,
        fontWeight: '700',
        color: T.text
      }}>{tituloMes(mesCalendario)}</Text><View style={{
        flexDirection: 'row',
        gap: 10
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Mes anterior')} onPress={() => {
          direccionMes.current = -1;
          const d = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() - 1, 1);
          setMesCalendario(d);
        }}><ChevronLeft size={17} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Mes siguiente')} onPress={() => {
          direccionMes.current = 1;
          const d = new Date(mesCalendario.getFullYear(), mesCalendario.getMonth() + 1, 1);
          setMesCalendario(d);
        }}><ChevronRight size={17} color={T.text} /></BotonNavegacion></View></View><View style={{
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 5
    }}>{INICIALES_DIAS.map((d, i) => <Text key={i} style={{
        width: '14.285%',
        textAlign: 'center',
        color: T.muted,
        fontSize: 12,
        fontWeight: '700'
      }}>{d}</Text>)}</View><ContenidoDeslizable clave={`${mesCalendario.getFullYear()}-${mesCalendario.getMonth()}`} sentido={direccionMes.current}><CuadriculaCalendario compacto dia={mesCalendario} selectedDate={dia} T={T} datos={datos} festivos={obtenerFestivosColombia(mesCalendario.getFullYear())} evaluaciones={datos.evaluaciones || []} onSelect={d => {
        setDia(d);
      }} /></ContenidoDeslizable><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 7, marginTop: 6 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: T.danger }} /><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Festivos de Colombia')}</Text></View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: T.orange }} /><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Evaluaciones')}</Text></View></View></View>;
  // Preparación de la semana, de lunes a domingo.
  const semanaInicio = new Date(semanaVisible);
  const diasSemana = Array.from({
    length: 7
  }, (_, i) => {
    const d = new Date(semanaInicio);
    d.setDate(d.getDate() + i);
    return d;
  });
  // La madrugada queda plegada salvo que se pida o haya un evento en ella.
  const primerHoraConEvento = Math.min(6, ...(datos.eventosSemana || []).filter(e => e.horaInicio && diasSemana.some(d => fechaKey(d) === e.fecha)).map(e => Number(String(e.horaInicio).split(':')[0]) || 0));
  const horaInicial = verMadrugada ? 0 : primerHoraConEvento;
  const horasDia = Array.from({
    length: 24 - horaInicial
  }, (_, i) => i + horaInicial);
  const festivosSemana = new Map([...new Set(diasSemana.map(diaSemana => diaSemana.getFullYear()))].flatMap(anio => obtenerFestivosColombia(anio)).map(festivo => [festivo.fecha, festivo.nombre]));
  const alturaHora = Math.max(16, Math.min(compacto ? 28 : 34, (Dimensions.get('window').height - 250) / horasDia.length));
  const anchoColumnaSemana = Math.max(1, (anchoVistaSemanal - (compacto ? 38 : 46)) / 7);
  const anchoGutterSemana = compacto ? 38 : 46;
  // Vista semanal independiente de los bloques del timeline anual.
  const vistaSemanalCuadricula = <View style={[C.panel, {
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderBottomWidth: 1,
    borderColor: T.line,
    padding: 12
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
      paddingBottom: 9,
      borderBottomWidth: 1,
      borderColor: T.line
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '800',
          color: T.text
        }}>{tr('Vista semanal')}</Text><Text style={{
          fontSize: 12,
          color: T.muted,
          marginTop: 3
        }}>{new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            month: 'short'
          }).format(diasSemana[0])} — {new Intl.DateTimeFormat(locale, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          }).format(diasSemana[6])}</Text></View><View style={{
        flexDirection: 'row',
        gap: 12
        }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Semana anterior')} onPress={() => moverSemana(-7)}><ChevronLeft size={18} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Semana siguiente')} onPress={() => moverSemana(7)}><ChevronRight size={18} color={T.text} /></BotonNavegacion></View></View><ContenidoDeslizable clave={fechaKey(semanaInicio)} sentido={direccionSemana.current} style={{ width: '100%' }}><View style={{ width: '100%' }} onLayout={evento => setAnchoVistaSemanal(evento.nativeEvent.layout.width)}><View style={{
            flexDirection: 'row',
            width: '100%'
          }}><View style={{ width: anchoGutterSemana, flexShrink: 0 }} />{diasSemana.map((d, i) => {
              const key = fechaKey(d);
              return <Pressable key={key} dataSet={{ studyCalendarCell: true }} onPress={() => setFechaSemanaSeleccionada(key)} style={{
                flex: 1,
                minWidth: 0,
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 2,
                borderColor: fechaSemanaSeleccionada === key ? T.accent : T.line
              }}><Text style={{
                  fontSize: 12,
                  color: fechaSemanaSeleccionada === key ? T.accentText : T.muted,
                  fontWeight: '700'
                }}>{[tr('Lun'), tr('Mar'), tr('Mié'), tr('Jue'), tr('Vie'), tr('Sáb'), tr('Dom')][i]}</Text><Text style={{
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
                }}>{list.map(e => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={e.id} onPress={() => {
                    setEdicion({
                      ...e
                    });
                    setModal('eventoSemana');
                  }} style={{
                    paddingVertical: 4,
                    paddingHorizontal: 6,
                    borderLeftWidth: 2,
                    borderLeftColor: e.color || T.accent
                  }}><Text numberOfLines={1} style={{
                      fontSize: 12,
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
                  fontSize: 12,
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
              }}>{horasDia.map(h => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={h} onPress={() => agregarEventoSemanal(key, h)} style={{
                  height: alturaHora,
                  borderTopWidth: 1,
                  borderColor: T.line + '99'
                }} />)}{eventos.map(e => {
                  const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
                  const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
                  const top = (sh + sm / 60 - horaInicial) * alturaHora;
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
      fontSize: 12,
      color: T.muted,
      marginTop: 8
    }}>{tr('Eventos semanales independientes del timeline. Pulsa una franja para agregar uno.')}</Text>
    {primerHoraConEvento > 0 && <Pressable onPress={() => setVerMadrugada(valor => !valor)} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: 6 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{verMadrugada ? tr('Ocultar la madrugada') : tr('Ver desde las 00:00')}</Text></Pressable>}</View>;

  const altoAgendaSemanal = Math.min(660, Math.max(450, Dimensions.get('window').height - 185));
  const vistaSemanalAgenda = <View style={[C.panel, { backgroundColor: 'transparent', borderRadius: 0, borderBottomWidth: 1, borderColor: T.line, padding: 12, gap: 6, height: altoAgendaSemanal }]}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8, borderBottomWidth: 1, borderColor: T.line }}>
      <View><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Agenda semanal')}</Text></View>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <BotonNavegacion sentido={-1} T={T} accessibilityLabel={tr('Semana anterior')} onPress={() => moverSemana(-7)}><ChevronLeft size={16} color={T.text} /></BotonNavegacion>
        <BotonNavegacion sentido={1} T={T} accessibilityLabel={tr('Semana siguiente')} onPress={() => moverSemana(7)}><ChevronRight size={16} color={T.text} /></BotonNavegacion>
      </View>
    </View>
    <View style={{ flex: 1, minHeight: 0, gap: 4 }}>{diasSemana.map(diaSemana => {
      const claveDia = fechaKey(diaSemana);
      const eventosDia = (datos.eventosSemana || []).filter(evento => evento.fecha === claveDia).sort((a, b) => (a.horaInicio || '').localeCompare(b.horaInicio || ''));
      const festivo = festivosSemana.get(claveDia);
      return <View key={claveDia} style={{ flex: 1, minHeight: 0, paddingHorizontal: 4, paddingVertical: 3, borderBottomWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: compacto ? 116 : 152 }}>
          <Text numberOfLines={1} style={{ color: festivo ? T.dangerText : T.text, fontSize: 12, fontWeight: '800' }}>{new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(diaSemana)}{festivo ? ` · ${festivo}` : ''}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 4, overflow: 'hidden' }}>{eventosDia.slice(0, 2).map(evento => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} key={evento.id} onPress={() => { setEdicion({ ...evento }); setModal('eventoSemana'); }} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, borderLeftWidth: 2, borderLeftColor: evento.color || T.accent }}>
          <Text numberOfLines={1} style={{ color: evento.color || T.accentText, fontSize: 12, fontWeight: '700' }}>{evento.horaInicio || tr('Todo el día')}</Text><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{evento.titulo}</Text>
        </Pressable>)}{eventosDia.length > 2 && <Text style={{ alignSelf: 'center', color: T.muted, fontSize: 12 }}>+{eventosDia.length - 2}</Text>}{!eventosDia.length && !festivo && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin eventos')}</Text>}</View>
        <Pressable onPress={() => agregarEventoSemanal(claveDia, 9)} accessibilityRole="button" accessibilityLabel={tr('Agregar evento el {0}', claveDia)} style={{ width: 25, height: 25, alignItems: 'center', justifyContent: 'center' }}><Plus size={14} color={T.accent} /></Pressable>
      </View>;
    })}</View>
  </View>;
  const vistaSemanal = <View style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {[['cuadricula', tr('Cuadrícula')], ['agenda', tr('Agenda')]].map(([modo, titulo]) => <Pressable key={modo} onPress={() => setVistaSemanaCompacta(modo)} accessibilityRole="button" accessibilityState={{ selected: vistaSemanaCompacta === modo }} style={{ paddingHorizontal: 9, paddingVertical: 7, borderBottomWidth: 2, borderColor: vistaSemanaCompacta === modo ? T.accent : 'transparent' }}><Text style={{ color: vistaSemanaCompacta === modo ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}
    </View>
    <ContenidoDeslizable clave={vistaSemanaCompacta} style={{ width: '100%' }}>{vistaSemanaCompacta === 'agenda' ? vistaSemanalAgenda : vistaSemanalCuadricula}</ContenidoDeslizable>
  </View>;
  const abrirVentanaConfiguracion = () => {
    if (typeof window === 'undefined' || !window.electronAPI?.openSettingsWindow) {
      setAviso(tr('La ventana de Configuración requiere Study On para escritorio.'));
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
      datos: { tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles, escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador, playlistMusicaInicial: datos.playlistMusicaInicial, volumenMusicaInicial: datos.volumenMusicaInicial, repetirMusica: datos.repetirMusica, aleatorioMusica: datos.aleatorioMusica, pausarMusicaAlTerminarTemporizador: datos.pausarMusicaAlTerminarTemporizador, mostrarAppAlVencerTemporizador: datos.mostrarAppAlVencerTemporizador, reducirMovimiento: datos.reducirMovimiento, arrastrarHabilitado: datos.arrastrarHabilitado, metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, sincronizacionGithub: datos.sincronizacionGithub },
      github: { estado: estadoSeguroGithub, mensaje: mensajeGithub, sincronizando: sincronizandoGithub, conflicto: conflictoGithub }
    }).catch(error => { console.error('No se pudo abrir Configuración.', error?.name || 'Error'); setAviso(tr('No se pudo abrir Configuración. Vuelve a intentarlo.')); });
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.electronAPI?.updateSettingsContext) return undefined;
    const estado = { disponible: estadoGithub?.disponible === true, conectado: estadoGithub?.conectado === true, almacenamientoSeguro: estadoGithub?.almacenamientoSeguro === true, branch: estadoGithub?.branch || 'main', ultimaSincronizacion: estadoGithub?.ultimaSincronizacion || null };
    void window.electronAPI.updateSettingsContext({ datos: { tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles, escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador, playlistMusicaInicial: datos.playlistMusicaInicial, volumenMusicaInicial: datos.volumenMusicaInicial, repetirMusica: datos.repetirMusica, aleatorioMusica: datos.aleatorioMusica, pausarMusicaAlTerminarTemporizador: datos.pausarMusicaAlTerminarTemporizador, mostrarAppAlVencerTemporizador: datos.mostrarAppAlVencerTemporizador, reducirMovimiento: datos.reducirMovimiento, arrastrarHabilitado: datos.arrastrarHabilitado, metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, sincronizacionGithub: datos.sincronizacionGithub }, github: { estado, mensaje: mensajeGithub, sincronizando: sincronizandoGithub, conflicto: conflictoGithub } }).catch(error => {
      console.error('No se pudo actualizar el contexto de Configuración.', error?.name || 'Error');
      setAviso(tr('No se pudieron actualizar las preferencias en su ventana. Ciérrala y vuelve a abrir Configuración.'));
    });
  }, [datos.tema, datos.tipografia, datos.estiloControles, datos.escalaTexto, datos.paginaInicial, datos.tonoTemporizador, datos.volumenTemporizador, datos.playlistMusicaInicial, datos.volumenMusicaInicial, datos.repetirMusica, datos.aleatorioMusica, datos.pausarMusicaAlTerminarTemporizador, datos.mostrarAppAlVencerTemporizador, datos.reducirMovimiento, datos.arrastrarHabilitado, datos.metaSemanalMinutos, datos.preferenciasMetricas, datos.sincronizacionGithub, estadoGithub, mensajeGithub, sincronizandoGithub, conflictoGithub]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.electronAPI?.onSettingsAction) return undefined;
    return window.electronAPI.onSettingsAction(async accion => {
      const respuestaConfiguracion = { solicitudId: accion.solicitudId, ok: true };
      try {
        if (accion.tipo === 'preferencia') await persistirCambioConfirmado(prev => ({ ...prev, [accion.campo]: accion.valor }));
        else if (accion.tipo === 'token') setTokenGithub(accion.valor);
        else if (accion.tipo === 'conectar') { if (await conectarGithub(accion.token) === false) throw new Error(tr('Falló la conexión con GitHub.')); }
        else if (accion.tipo === 'desconectarConfirmado') { if (await desconectarGithubReal() === false) throw new Error(tr('Falló la desconexión de GitHub.')); }
        else if (accion.tipo === 'subir') { if (await sincronizarGithubAhora(false) === false) throw new Error(tr('Falló la sincronización de GitHub.')); }
        else if (accion.tipo === 'restaurarConfirmado') { if (await descargarGithub(false) === false) throw new Error(tr('Falló la restauración desde GitHub.')); }
        else if (accion.tipo === 'reemplazarConfirmado') { if (await reemplazarCopiaGithub(false) === false) throw new Error(tr('Falló el reemplazo del respaldo remoto.')); }
        else if (accion.tipo === 'exportar') {
          const resultado = await exportarRespaldoLocal(accion.clave);
          if (resultado?.cancelada) respuestaConfiguracion.cancelada = true;
          if (resultado?.exportado === false) {
            respuestaConfiguracion.error = resultado.mensaje;
            throw new Error(tr('Falló la exportación del respaldo.'));
          }
        }
        else if (accion.tipo === 'importarConfirmado') await aplicarDatosRespaldo(importarRespaldo(accion.contenido));
        else if (accion.tipo === 'restablecerConfirmado') await persistirCambioConfirmado(actual => ({ ...actual, tema: inicial.tema, tipografia: inicial.tipografia, estiloControles: inicial.estiloControles, escalaTexto: inicial.escalaTexto, paginaInicial: inicial.paginaInicial, tonoTemporizador: inicial.tonoTemporizador, volumenTemporizador: inicial.volumenTemporizador, playlistMusicaInicial: inicial.playlistMusicaInicial, volumenMusicaInicial: inicial.volumenMusicaInicial, repetirMusica: inicial.repetirMusica, aleatorioMusica: inicial.aleatorioMusica, pausarMusicaAlTerminarTemporizador: inicial.pausarMusicaAlTerminarTemporizador, mostrarAppAlVencerTemporizador: inicial.mostrarAppAlVencerTemporizador, reducirMovimiento: inicial.reducirMovimiento, arrastrarHabilitado: inicial.arrastrarHabilitado, metaSemanalMinutos: inicial.metaSemanalMinutos, preferenciasMetricas: inicial.preferenciasMetricas, sincronizacionGithub: inicial.sincronizacionGithub }));
      } catch (error) {
        console.error('Falló una acción solicitada desde Configuración.', error?.name || 'Error');
        respuestaConfiguracion.ok = false;
        respuestaConfiguracion.error ||= accion.tipo === 'importarConfirmado'
          ? mensajeErrorImportacionRespaldo(error)
          : tr('No se pudo completar la acción. Comprueba los datos y vuelve a intentarlo.');
        setEstadoGuardado(tr('No se pudo completar la acción de Configuración.'));
        if (accion.tipo === 'preferencia' || accion.tipo === 'restablecerConfirmado') setAviso(mensajePersistencia(error?.code));
      } finally {
        if (respuestaConfiguracion.solicitudId) {
          try { await window.electronAPI.replySettingsAction(respuestaConfiguracion); }
          catch (error) {
            console.error('No se pudo devolver el resultado a Configuración.', error?.name || 'Error');
            setAviso(tr('No se pudo comunicar el resultado a Configuración. Comprueba el estado antes de repetir la acción.'));
          }
        }
      }
    });
  }, [datos, estadoGithub, tokenGithub, conectarGithub, sincronizarGithubAhora, descargarGithub, reemplazarCopiaGithub, exportarRespaldoLocal, persistirCambioConfirmado]);
  const guardarPreguntaRepaso = async valores => {
    const nueva = crearPreguntaEstudio(valores, fechaKey(new Date()));
    await persistirCambioConfirmado(prev => {
      const actuales = prev.preguntasEstudio || [];
      if (actuales.length >= LIMITE_PREGUNTAS_ESTUDIO) throw new Error(tr('Has alcanzado el límite de {0} preguntas.', LIMITE_PREGUNTAS_ESTUDIO));
      return { ...prev, preguntasEstudio: [...actuales, nueva] };
    });
  };
  // Solo se recuerda la última calificación, mientras la app siga abierta.
  const ultimaCalificacionRef = useRef(null);
  const calificarPreguntaRepaso = async (preguntaId, resultado) => {
    let ultima = null;
    await persistirCambioConfirmado(prev => {
      const tarjeta = (prev.preguntasEstudio || []).find(pregunta => pregunta.id === preguntaId);
      if (!tarjeta) throw new Error(tr('La tarjeta ya no está disponible; actualiza el mazo antes de continuar.'));
      const hoy = fechaKey(new Date());
      const evento = crearEventoRepaso(tarjeta, resultado, hoy);
      const calificada = calificarPregunta(tarjeta, resultado, hoy);
      ultima = { preguntaId, antes: tarjeta, despues: calificada, eventoId: evento.id };
      return {
        ...prev,
        historialRepasosEstudio: [...(prev.historialRepasosEstudio || []), evento].slice(-LIMITE_HISTORIAL_REPASOS),
        preguntasEstudio: (prev.preguntasEstudio || []).map(pregunta => pregunta.id === preguntaId ? calificada : pregunta)
      };
    });
    ultimaCalificacionRef.current = ultima;
  };
  const deshacerCalificacionRepaso = async preguntaId => {
    await persistirCambioConfirmado(prev => deshacerCalificacion(prev, ultimaCalificacionRef.current, preguntaId));
    ultimaCalificacionRef.current = null;
  };
  const editarPreguntaRepaso = async (preguntaId, valores) => persistirCambioConfirmado(prev => {
    const actual = (prev.preguntasEstudio || []).find(pregunta => pregunta.id === preguntaId);
    if (!actual) throw new Error(tr('La tarjeta ya no está disponible; actualiza el mazo antes de guardar.'));
    const actualizada = actualizarPreguntaEstudio(actual, valores);
    return { ...prev, preguntasEstudio: (prev.preguntasEstudio || []).map(pregunta => pregunta.id === preguntaId ? actualizada : pregunta) };
  });
  const eliminarPreguntaRepaso = async preguntaId => persistirCambioConfirmado(prev => {
    if (!(prev.preguntasEstudio || []).some(pregunta => pregunta.id === preguntaId)) throw new Error(tr('La tarjeta ya no está disponible; actualiza el mazo.'));
    return { ...prev, preguntasEstudio: (prev.preguntasEstudio || []).filter(pregunta => pregunta.id !== preguntaId) };
  });
  useEffect(() => {
    if (cargando || !cargaSegura || typeof window === 'undefined' || !window.electronAPI?.updateStudyContext) return;
    window.electronAPI.updateStudyContext({ asignaturas: asignaturasEstudio, materias: fuentesMazos.materias, proyectos: fuentesMazos.proyectos, preguntas: datos.preguntasEstudio || [], historialRepasos: datos.historialRepasosEstudio || [], tema: datos.tema, estiloControles: datos.estiloControles, tipografia: datos.tipografia, escalaTexto: datos.escalaTexto, reducirMovimiento: datos.reducirMovimiento })
      .then(() => { errorContextoEstudioMostradoRef.current = false; })
      .catch(error => {
        console.error('No se pudo actualizar la ventana de Estudio activo.', error?.name || 'Error');
        if (!errorContextoEstudioMostradoRef.current) setAviso(tr('No se pudo actualizar Estudio activo. Tus cambios siguen en la ventana principal; cierra y vuelve a abrir el mazo para sincronizarlo.'));
        errorContextoEstudioMostradoRef.current = true;
      });
  }, [datos, cargando, cargaSegura, asignaturasEstudio, fuentesMazos]);
  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!contextoVentanaNotasProyecto || !cargaSegura || !api?.updateProjectNotesContext) return;
    const proyecto = (datos.proyectos || []).find(item => item.id === contextoVentanaNotasProyecto.proyectoId);
    if (!proyecto) {
      api.closeProjectNotesWindow?.().catch(error => console.warn('La ventana de apuntes del proyecto ya estaba cerrada.', error?.name || 'Error'));
      setContextoVentanaNotasProyecto(null);
      return;
    }
    api.updateProjectNotesContext({ proyecto, notaId: contextoVentanaNotasProyecto.notaId, tema: datos.tema, estiloControles: datos.estiloControles, tipografia: datos.tipografia, escalaTexto: datos.escalaTexto, reducirMovimiento: datos.reducirMovimiento })
      .catch(error => console.warn('No se pudo sincronizar el contexto de apuntes del proyecto.', error?.name || 'Error'));
  }, [datos, cargaSegura, contextoVentanaNotasProyecto]);
  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.onProjectNoteColorChange && !api?.onProjectNoteSelected && !api?.onProjectNotesClosed) return undefined;
    const quitarColor = api.onProjectNoteColorChange?.(({ proyectoId, notaId, colorHoja }) => {
      const proyecto = (datosActualesRef.current.proyectos || []).find(item => item.id === proyectoId);
      if (!proyecto || !(proyecto.notas || []).some(nota => nota.id === notaId)) return;
      setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(item => item.id === proyectoId ? { ...item, actualizadoEn: Date.now(), notas: (item.notas || []).map(nota => nota.id === notaId ? { ...nota, colorHoja, actualizadoEn: Date.now() } : nota) } : item) }));
    });
    const quitarSeleccion = api.onProjectNoteSelected?.(({ proyectoId, notaId }) => setContextoVentanaNotasProyecto(actual => actual?.proyectoId === proyectoId ? { ...actual, notaId } : actual));
    const quitarCierre = api.onProjectNotesClosed?.(() => setContextoVentanaNotasProyecto(null));
    return () => { quitarColor?.(); quitarSeleccion?.(); quitarCierre?.(); };
  }, []);
  useEffect(() => {
    const api = typeof window !== 'undefined' ? window.electronAPI : null;
    if (!api?.onStudyAction) return undefined;
    return api.onStudyAction(async accion => {
      let confirmacionAccion = { solicitudId: accion.solicitudId, ok: true };
      try {
        if (accion.tipo === 'crear-mazo') {
          const mazo = accion.mazo;
          await persistirCambioConfirmado(actual => {
            const materiaExiste = mazo.vinculoTipo === 'asignatura' && (actual.semestres || []).some(semestre => (semestre.asignaturas || []).some(item => item.id === mazo.vinculoId));
            const proyectoExiste = mazo.vinculoTipo === 'proyecto' && (actual.proyectos || []).some(item => item.id === mazo.vinculoId);
            if (mazo.vinculoTipo === 'asignatura' && !materiaExiste || mazo.vinculoTipo === 'proyecto' && !proyectoExiste) throw new Error('El vínculo elegido ya no existe.');
            if ((actual.mazosEstudio || []).some(item => item.id === mazo.id)) throw new Error(tr('El mazo ya existe.'));
            return { ...actual, mazosEstudio: [...(actual.mazosEstudio || []), mazo] };
          });
        } else if (accion.tipo === 'crear' || accion.tipo === 'editar') {
          const asignatura = asignaturasEstudio.find(item => item.id === accion.asignaturaId);
          if (!asignatura) throw new Error(tr('El mazo ya no existe. Elige un mazo disponible para guardar la tarjeta.'));
          const nota = (asignatura.notas || []).find(item => item.id === accion.notaId) || null;
          if (accion.notaId && !nota) throw new Error(tr('La nota ya no pertenece a esta asignatura. Revisa el vínculo antes de guardar.'));
          const valores = { asignatura, nota, tema: accion.tema, pista: accion.pista, tipoEjercicio: accion.tipoEjercicio, pregunta: accion.pregunta, respuesta: accion.respuesta, imagenesPregunta: accion.imagenesPregunta || [], imagenesRespuesta: accion.imagenesRespuesta || [], oclusionesPregunta: accion.oclusionesPregunta || [] };
          if (accion.tipo === 'crear') await guardarPreguntaRepaso(valores);
          else await editarPreguntaRepaso(accion.preguntaId, valores);
        } else if (accion.tipo === 'calificar') await calificarPreguntaRepaso(accion.preguntaId, accion.resultado);
        else if (accion.tipo === 'deshacer') await deshacerCalificacionRepaso(accion.preguntaId);
        else if (accion.tipo === 'eliminar') await eliminarPreguntaRepaso(accion.preguntaId);
        else if (accion.tipo === 'importar') {
          const asignatura = asignaturasEstudio.find(item => item.id === accion.asignaturaId);
          if (!asignatura) throw new Error(tr('El mazo ya no existe. Actualiza la vista previa.'));
          await persistirCambioConfirmado(prev => {
            const tarjetasActuales = [...(prev.preguntasEstudio || [])];
            const nuevas = [];
            for (const operacion of accion.operaciones) {
              const nota = operacion.notaId ? (asignatura.notas || []).find(item => item.id === operacion.notaId) : null;
              if (operacion.notaId && !nota) throw new Error(tr('Una nota importada ya no pertenece a esta asignatura.'));
              const valores = { asignatura, nota, tema: operacion.tema, pista: operacion.pista, tipoEjercicio: operacion.tipoEjercicio, pregunta: operacion.pregunta, respuesta: operacion.respuesta, imagenesPregunta: operacion.imagenesPregunta || [], imagenesRespuesta: operacion.imagenesRespuesta || [], oclusionesPregunta: operacion.oclusionesPregunta || [] };
              if (operacion.tipo === 'crear') nuevas.push(crearPreguntaEstudio(valores, fechaKey(new Date())));
              else {
                const indice = tarjetasActuales.findIndex(item => item.id === operacion.preguntaId);
                if (indice < 0 || tarjetasActuales[indice].asignaturaId !== asignatura.id) throw new Error(tr('Una tarjeta duplicada cambió antes de importar.'));
                tarjetasActuales[indice] = actualizarPreguntaEstudio(tarjetasActuales[indice], valores);
              }
            }
            if (tarjetasActuales.length + nuevas.length > LIMITE_PREGUNTAS_ESTUDIO) throw new Error(tr('El lote supera el límite de 5.000 tarjetas.'));
            const idsActualizados = new Set(accion.operaciones.filter(item => item.tipo === 'actualizar').map(item => item.preguntaId));
            const actualizadasPorId = new Map(tarjetasActuales.filter(item => idsActualizados.has(item.id)).map(item => [item.id, item]));
            return { ...prev, preguntasEstudio: (prev.preguntasEstudio || []).map(item => actualizadasPorId.get(item.id) || item).concat(nuevas) };
          });
        }
      } catch (error) {
        console.error('No se pudo aplicar una acción de Estudio activo.', error?.name || 'Error');
        const mensaje = error?.code ? mensajePersistencia(error.code) : (error?.message || tr('No se guardó el cambio. Comprueba los datos y actualiza el mazo.'));
        confirmacionAccion = { solicitudId: accion.solicitudId, ok: false, error: mensaje };
        setAviso(mensaje);
      }
      if (accion.solicitudId) await window.electronAPI.replyStudyAction(confirmacionAccion).catch(error => {
        console.error('No se pudo confirmar la acción de Estudio activo.', error?.name || 'Error');
        setAviso(tr('No se pudo confirmar el resultado a Estudio activo. Comprueba el mazo antes de repetir la acción.'));
      });
    });
  }, [asignaturasEstudio, asignaturasTodas, guardarPreguntaRepaso, editarPreguntaRepaso, calificarPreguntaRepaso, eliminarPreguntaRepaso, persistirCambioConfirmado]);
  const tarjetasPorRepasar = obtenerPreguntasVencidas(datos.preguntasEstudio || []).length
    + obtenerPreguntasAprender(datos.preguntasEstudio || []).filter(item => item.aprendizajeHasta <= Date.now()).length;
  const tarjetasNuevas = (datos.preguntasEstudio || []).filter(item => item.intentos === 0).length;
  const proximaEvaluacion = (datos.evaluaciones || [])
    .filter(item => !item.hecha && item.fecha >= fechaKey(new Date()))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const planHoy = recomendarEstudio({
    evaluaciones: datos.evaluaciones || [], semestres: datos.semestres || [], proyectos: datos.proyectos || [],
    mazos: datos.mazosEstudio || [], preguntas: datos.preguntasEstudio || [], historial: datos.historialRepasosEstudio || [],
    hoy: fechaKey(new Date()), almacenamiento: typeof window !== 'undefined' ? window.localStorage : null
  });
  const panelHoy = <PanelHoy T={T} compacto={compacto} plan={planHoy} alAbrirPlan={item => abrirEstudioActivo(item.mazoId)} elementos={[{
    titulo: tr('Tarjetas'),
    valor: tarjetasPorRepasar ? tr('{0} por repasar', tarjetasPorRepasar) : tr('Sin repasos pendientes'),
    detalle: tarjetasNuevas ? tr('{0} sin estrenar', tarjetasNuevas) : tr('Abrir mazos'),
    Icono: Layers3,
    alPulsar: () => abrirEstudioActivo(null)
  }, {
    titulo: tr('Tarea siguiente'),
    valor: tareaSiguiente?.texto || tr('Sin tareas pendientes'),
    detalle: tareaSiguiente ? tr('Para {0}', tareaSiguiente.fecha) : tr('Agrega una con «Nueva»'),
    Icono: ListTodo,
    alPulsar: tareaSiguiente?.fecha ? () => setDia(parseFecha(tareaSiguiente.fecha)) : null
  }, {
    titulo: tr('Próxima evaluación'),
    valor: proximaEvaluacion?.titulo || tr('Ninguna programada'),
    detalle: proximaEvaluacion ? `${proximaEvaluacion.tipo ? tr(proximaEvaluacion.tipo) : tr('Evaluación')} · ${proximaEvaluacion.fecha}` : tr('Ir a Universidad'),
    Icono: CalendarDays,
    alPulsar: () => setPaginaActiva('universidad')
  }]} />;
  // Sin actividad registrada, las estadísticas solo serían ceros.
  const hayActividad = registros.length > 0 || (datos.historialRepasosEstudio || []).length > 0 || Boolean(temporizador?.running);
  const contenidoInicio = <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 10 }}>
    <View style={{ flex: 1, minWidth: 0, gap: 12 }}>
      {panelHoy}
      {proyectos.length > 0 && resumenAhora}
      {!hayActividad ? <Text style={{ color: T.muted, fontSize: 12, paddingVertical: 8 }}>{tr('Tus estadísticas aparecerán aquí cuando registres una sesión o repases una tarjeta.')}</Text> : <>
      {stats}
      <View style={{ flexDirection: compacto ? 'column' : 'row', alignItems: 'stretch', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>{graficaSemanal}</View>
        {!compacto && paginaActiva !== 'universidad' && <View style={{ flex: 1, minWidth: 0 }}>{asignaturasOrdenadas.length > 0 && resumenAsignaturas}</View>}
      </View>
      {compacto && paginaActiva !== 'universidad' && asignaturasOrdenadas.length > 0 && resumenAsignaturas}
      <Pressable onPress={() => setRevisionDetallada(abierta => !abierta)} accessibilityRole="button" accessibilityState={{ expanded: revisionDetallada }} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: T.line }}>
        <Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{revisionDetallada ? tr('Ocultar sesiones registradas') : tr('Ver sesiones registradas')}</Text>
      </Pressable>
      {revisionDetallada && panelSesiones}
      {mapaCalorInicio}
      </>}
    </View>
    <View style={{ width: compacto ? '100%' : Math.min(330, Math.max(270, ancho * 0.27)), height: compacto ? Math.min(520, Math.max(300, Dimensions.get('window').height * 0.58)) : Math.max(440, Dimensions.get('window').height - 112) }}>
      {panelTareas}
    </View>
  </View>;
  const contenidoCalendario = <View style={{ gap: 10 }}>
    <View><Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{tr('Calendario')}</Text></View>
    <View style={{ flexDirection: anchoAdaptable < 900 ? 'column' : 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ flex: anchoAdaptable < 900 ? undefined : 1, width: anchoAdaptable < 900 ? '100%' : undefined, minWidth: 0, gap: 10 }}>{vistaSemanal}</View>
      <View style={{ width: anchoAdaptable < 900 ? '100%' : 280, gap: 8, marginTop: anchoAdaptable < 900 ? 0 : 41 }}>{calendarioPanel}{seguimientoSemanal}</View>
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
      setAviso(tr('Crea primero una asignatura para vincular el proyecto universitario.'));
      return;
    }
    setEdicion({ nombre: '', descripcion: '', color: 'accent', asignaturaId: semestreActual.asignaturas[0].id, requiereAsignatura: true });
    setModal('proyecto');
  };
  const cantidadNotasUltimoSemestre = (semestres[semestres.length - 1]?.asignaturas || []).reduce((total, asignatura) => total + (asignatura.notas || []).length, 0);
  const materiasCompletadas = semestres.flatMap(semestre => semestre.asignaturas || []).filter(asignatura => asignatura.completada).length;
  const evaluacionesUniversidad = datos.evaluaciones || [];
  const guardarEvaluacionUniversidad = evaluacion => persistirCambioConfirmado(prev => {
    const anteriores = prev.evaluaciones || [];
    const existe = anteriores.some(actual => actual.id === evaluacion.id);
    return {
      ...prev,
      evaluaciones: existe
        ? anteriores.map(actual => actual.id === evaluacion.id ? evaluacion : actual)
        : [...anteriores, evaluacion]
    };
  });
  const eliminarEvaluacionUniversidad = evaluacion => pedirConfirmacion(tr('Eliminar evaluación'), tr('¿Eliminar “{0}”?', evaluacion.titulo), () => actualizarDato('evaluaciones', (datos.evaluaciones || []).filter(actual => actual.id !== evaluacion.id)));
  const cambiarMetaMaterias = total => {
    if (total < materiasCompletadas) {
      setAviso(tr('El total no puede ser menor que las {0} materias ya completadas.', materiasCompletadas));
      return;
    }
    actualizarDato('metaMateriasTotal', total);
  };
  const archivarProyectoUniversidad = (proyecto, archivado) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyecto.id ? { ...actual, archivado, actualizadoEn: Date.now() } : actual));
  const completarProyectoUniversidad = (proyecto, completado, archivar = false) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyecto.id ? { ...actual, completado, completadoEn: completado ? Date.now() : null, archivado: archivar ? true : actual.archivado, actualizadoEn: Date.now() } : actual));
  const agregarEnlaceProyectoUniversidad = (proyectoId, enlace) => actualizarDato('proyectos', datos.proyectos.map(actual => actual.id === proyectoId ? { ...actual, actualizadoEn: Date.now(), enlaces: [...(actual.enlaces || []), enlace] } : actual));
  const eliminarEnlaceProyectoUniversidad = (proyecto, enlace) => {
    const actual = datos.proyectos.find(item => item.id === proyecto?.id);
    if (!actual || !(actual.enlaces || []).some(item => item.id === enlace?.id)) { setAviso(tr('El enlace ya no está disponible. Actualiza el proyecto antes de volver a intentarlo.')); return; }
    pedirConfirmacion(tr('Eliminar enlace del proyecto'), tr('Se quitará «{0}» de “{1}”.', enlace.titulo || enlace.url, actual.nombre), () => actualizarDato('proyectos', datosActualesRef.current.proyectos.map(item => item.id === actual.id ? { ...item, actualizadoEn: Date.now(), enlaces: (item.enlaces || []).filter(link => link.id !== enlace.id) } : item)));
  };
  const guardarNotasProyecto = (proyectoId, notas) => setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? { ...actual, notas, actualizadoEn: Date.now() } : actual) }));
  const guardarCarpetasNotasProyecto = (proyectoId, carpetasNotas) => setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? { ...actual, carpetasNotas, actualizadoEn: Date.now() } : actual) }));
  const eliminarNotaProyecto = (proyectoId, nota) => pedirConfirmacion(tr('Mover nota a papelera'), tr('“{0}” se podrá restaurar desde la papelera.', nota.titulo || tr('Esta nota')), () => {
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notas: (actual.notas || []).filter(item => item.id !== nota.id),
      notasEliminadas: [...(actual.notasEliminadas || []).filter(item => item.id !== nota.id), { ...nota, eliminadaEn: Date.now() }]
    } : actual) }));
    setEstadoGuardado(tr('Nota movida a papelera'));
  });
  const confirmarEliminarCarpetaProyecto = (proyecto, carpeta) => pedirConfirmacion(tr('Eliminar carpeta de proyecto'), tr('Se eliminará “{0}”. Las notas se conservarán y pasarán a la lista principal del proyecto.', carpeta.nombre), () => {
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyecto.id ? {
      ...actual,
      actualizadoEn: Date.now(),
      carpetasNotas: (actual.carpetasNotas || []).filter(item => item.id !== carpeta.id),
      notas: (actual.notas || []).map(nota => nota.carpetaId === carpeta.id ? { ...nota, carpetaId: null, actualizadoEn: Date.now() } : nota)
    } : actual) }));
  });
  const restaurarNotaProyecto = (proyectoId, nota) => {
    const proyecto = datos.proyectos.find(actual => actual.id === proyectoId);
    if (!proyecto) return false;
    if ((proyecto.notas || []).length >= 500) { setAviso(tr('El proyecto ya tiene el máximo de 500 notas activas.')); return false; }
    const { eliminadaEn, ...restaurada } = nota;
    const bloqueValido = !restaurada.bloqueId || (proyecto.bloques || []).some(bloque => bloque.id === restaurada.bloqueId);
    const notaValidada = { ...restaurada, bloqueId: bloqueValido ? restaurada.bloqueId || null : null };
    const folderId = (proyecto.carpetasNotas || []).some(carpeta => carpeta.id === notaValidada.carpetaId && (carpeta.bloqueId || null) === (notaValidada.bloqueId || null)) ? notaValidada.carpetaId : null;
    const notaFinal = { ...notaValidada, carpetaId: folderId };
    const errorValidacion = validarNotaProyecto({ nota: notaFinal, proyecto, notas: proyecto.notas || [] });
    if (errorValidacion) { setAviso(errorValidacion); return false; }
    if (!bloqueValido) setAviso(tr('El bloque original ya no existe. La nota se restauró en General.'));
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notas: [...(actual.notas || []), { ...notaFinal, actualizadoEn: Date.now() }],
      notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id)
    } : actual) }));
    setEstadoGuardado(tr('Nota restaurada'));
    return true;
  };
  const abrirNotasProyecto = (proyecto, bloqueId = null) => {
    if (!proyecto || !(datos.proyectos || []).some(actual => actual.id === proyecto.id)) {
      setAviso(tr('Este proyecto ya no está disponible.'));
      return;
    }
    if (bloqueId && !(proyecto.bloques || []).some(bloque => bloque.id === bloqueId)) {
      setAviso(tr('Este bloque ya no existe. Se abrió la pestaña General del proyecto.'));
      bloqueId = null;
    }
    setProyectoSeleccionadoId(proyecto.id);
    setBloqueNotasSeleccionadoId(bloqueId);
    setPaginaActiva('proyectos');
    setAsignaturaAbierta(null);
  };
  const eliminarNotaPermanenteProyecto = (proyectoId, nota) => pedirConfirmacion(tr('Eliminar nota permanentemente'), tr('Se borrará “{0}” y no se podrá restaurar.', nota.titulo || tr('esta nota')), () => {
    clearTimeout(temporizadoresNotasRef.current[nota.id]);
    delete temporizadoresNotasRef.current[nota.id];
    delete contenidosPendientesRef.current[nota.id];
    setDatos(prev => ({ ...prev, proyectos: (prev.proyectos || []).map(actual => actual.id === proyectoId ? {
      ...actual,
      actualizadoEn: Date.now(),
      notasEliminadas: (actual.notasEliminadas || []).filter(item => item.id !== nota.id)
    } : actual) }));
    setContenidosNotas(actual => { const siguiente = { ...actual }; delete siguiente[nota.id]; return siguiente; });
    borrarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id).catch(error => { console.error('No se pudo limpiar el contenido de una nota eliminada.', error?.name || 'Error'); setAviso(tr('La nota se eliminó, pero parte de su contenido no se pudo limpiar del almacenamiento. Revisa espacio y permisos.')); });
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
    onEliminarTarea={eliminarTarea}
    onEditarEvento={evento => { setEdicion({ ...evento }); setModal('eventoSemana'); }}
    onEditarProyecto={proyecto => { setEdicion({ ...proyecto }); setModal('proyecto'); }}
    onAbrirProyecto={proyecto => abrirNotasProyecto(proyecto)}
    onGuardarEvaluacion={guardarEvaluacionUniversidad} onCambiarEstadoEvaluacion={guardarEvaluacionUniversidad} onEliminarEvaluacion={eliminarEvaluacionUniversidad}
    onArchivarProyecto={archivarProyectoUniversidad} onCompletarProyecto={completarProyectoUniversidad} onAgregarEnlace={agregarEnlaceProyectoUniversidad} onEliminarEnlace={eliminarEnlaceProyectoUniversidad}
    onEliminarProyecto={eliminarProyecto}
    onAgregarBloque={agregarBloque}
  />;
  const contenidoProyectos = <View style={{ gap: 10 }}>
    <View><Text style={{ color: T.text, fontSize: 20, fontWeight: '800' }}>{tr('Proyectos')}</Text></View>
    {(() => {
      const proyecto = (datos.proyectos || []).find(actual => actual.id === proyectoSeleccionadoId);
      if (!proyecto) return timelineAnual;
      const asignatura = (datos.semestres || []).flatMap(semestre => semestre.asignaturas || []).find(item => item.id === proyecto.asignaturaId);
      return <DetalleProyectoUniversitario
        proyecto={proyecto} asignaturaNombre={asignatura?.nombre} registros={datos.registros || []} mazosEstudio={datos.mazosEstudio || []} T={T} C={C} compacto={compacto} ancho={ancho}
        contenidosNotas={contenidosNotas} estadoGuardado={estadoGuardado} bloqueSeleccionadoId={bloqueNotasSeleccionadoId}
        onSeleccionarBloque={bloqueId => {
          if (bloqueId && !proyecto.bloques.some(bloque => bloque.id === bloqueId)) { setAviso(tr('El bloque ya no existe.')); return; }
          setBloqueNotasSeleccionadoId(bloqueId || null);
        }}
        onBack={() => { setProyectoSeleccionadoId(null); setBloqueNotasSeleccionadoId(null); }}
        onEditar={() => { setEdicion({ ...proyecto }); setModal('proyecto'); }}
        onEliminarProyecto={() => eliminarProyecto(proyecto)} onAgregarBloque={() => agregarBloque(proyecto)}
        onEditarBloque={bloque => { setEdicion({ ...bloque }); setModal('bloque'); }}
        onCambiarSubtarea={(bloqueId, subtareaId, hecha) => actualizarBloque(bloqueId, bloque => ({ ...bloque, subtareas: (bloque.subtareas || []).map(subtarea => subtarea.id === subtareaId ? { ...subtarea, hecha } : subtarea) }))}
        onGuardarNotas={guardarNotasProyecto} onGuardarCarpetas={guardarCarpetasNotasProyecto} onCambiarContenido={actualizarContenidoNotaPorId}
        onEliminarNota={eliminarNotaProyecto} onRestaurarNota={restaurarNotaProyecto} onEliminarNotaPermanente={eliminarNotaPermanenteProyecto} onConfirmarEliminarCarpeta={confirmarEliminarCarpetaProyecto} onAbrirNotaProyecto={abrirNotaProyecto} onAbrirMazoProyecto={abrirMazoProyecto}
      />;
    })()}
  </View>;
  const abrirApunte = nota => {
    if (nota.tipo === 'proyecto') {
      const proyecto = proyectos.find(item => item.id === nota.proyectoId);
      if (proyecto) abrirNotaProyecto(proyecto, nota.id);
      return;
    }
    setAsignaturaAbierta({ asignaturaId: nota.asignaturaId, carpetaId: nota.carpetaId, notaId: nota.id });
  };
  const contenidoPagina = paginaActiva === 'universidad'
    ? contenidoUniversidad
    : paginaActiva === 'apuntes' ? <PanelApuntes T={T} semestres={semestres} proyectos={proyectos} contenidos={contenidosNotas} onAbrir={abrirApunte} onCrear={crearNotaEnAsignatura} />
    : paginaActiva === 'proyectos' ? contenidoProyectos
      : paginaActiva === 'calendario' ? contenidoCalendario : contenidoInicio;

  // Inicio resume el estudio; Universidad y Proyectos tienen espacios propios.
  const tablero = <ScrollView contentContainerStyle={{
    padding: compacto ? 10 : 16,
    gap: 10,
    paddingBottom: 32
    }} showsVerticalScrollIndicator>{fechasPorCorregir > 0 && <View style={[C.panel, { padding: 10, borderColor: T.orange }]}><Text style={{ color: T.orangeText, fontSize: 12, fontWeight: '800' }}>{fechasPorCorregir}{' ' + tr('elemento(s) tenían una fecha inválida')}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Se conservaron y ubicaron provisionalmente en hoy para que puedas abrirlos y corregirlos. El editor muestra la fecha original.')}</Text></View>}{!cargaSegura && !cargando ? <View style={[C.panel, {
      padding: 14,
      borderColor: T.danger
    }]}><Text style={{
        color: T.text,
        fontSize: 12,
        fontWeight: '800'
      }}>{tr('No se reemplazaron tus datos guardados')}</Text><Text style={{
        color: T.muted,
        fontSize: 12,
        marginTop: 5
      }}>{tr('La app no puede validar la copia local ni recuperar una versión anterior. El guardado automático está pausado para conservar el contenido que aún pueda recuperarse.')}</Text><View style={{
        flexDirection: 'row',
        gap: 8,
        marginTop: 10
      }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={async () => {
          try {
            const respaldo = await leerUltimaVersionValida();
            if (!respaldo?.datos) throw new Error(tr('No hay una versión válida disponible.'));
            await aplicarDatosRespaldo(respaldo.datos);
            setCargaSegura(true);
            setEstadoGuardado(tr('Versión anterior y sus notas recuperadas'));
          } catch (error) {
            setCargaSegura(false);
            console.error('No se pudo recuperar la versión local.', error?.name || 'Error');
            setEstadoGuardado(tr('No se pudo recuperar la versión seleccionada.'));
            setAviso(tr('No se pudo recuperar esa versión. Tus datos actuales se mantuvieron; elige otra copia o crea un respaldo antes de continuar.'));
          }
        }} style={[C.button, {
          backgroundColor: T.panel2
        }]}><Text style={{
            color: T.text,
            fontSize: 12,
            fontWeight: '700'
          }}>{tr('Intentar recuperar versión')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => pedirConfirmacion(tr('Iniciar con datos vacíos'), tr('Esto guardará una estructura nueva. Las copias corruptas quedan conservadas en el almacenamiento local.'), () => {
          setDatos(normalizarDatos(inicial));
          setCargaSegura(true);
          setEstadoGuardado(tr('Datos nuevos listos para guardar'));
        })} style={[C.button, {
          backgroundColor: T.danger
        }]}><Text style={{
            color: T.onDanger,
            fontSize: 12,
            fontWeight: '700'
          }}>{tr('Continuar vacío…')}</Text></Pressable></View></View> : null}{contenidoPagina}</ScrollView>;
  const asignaturaEnVista = useMemo(() => asignaturaAbierta ? semestres.flatMap(s => (s.asignaturas || []).map(a => ({
    ...a,
    semestre: s
  }))).find(a => a.id === asignaturaAbierta.asignaturaId) : null, [asignaturaAbierta?.asignaturaId, semestres]);
  const notasAsignatura = Array.isArray(asignaturaEnVista?.notas) ? asignaturaEnVista.notas : asignaturaEnVista?.apuntes ? [{
    id: 'nota-anterior',
    titulo: tr('Apuntes'),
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
      nombre: elemento.titulo || elemento.nombre || tr('Elemento'),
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
    return { studyTreeRow: 'true', studyTreeTarget: esDestino ? 'true' : undefined, studyTreeMoving: arrastrandoEste ? 'true' : undefined, studyTreeArrived: acabaDeMoverse ? 'true' : undefined };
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
      nombre: tr('Carpeta {0}', carpetasAsignatura.length + 1),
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
  const eliminarCarpetaAsignatura = carpetaId => pedirConfirmacion(tr('Eliminar carpeta'), tr('Las notas de la carpeta se moverán a la lista principal.'), () => {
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
      titulo: tr('Nota {0}', notasAsignatura.length + 1),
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
      formato: 'html',
      carpetaId: destinoCarpeta,
      creadoEn: Date.now()
    };
    guardarNotasAsignatura([...notasAsignatura, nota]);
    setContenidosNotas(actual => ({
      ...actual,
      [nota.id]: ''
    }));
    guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, '').then(ok => {
      if (!ok) {
        setEstadoGuardado(tr('No se pudo inicializar el contenido de la nota.'));
        setAviso(tr('La nota se creó, pero no se pudo preparar su contenido local. Mantén abierta la app y revisa espacio y permisos antes de escribir.'));
      }
    }).catch(error => {
      console.error('No se pudo inicializar el contenido local de la nota.', error?.name || 'Error');
      setEstadoGuardado(tr('No se pudo inicializar el contenido de la nota.'));
      setAviso(tr('La nota se creó, pero no se pudo preparar su contenido local. Mantén abierta la app y revisa espacio y permisos antes de escribir.'));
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
    setEstadoGuardado(tr('Guardando nota…'));
    temporizadoresNotasRef.current[notaId] = setTimeout(async () => {
      const pendiente = contenidosPendientesRef.current[notaId];
      setContenidosNotas(actual => ({
        ...actual,
        [notaId]: pendiente
      }));
      try {
        const ok = await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, pendiente);
        if (!ok) throw new Error(tr('No se pudo escribir en IndexedDB ni en el almacenamiento de respaldo.'));
        delete contenidosPendientesRef.current[notaId];
        const editadaEn = Date.now();
        setDatos(prev => {
          if (!(prev.proyectos || []).some(proyecto => (proyecto.notas || []).some(nota => nota.id === notaId))) {
            const tiene = asignatura => (asignatura.notas || []).some(nota => nota.id === notaId);
            if (!(prev.semestres || []).some(semestre => (semestre.asignaturas || []).some(tiene))) return prev;
            return { ...prev, semestres: prev.semestres.map(semestre => semestre.asignaturas?.some(tiene) ? { ...semestre, asignaturas: semestre.asignaturas.map(asignatura => tiene(asignatura) ? { ...asignatura, notas: asignatura.notas.map(nota => nota.id === notaId ? { ...nota, actualizadoEn: editadaEn } : nota) } : asignatura) } : semestre) };
          }
          return { ...prev, proyectos: prev.proyectos.map(proyecto => proyecto.notas?.some(nota => nota.id === notaId) ? {
            ...proyecto,
            actualizadoEn: editadaEn,
            notas: proyecto.notas.map(nota => nota.id === notaId ? { ...nota, actualizadoEn: editadaEn } : nota)
          } : proyecto) };
        });
        setEstadoGuardado(tr('Nota guardada'));
      } catch (error) {
        console.error('Error al guardar nota.', error?.name || 'Error');
        setEstadoGuardado(tr('No se guardaron los últimos cambios de la nota.'));
        setAviso(tr('No se guardaron los últimos cambios de la nota. El borrador sigue abierto; revisa espacio y permisos del almacenamiento antes de volver a intentarlo.'));
      }
    }, 350);
  }
  const actualizarContenidoNota = contenido => actualizarContenidoNotaPorId(notaActiva?.id, contenido);
  const eliminarNotaActiva = () => pedirConfirmacion(tr('Eliminar nota'), tr('¿Eliminar “{0}” permanentemente?', notaActiva?.titulo || tr('esta nota')), () => {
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
    if (compacto) setPanelLateralAbierto(false);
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
      // Ctrl+K busca en los apuntes, también mientras se escribe.
      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && evento.key.toLowerCase() === 'k' && !modal && !confirmacion) {
        evento.preventDefault();
        seleccionarPagina('apuntes');
        return;
      }
      if (escribiendo) return;
      if (evento.key === 'Escape') {
        if (modal) { evento.preventDefault(); setModal(''); }
        else if (confirmacion) { evento.preventDefault(); setConfirmacion(null); }
        else if (panelLateralAbierto) { evento.preventDefault(); cerrarPanelLateral(); }
        return;
      }
      if (!(evento.ctrlKey || evento.metaKey) || evento.altKey) return;
      const paginas = ['inicio', 'calendario', 'universidad', 'apuntes', 'proyectos'];
      if (evento.key === 'Tab') {
        evento.preventDefault();
        const indiceActual = Math.max(0, paginas.indexOf(paginaActiva));
        const desplazamiento = evento.shiftKey ? -1 : 1;
        const indiceSiguiente = (indiceActual + desplazamiento + paginas.length) % paginas.length;
        seleccionarPagina(paginas[indiceSiguiente]);
      } else if (evento.key === ',') {
        evento.preventDefault();
        setPaginaActiva('inicio');
        abrirVentanaConfiguracion();
      }
    };
    window.addEventListener('keydown', alPresionarTecla);
    return () => window.removeEventListener('keydown', alPresionarTecla);
  }, [modal, confirmacion, panelLateralAbierto, paginaActiva]);
  if (cargando) return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}><BarraTituloVentana T={T} titulo="Study On" /><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 58, height: 58, alignItems: 'center', justifyContent: 'center', marginBottom: 18, borderRadius: 18, backgroundColor: '#765CC0' }}><Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '900' }}>S</Text></View><Text style={{ color: T.text, fontSize: 20, fontWeight: '800', letterSpacing: 0.3 }}>Study On</Text><Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12, marginTop: 7 }}>{tr('Cargando tu espacio de estudio…')}</Text><View accessibilityRole="progressbar" accessibilityLabel={tr('Cargando Study On')} style={{ marginTop: 20 }}><ActivityIndicator color={T.accent} /></View></View></SafeAreaView>;
  return <SafeAreaView style={C.root} onLayout={e => { setAncho(e.nativeEvent.layout.width); setAltoPantalla(e.nativeEvent.layout.height); }}><StatusBar barStyle={['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla', 'Tinta y papel'].includes(datos.tema) ? 'dark-content' : 'light-content'} backgroundColor={T.bg} />
    <BarraTituloVentana T={T} titulo="Study On" acciones={<><Pressable dataSet={{ studyWindowAction: true }} onPress={irAHoy} accessibilityRole="button" accessibilityLabel={tr('Ir al día actual')} title={tr('Ir al día actual')} style={{ minHeight: 29, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: anchoAdaptable < 900 ? 6 : 8, borderRadius: 8, backgroundColor: T.accent + '16', borderWidth: 0 }}><CalendarDays size={12} color={T.accent} />{anchoAdaptable >= 900 && <Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Hoy')}</Text>}</Pressable>{anchoAdaptable >= 1050 && <Text numberOfLines={1} style={{ maxWidth: 170, color: T.muted, fontSize: 12 }}>{estadoGuardado}</Text>}</>}>
      <Pressable dataSet={{ studyMainMenu: true }} onPress={abrirPanelLateral} accessibilityRole="button" accessibilityLabel={panelLateralAbierto ? tr('Cerrar navegación') : tr('Abrir navegación')} title={panelLateralAbierto ? tr('Cerrar menú') : tr('Abrir menú')} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderWidth: 0 }}><Menu size={17} color={T.text} /></Pressable>
      <TemporizadorEncabezado T={T} C={C} timer={temporizador} onStart={iniciarTemporizadorConAudio} onPause={pausarTemporizador} onResume={reanudarTemporizador} onStop={guardarTiempoEstudio} onComplete={completarCuentaAtras} contextoActual={contextoTimer} minutosIniciales={minutosTemporizador} onCambiarMinutos={setMinutosTemporizador} onOpenSettings={() => setModal('temporizador')} sinBordes />
      {asignaturaEnVista && anchoAdaptable >= 900 && <Text numberOfLines={1} style={{ maxWidth: compacto ? 48 : 150, color: T.muted, fontSize: 12, fontWeight: '700' }}>{asignaturaEnVista.nombre}</Text>}
      <ReproductorMusica T={T} C={C} playlistInicial={datos.playlistMusicaInicial} volumenInicial={datos.volumenMusicaInicial} repetirInicial={datos.repetirMusica} aleatorioInicial={datos.aleatorioMusica} pausarAlTerminar={datos.pausarMusicaAlTerminarTemporizador} alCambiarVolumen={valor => actualizarDato('volumenMusicaInicial', valor)} alCambiarRepetir={valor => actualizarDato('repetirMusica', valor)} alCambiarAleatorio={valor => actualizarDato('aleatorioMusica', valor)} sinBordes />
    </BarraTituloVentana>
    <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', overflow: 'hidden' }}>
      <Animated.View pointerEvents={panelLateralAbierto ? 'auto' : 'none'} accessibilityElementsHidden={!panelLateralAbierto} importantForAccessibility={panelLateralAbierto ? 'auto' : 'no-hide-descendants'} style={{ width: anchoPanelLateralAnimado, flexShrink: 0, height: '100%', overflow: 'hidden', backgroundColor: T.bg, borderRightWidth: panelLateralAbierto ? 1 : 0, borderColor: T.line }}>
      <View dataSet={{ studyNavigationDrawer: true }} style={{ width: anchoPanelLateral, height: '100%', backgroundColor: T.bg }}>
        <View style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: T.panel, borderBottomWidth: 1, borderColor: T.line }}>
          <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Navegación')}</Text>
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 12, gap: 8 }} showsVerticalScrollIndicator>
          {[
            ['inicio', tr('Inicio'), Activity],
            ['calendario', tr('Calendario'), CalendarDays],
            ['universidad', tr('Universidad'), BookOpen],
            ['apuntes', tr('Apuntes'), NotebookPen],
            ['proyectos', tr('Proyectos'), CalendarDays]
          ].map(([pagina, titulo, Icono]) => <Pressable key={pagina} dataSet={{ studyListRow: true }} onPress={() => seleccionarPagina(pagina)} accessibilityRole="button" accessibilityState={{ selected: paginaActiva === pagina }} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, borderRadius: 10, backgroundColor: paginaActiva === pagina ? T.accent + '22' : T.panel, borderWidth: 0 }}><Icono size={15} color={paginaActiva === pagina ? T.accent : T.muted} /><Text style={{ color: paginaActiva === pagina ? T.accentText : T.text, fontSize: 12, fontWeight: '800' }}>{titulo}</Text></Pressable>)}
          <Pressable dataSet={{ studyListRow: true }} onPress={() => abrirEstudioActivo(null)} accessibilityRole="button" style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, borderRadius: 10, backgroundColor: T.panel }}><Layers3 size={15} color={T.muted} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Mazos')}</Text></Pressable>
          <View style={{ height: 1, backgroundColor: T.line, marginVertical: 4 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.5 }}>{tr('PROYECTOS')}</Text><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { seleccionarPagina('proyectos'); agregarProyecto(); }} accessibilityLabel={tr('Crear proyecto')} title={tr('Crear proyecto')}><Plus size={14} color={T.accent} /></Pressable></View>
          {proyectos.filter(proyecto => !proyecto.archivado).map(proyecto => <View key={proyecto.id} style={{ gap: 3 }}>
            <View dataSet={{ studyProjectTreeRow: true }} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 7, paddingVertical: 5, borderRadius: 10, borderWidth: 0, borderColor: 'transparent', backgroundColor: 'transparent', boxShadow: 'none' }}>
              <Pressable dataSet={{ studyProjectTreeToggle: true }} onPress={() => setProyectosExpandido(actual => ({ ...actual, [proyecto.id]: !actual[proyecto.id] }))} accessibilityRole="button" accessibilityLabel={tr('{0} bloques de {1}', proyectosExpandido[proyecto.id] ? tr('Contraer') : tr('Expandir'), proyecto.nombre)} style={{ width: 28, height: 28, minHeight: 28, padding: 0, alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={13} color={T.muted} style={{ transform: [{ rotate: proyectosExpandido[proyecto.id] ? '90deg' : '0deg' }] }} /></Pressable>
              <View style={{ width: 5, height: 18, borderRadius: 4, backgroundColor: c(proyecto.color, T) }} />
              <Pressable dataSet={{ studyProjectTreeName: true }} onPress={() => abrirNotasProyecto(proyecto)} accessibilityRole="button" accessibilityLabel={tr('Abrir notas de {0}', proyecto.nombre)} style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{proyecto.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 11 }}>{(proyecto.bloques || []).length}{' ' + ((proyecto.bloques || []).length === 1 ? tr('bloque ·') : tr('bloques ·')) + ' '}{(proyecto.notas || []).filter(nota => !nota.bloqueId).length}{' ' + tr('generales')}</Text></Pressable>
              <Pressable dataSet={{ studyProjectTreeAdd: true }} onPress={evento => { evento.stopPropagation?.(); setPaginaActiva('proyectos'); agregarBloque(proyecto); }} accessibilityRole="button" accessibilityLabel={tr('Agregar bloque a {0}', proyecto.nombre)} title={tr('Agregar bloque')} style={{ width: 28, height: 28, minHeight: 28, padding: 0, alignItems: 'center', justifyContent: 'center' }}><Plus size={13} color={T.accent} /></Pressable>
            </View>
            {proyectosExpandido[proyecto.id] && (proyecto.bloques || []).map(bloque => { const seleccionado = bloqueNotasSeleccionadoId === bloque.id && proyectoSeleccionadoId === proyecto.id; return <Pressable key={bloque.id} dataSet={{ studyListRow: true, studySelected: seleccionado ? 'true' : 'false' }} onPress={() => abrirNotasProyecto(proyecto, bloque.id)} accessibilityRole="button" accessibilityState={{ selected: seleccionado }} accessibilityLabel={tr('Abrir notas del bloque {0} de {1}', bloque.titulo || bloque.fecha, proyecto.nombre)} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: 17, paddingHorizontal: 8, borderRadius: 7, backgroundColor: seleccionado ? T.accent + '20' : 'transparent', borderWidth: 0 }}><View style={{ width: 4, height: 14, borderRadius: 2, backgroundColor: c(proyecto.color, T) }} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 12 }}>{bloque.titulo || proyecto.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{((proyecto.notas || []).filter(nota => nota.bloqueId === bloque.id).length) === 1 ? tr('1 nota') : tr('{0} notas', (proyecto.notas || []).filter(nota => nota.bloqueId === bloque.id).length)}</Text></Pressable>; })}
            {proyectosExpandido[proyecto.id] && !(proyecto.bloques || []).length && <Text style={{ color: T.muted, fontSize: 12, marginLeft: 31, paddingVertical: 5 }}>{tr('Aún no tiene bloques.')}</Text>}
          </View>)}
          {!proyectos.some(proyecto => !proyecto.archivado) && <Text style={{ color: T.muted, fontSize: 12, paddingHorizontal: 7 }}>{tr('Aún no hay proyectos activos.')}</Text>}
        </ScrollView>
        <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, borderTopWidth: 1, borderColor: T.line }}><Pressable onPress={abrirVentanaConfiguracion} accessibilityRole="button" accessibilityLabel={tr('Configuración')} title={tr('Configuración')} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, borderRadius: 9, backgroundColor: T.panel }}><Settings size={14} color={T.muted} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Configuración')}</Text></Pressable></View>
      </View>
      </Animated.View>
      <View dataSet={{ studyActivePage: paginaActiva }} style={{ flex: 1, minWidth: 0 }}>{pantalla}</View>
    </View>
    {cerrandoApp && <View style={{ position: 'absolute', top: 40, right: 0, bottom: 0, left: 0, zIndex: 10000, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg + 'E8' }}><View style={{ paddingHorizontal: 22, paddingVertical: 16, borderRadius: 14, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Guardando tus cambios')}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 5 }}>{tr('La ventana se cerrará cuando termine.')}</Text></View></View>}
    <ModalesInicio {...propsModales} />
  </SafeAreaView>;
}
