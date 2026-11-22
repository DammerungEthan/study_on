import React, { useEffect, useMemo, useRef, useState } from 'react';
import { crearDiasDelAnio, formatearAcumulado, normalizarDatos } from '../datos/normalizacion';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { Dimensions, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { Activity, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flame, History, ListTodo, Menu, Pencil, Plus, Timer, Trash2, X } from 'lucide-react-native';
import { colorProyecto, diaInicial, fechaKey, fechaValida, horaTexto, id, inicial, CLAVE_ALMACENAMIENTO, pad, PALETAS, parseFecha } from '../datos/constantes';
import { cargarDatos, guardarDatos, guardarVersion, leerUltimaVersionValida, limpiarEspejo, exportarRespaldo, importarRespaldo, leerClave, escribirClave, borrarClave, leerContenidoNota, guardarContenidoNota, borrarContenidoNota, incluirContenidosNotas } from '../datos/almacenamiento';
import { sanitizarHtmlNotas } from '../datos/seguridad';
import { calcularRacha, milisegundosTranscurridos, lunesDeSemana } from '../datos/estadisticas';
import { ESTILOS_BASE } from '../datos/estilos';
import { CasillaVerificacion, BotonNavegacion, ContenidoDeslizable } from '../componentes/ElementosBase';
import { CuadriculaCalendario } from '../componentes/Calendario';
import { BloqueTimelineArrastrable, EventoSemanalArrastrable } from '../componentes/BloquesArrastrables';
import { PanelTemporizador, RelojEnVivo } from '../componentes/Temporizador';
import { PanelSemestres } from '../componentes/Semestres';
import { PanelConfiguracion } from '../componentes/PanelConfiguracion';
import { useTemporizador } from '../ganchos/useTemporizador';
import { useSincronizacionGithub } from '../ganchos/useSincronizacionGithub';
import { useResumenEstudio } from '../ganchos/useResumenEstudio';
import { ModalesInicio } from '../componentes/ModalesInicio';
import { PanelResumenEstudio } from '../componentes/PanelResumenEstudio';
import { PantallaApuntes } from '../componentes/PantallaApuntes';
export default function Inicio() {
  // Estado de los datos, del día seleccionado y del periodo visible en cada vista.
  const [datos, setDatos] = useState(inicial),
    [cargando, setCargando] = useState(true),
    [cargaSegura, setCargaSegura] = useState(false),
    [dia, setDia] = useState(diaInicial),
    [anioTimeline, setAnioTimeline] = useState(() => diaInicial().getFullYear()),
    [anioMapa, setAnioMapa] = useState(() => diaInicial().getFullYear()),
    [mesCalendario, setMesCalendario] = useState(diaInicial),
    [semanaVisible, setSemanaVisible] = useState(() => lunesDeSemana(diaInicial()));
  const [modal, setModal] = useState(''),
    [edicion, setEdicion] = useState(null),
    [seleccion, setSeleccion] = useState(null),
    [ancho, setAncho] = useState(Dimensions.get('window').width);
  const [configuracionAbierta, setConfiguracionAbierta] = useState(false);
  const [borradorNota, setBorradorNota] = useState({
    titulo: '',
    colorHoja: 'blanco',
    carpetaId: null
  });
  const [estadoGuardado, setEstadoGuardado] = useState('Guardado');
  const [contenidosNotas, setContenidosNotas] = useState({});
  const [confirmacion, setConfirmacion] = useState(null);
  const avisoCuentaAtrasRef = useRef(false);
  const [aviso, setAviso] = useState('');
  const entradaRespaldoRef = useRef(null);
  const {
    temporizador,
    setTemporizador,
    temporizadorVisible,
    segundosEnCurso,
    actualizarReloj,
    iniciarTemporizador,
    pausarTemporizador,
    reanudarTemporizador
  } = useTemporizador();
  const [asignaturaAbierta, setAsignaturaAbierta] = useState(null);
  const [carpetasAbiertas, setCarpetasAbiertas] = useState({});
  const arrastreArbol = useRef(null);
  const soltarArbolRef = useRef(null);
  const suprimirClicArrastre = useRef(false);
  const [destinoArbol, setDestinoArbol] = useState(null);
  const [vistaArrastre, setVistaArrastre] = useState(null);
  const [elementoAnimado, setElementoAnimado] = useState(null);
  const referenciaTimeline = useRef(null);
  const direccionAnioTimeline = useRef(1);
  const direccionAnioMapa = useRef(1);
  const direccionMes = useRef(1);
  const direccionSemana = useRef(1);
  const colaGuardado = useRef(Promise.resolve());
  const temporizadorGuardadoRef = useRef(null);
  const temporizadoresNotasRef = useRef({});
  const contenidosPendientesRef = useRef({});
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
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const fecha = fechaKey(dia);
  const C = useMemo(() => ({
    root: [ESTILOS_BASE.raiz, {
      backgroundColor: T.bg
    }],
    panel: [ESTILOS_BASE.panel, {
      backgroundColor: T.panel,
      borderColor: T.line
    }],
    subtle: [ESTILOS_BASE.sutil, {
      backgroundColor: T.panel2
    }],
    button: [ESTILOS_BASE.boton, {
      backgroundColor: T.accent
    }],
    input: [ESTILOS_BASE.entrada, {
      backgroundColor: T.input,
      borderColor: T.line,
      color: T.text
    }]
  }), [T]);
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
              contenidos[notaId] = contenido || '';
            }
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
          }
          setDatos(datosCargados);
          const temporizadorGuardado = await leerClave(`${CLAVE_ALMACENAMIENTO}:temporizador`);
          if (temporizadorGuardado) setTemporizador(JSON.parse(temporizadorGuardado));
          if (resultado.corruptos) setEstadoGuardado('Datos recuperados; había una copia dañada');
          setCargaSegura(true);
        } else if (resultado.candidatos) {
          const respaldo = await leerUltimaVersionValida();
          if (respaldo?.datos) {
            setDatos(normalizarDatos(respaldo.datos));
            setEstadoGuardado('Recuperado desde una versión anterior');
            setCargaSegura(true);
          } else {
            setEstadoGuardado('No se pudieron leer los datos. La persistencia está pausada para proteger el contenido recuperable.');
            setCargaSegura(false);
          }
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
            const version = await guardarVersion(datosConNotas, 'Automática');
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
    const persistirTemporizador = temporizador ? escribirClave(`${CLAVE_ALMACENAMIENTO}:temporizador`, JSON.stringify(temporizador)) : borrarClave(`${CLAVE_ALMACENAMIENTO}:temporizador`);
    persistirTemporizador.catch(error => console.error('No se pudo guardar el temporizador:', error));
  }, [temporizador, cargando, cargaSegura]);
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
    style.textContent = crearEstilosGlobales(T);
  }, [T]);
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
    const fechaEnAnioVisible = new Date(anioTimeline, dia.getMonth(), dia.getDate());
    const indiceDia = Math.floor((fechaEnAnioVisible - new Date(anioTimeline, 0, 1)) / 86400000);
    const cantidadDias = (new Date(anioTimeline, 11, 31) - new Date(anioTimeline, 0, 1)) / 86400000 + 1;
    const offset = 44 + Math.max(0, Math.min(cantidadDias - 1, indiceDia)) * 24;
    const t = setTimeout(() => referenciaTimeline.current?.scrollTo({
      x: Math.max(0, offset - 96),
      animated: false
    }), 180);
    return () => clearTimeout(t);
  }, [anioTimeline, fecha]);
  useEffect(() => {
    if (temporizadorVisible?.running && temporizadorVisible.mode === 'countdown' && temporizadorVisible.remainingSec === 0) guardarTiempoEstudio();
  }, [temporizadorVisible?.remainingSec, temporizadorVisible?.running]);
  useEffect(() => {
    if (temporizadorVisible?.mode === 'countdown' && temporizadorVisible.remainingSec === 0 && !avisoCuentaAtrasRef.current) {
      avisoCuentaAtrasRef.current = true;
      setAviso('¡Terminó el temporizador! La sesión se guardó.');
      if (Platform.OS === 'web' && typeof Notification !== 'undefined') {
        if (Notification.permission === 'granted') new Notification('Study On', {
          body: 'Terminó el temporizador. La sesión se guardó.'
        });else if (Notification.permission === 'default') Notification.requestPermission().catch(() => {});
      }
      setTimeout(() => setAviso(''), 6000);
    }
    if (temporizadorVisible?.remainingSec > 0 || !temporizadorVisible) avisoCuentaAtrasRef.current = false;
  }, [temporizadorVisible?.remainingSec, temporizadorVisible?.mode]);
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
    const semestre = {
      id: id(),
      nombre: `Semestre ${(datos.semestres || []).length + 1}`,
      asignaturas: []
    };
    setDatos(prev => ({
      ...prev,
      semestres: [...(prev.semestres || []), semestre],
      semestreActivoId: semestre.id
    }));
  };
  const seleccionarSemestre = semestreActivoId => actualizarDato('semestreActivoId', semestreActivoId);
  const renombrarSemestre = (semestreId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    nombre
  } : s));
  const agregarAsignatura = (semestreId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    asignaturas: [...(s.asignaturas || []), {
      id: id(),
      nombre
    }]
  } : s));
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
    pedirConfirmacion('Eliminar asignatura', `Se eliminará “${asignatura?.nombre || 'esta asignatura'}” y se desvincularán sus proyectos, tareas y registros.`, () => ejecutarEliminarAsignatura(semestreId, asignaturaId));
  };
  // Datos derivados y estadísticas del tablero.
  const {
    proyectos,
    tareasDia,
    registros,
    semestres,
    semestreActual,
    asignaturas,
    hoy,
    segundosPorFecha,
    tiemposAcumulados,
    bloqueActivo,
    proyectoActual,
    proyectoSiguiente,
    tareaSiguiente,
    asignaturasOrdenadas,
    asignaturaMasAtencion,
    asignaturaMenosAtencion
  } = useResumenEstudio(datos, fecha, temporizador, segundosEnCurso);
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
      bloques: (p.bloques || []).map(b => b.id === blockId ? fn(b) : b)
    }))
  }));
  function guardarTiempoEstudio() {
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
  }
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
      const datosConNotas = await incluirContenidosNotas(datos, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current);
      const contenido = exportarRespaldo(datosConNotas);
      const nombre = `study-on-respaldo-${fechaKey(new Date())}.json`;
      if (window.electronAPI?.showSaveDialog && window.electronAPI?.saveFile) {
        const destino = await window.electronAPI.showSaveDialog({
          defaultPath: nombre,
          filters: [{
            name: 'Respaldo Study On',
            extensions: ['json']
          }]
        });
        if (destino.canceled || !destino.filePath) return;
        const resultado = await window.electronAPI.saveFile(destino.filePath, contenido);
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
    const contenidos = {};
    for (const semestre of paquete.semestres || []) for (const asignatura of semestre.asignaturas || []) {
      asignatura.id ||= id();
      for (const nota of asignatura.notas || []) if (nota && typeof nota.contenido === 'string') {
        nota.id ||= id();
        const contenido = sanitizarHtmlNotas(nota.contenido);
        contenidos[nota.id] = contenido;
        if (!(await guardarContenidoNota(CLAVE_ALMACENAMIENTO, nota.id, contenido))) throw new Error(`No se pudo guardar el contenido de “${nota.titulo || 'una nota'}”.`);
      }
    }
    for (const semestre of paquete.semestres || []) for (const asignatura of semestre.asignaturas || []) if (!(asignatura.notas || []).length && typeof asignatura.apuntes === 'string') {
      const notaId = `nota-anterior-${asignatura.id || 'sin-id'}`;
      contenidos[notaId] = sanitizarHtmlNotas(asignatura.apuntes);
      if (!(await guardarContenidoNota(CLAVE_ALMACENAMIENTO, notaId, contenidos[notaId]))) throw new Error('No se pudo guardar el contenido de una nota antigua.');
    }
    setContenidosNotas(contenidos);
    setDatos(normalizarDatos(paquete));
    setEstadoGuardado('Respaldo importado; guardando…');
  };
  const importarRespaldoLocal = async archivo => {
    if (!archivo) return;
    try {
      await aplicarDatosRespaldo(importarRespaldo(await archivo.text()));
    } catch (error) {
      setEstadoGuardado(`No se importó el respaldo: ${error.message || error}`);
    }
  };
  const desconectarGithub = () => pedirConfirmacion('Desconectar GitHub', 'Se eliminará el token guardado de forma segura. El respaldo existente en el repositorio permanece allí.', desconectarGithubReal);
  const descargarGithub = () => pedirConfirmacion('Restaurar desde GitHub', 'Los datos locales actuales serán reemplazados por la copia del repositorio privado.', async () => {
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
  });
  const reemplazarCopiaGithub = () => pedirConfirmacion('Reemplazar respaldo remoto', 'La versión actual de este equipo reemplazará el archivo de respaldo en el repositorio privado. GitHub conservará las versiones previas en el historial.', () => sincronizarGithubAhora(true));
  const agregarProyecto = () => {
    setEdicion({
      nombre: '',
      descripcion: '',
      color: 'accent'
    });
    setModal('proyecto');
  };
  const guardarProyecto = v => {
    if (!v.nombre?.trim()) return;
    if (v.id) actualizarDato('proyectos', datos.proyectos.map(p => p.id === v.id ? {
      ...p,
      ...v
    } : p));else actualizarDato('proyectos', [...datos.proyectos, {
      ...v,
      id: id(),
      bloques: []
    }]);
    setModal('');
  };
  const eliminarProyecto = proyecto => pedirConfirmacion('Eliminar proyecto', `¿Eliminar “${proyecto.nombre}” y sus bloques?`, () => setDatos(prev => ({
    ...prev,
    proyectos: prev.proyectos.filter(p => p.id !== proyecto.id)
  })));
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
    if (!v.proyectoId || !fechaValida(v.fecha)) {
      setAviso('El bloque necesita un proyecto y una fecha válida (AAAA-MM-DD).');
      return;
    }
    const newProjects = datos.proyectos.map(p => ({
      ...p,
      bloques: (p.bloques || []).filter(b => b.id !== v.id)
    }));
    const index = newProjects.findIndex(p => p.id === v.proyectoId);
    if (index < 0) return;
    newProjects[index].bloques = [...newProjects[index].bloques, {
      ...v,
      id: v.id || id(),
      dias: Math.max(1, Number(v.dias) || 1),
      fecha: v.fecha || fecha
    }];
    actualizarDato('proyectos', newProjects);
    setModal('');
  };
  const eliminarBloque = () => {
    if (edicion?.id) actualizarDato('proyectos', datos.proyectos.map(p => ({
      ...p,
      bloques: p.bloques.filter(b => b.id !== edicion.id)
    })));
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
  const agregarEventoSemanal = (date, hour) => {
    setEdicion({
      titulo: '',
      fecha: date,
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
  const moverEventoSemanal = (event, dx, dy) => {
    const d = parseFecha(event.fecha);
    d.setDate(d.getDate() + Math.round(dx / 116));
    const [hh, mm] = String(event.horaInicio || '09:00').split(':').map(Number);
    const [eh, em] = String(event.horaFin || '10:00').split(':').map(Number);
    const duration = Math.max(30, eh * 60 + em - (hh * 60 + mm));
    const start = Math.max(0, Math.min(1380, Math.round((hh * 60 + mm + dy / 52 * 60) / 30) * 30));
    const end = Math.min(1440, start + duration);
    actualizarEventoSemanal(event.id, {
      fecha: fechaKey(d),
      horaInicio: horaTexto(start),
      horaFin: horaTexto(end)
    });
  };
  const ajustarDuracionEventoSemanal = (event, minutes) => {
    const [hh, mm] = String(event.horaInicio || '09:00').split(':').map(Number);
    const end = Math.min(1440, hh * 60 + mm + minutes);
    actualizarEventoSemanal(event.id, {
      horaFin: horaTexto(end)
    });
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
  // Cada resumen anual conserva su propio año visible.
  const diasMapa = useMemo(() => crearDiasDelAnio(anioMapa, registros), [registros, anioMapa]);
  const diasTimeline = useMemo(() => crearDiasDelAnio(anioTimeline, registros), [registros, anioTimeline]);
  const c = colorProyecto;
  const diaDelAnio = (d, anio) => Math.floor((parseFecha(d) - new Date(anio, 0, 1)) / 86400000);
  // Paneles visibles de la pantalla principal.
  const tarjetaEstadistica = (title, value, Icon, color) => <View style={[C.panel, {
    flex: 1,
    minWidth: compacto ? 96 : 110,
    padding: compacto ? 8 : 10,
    borderRadius: 14
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5
    }}><Icon size={12} color={color} /><Text numberOfLines={2} style={{
        flexShrink: 1,
        fontSize: 9,
        lineHeight: 10,
        color: T.muted,
        fontWeight: '600'
      }}>{title}</Text></View><Text numberOfLines={1} style={{
      fontSize: compacto ? 14 : 15,
      fontWeight: '800',
      color: T.text,
      marginTop: 5
    }}>{value}</Text></View>;
  const stats = <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  }}>{tarjetaEstadistica('Tiempo acumulado año', formatearAcumulado(tiemposAcumulados.anio), CalendarDays, T.accent)}{tarjetaEstadistica('Tiempo acumulado mes', formatearAcumulado(tiemposAcumulados.mes), CalendarDays, T.accent2)}{tarjetaEstadistica('Tiempo acumulado semana', formatearAcumulado(tiemposAcumulados.semana), Clock3, T.orange)}{tarjetaEstadistica('Tiempo acumulado día', formatearAcumulado(tiemposAcumulados.dia), Clock3, T.pink)}{tarjetaEstadistica('Racha', `${calcularRacha(registros)} días`, Flame, T.accent2)}</View>;
  const resumenEstudio = <PanelResumenEstudio T={T} C={C} compacto={compacto} elementos={[{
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
  }, {
    titulo: 'Asignatura que requiere más atención',
    valor: asignaturaMasAtencion?.nombre || 'Sin datos',
    detalle: asignaturaMasAtencion?.segundos ? `${formatearAcumulado(asignaturaMasAtencion.segundos)} estudiados` : 'Sin tiempo registrado',
    color: T.pink,
    Icono: Activity
  }, {
    titulo: 'Asignatura que requiere menos atención',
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
    }}><ContenidoDeslizable clave={anioTimeline} sentido={direccionAnioTimeline.current}><View style={{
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
              })}{p.bloques.filter(b => String(b.fecha).startsWith(String(anioTimeline))).map(b => <BloqueTimelineArrastrable key={b.id} block={b} project={p} T={T} enabled={datos.arrastrarHabilitado} left={diaDelAnio(b.fecha, anioTimeline) * 24} width={Math.max(1, Number(b.dias) || 1) * 24} onPress={() => abrirDetalleBloque(b, p)} onMove={delta => actualizarBloque(b.id, x => {
                const d = parseFecha(x.fecha);
                d.setDate(d.getDate() + delta);
                return {
                  ...x,
                  fecha: fechaKey(d)
                };
              })} onResize={delta => actualizarBloque(b.id, x => ({
                ...x,
                dias: Math.max(1, (Number(x.dias) || 1) + delta)
              }))} />)}</View></View>)}</View></ContenidoDeslizable></ScrollView><View style={{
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
    }}><Pressable onPress={() => actualizarDato('arrastrarHabilitado', !datos.arrastrarHabilitado)} style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5
      }}><CasillaVerificacion checked={datos.arrastrarHabilitado} T={T} /><Text style={{
          fontSize: 9,
          color: T.muted
        }}>Permitir arrastrar</Text></Pressable><Text style={{
        fontSize: 9,
        color: T.muted,
        flex: 1
      }}>Toca un día vacío para crear un bloque. Los números muestran cada día.</Text></View></View>;
  const panelSemestres = <PanelSemestres semestres={semestres} activoId={semestreActual?.id} ancho={compacto ? '100%' : 252} T={T} C={C} onSeleccionar={seleccionarSemestre} onCrear={crearSemestre} onRenombrar={renombrarSemestre} onAgregarAsignatura={agregarAsignatura} onRenombrarAsignatura={renombrarAsignatura} onEliminarAsignatura={eliminarAsignatura} onAbrirAsignatura={idAsignatura => setAsignaturaAbierta({
    asignaturaId: idAsignatura,
    notaId: null
  })} />;
  const timelineConAsignaturas = <View style={{
    flexDirection: compacto ? 'column' : 'row',
    alignItems: 'stretch',
    gap: 10
  }}><View style={{
      flex: 1,
      minWidth: 0
    }}>{timelineAnual}</View>{panelSemestres}</View>;
  function abrirDetalleBloque(b, p) {
    setSeleccion({
      ...b,
      proyecto: p
    });
    setModal('detalle');
  }
  const panelSesiones = <View style={[C.panel, {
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
      }}><TextInput defaultValue={registro.fecha || ''} onSubmitEditing={e => actualizarRegistro(registro.id, {
          fecha: e.nativeEvent.text
        })} onBlur={e => {
          if (e.nativeEvent.text !== registro.fecha) actualizarRegistro(registro.id, {
            fecha: e.nativeEvent.text
          });
        }} placeholder="AAAA-MM-DD" style={{
          width: 89,
          color: T.muted,
          fontSize: 9,
          padding: 4,
          backgroundColor: T.panel2,
          borderRadius: 5
        }} /><Text style={{
          flex: 1,
          color: T.text,
          fontSize: 9
        }} numberOfLines={1}>{proyectos.find(p => p.id === registro.proyectoId)?.nombre || datos.tareas.find(t => t.id === registro.tareaId)?.texto || 'Sesión de estudio'}</Text><TextInput key={`${registro.id}-${registro.segundos}`} defaultValue={String(Math.max(1, Math.round((registro.segundos || (registro.minutos || 0) * 60) / 60)))} keyboardType="number-pad" onSubmitEditing={e => actualizarRegistro(registro.id, {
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
        }}><Trash2 size={12} color={T.danger} /></Pressable></View>)}</View>)}</ScrollView></View>;

  const panelTareas = <View style={[C.panel, {
    padding: 16
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 9
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '700',
          color: T.text
        }}>Tareas · {new Intl.DateTimeFormat('es', {
            day: 'numeric',
            month: 'short'
          }).format(dia)}</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>{tareasDia.filter(t => t.hecha).length}/{tareasDia.length} completadas</Text></View><Pressable onPress={() => {
        setEdicion({
          texto: '',
          minutos: 25,
          asignaturaId: null
        });
        setModal('tarea');
      }} style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3
      }}><Plus size={15} color={T.accent} /><Text style={{
          fontSize: 11,
          color: T.accent,
          fontWeight: '700'
        }}>Nueva</Text></Pressable></View>{tareasDia.map(t => <View key={t.id} style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderColor: T.line
    }}><Pressable onPress={() => alternarTarea(t)} style={{
        width: 18,
        height: 18,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: t.hecha ? T.accent : T.line,
        backgroundColor: t.hecha ? T.accent : 'transparent',
        alignItems: 'center',
        justifyContent: 'center'
      }}>{t.hecha && <Check size={12} color="white" />}</Pressable><Text numberOfLines={2} style={{
        flex: 1,
        color: t.hecha ? T.muted : T.text,
        fontSize: 11,
        textDecorationLine: t.hecha ? 'line-through' : 'none'
      }}>{t.texto}</Text><Pressable onPress={() => iniciarTemporizador({
        tareaId: t.id,
        asignaturaId: t.asignaturaId
      }, 'countdown', t.minutos)}><Timer size={14} color={T.accent} /></Pressable><Text style={{
        color: T.muted,
        fontSize: 9
      }}>{t.minutos}m</Text><Pressable onPress={() => {
        setEdicion({
          ...t
        });
        setModal('editarTarea');
      }}><Pencil size={13} color={T.muted} /></Pressable><Pressable onPress={() => pedirConfirmacion('Eliminar tarea', `¿Eliminar “${t.texto}”?`, () => actualizarDato('tareas', datos.tareas.filter(x => x.id !== t.id)))}><X size={13} color={T.muted} /></Pressable></View>)}{!tareasDia.length && <Text style={{
      color: T.muted,
      fontSize: 11,
      paddingVertical: 8
    }}>Sin tareas para este día.</Text>}</View>;
  const panelTemporizador = <RelojEnVivo temporizador={temporizador} onTick={actualizarReloj}><View><PanelTemporizador T={T} C={C} timer={temporizadorVisible} onStart={iniciarTemporizador} onPause={pausarTemporizador} onResume={reanudarTemporizador} onStop={guardarTiempoEstudio} /><Pressable onPress={() => setModal('temporizador')} style={{
        alignSelf: 'flex-end',
        paddingHorizontal: 8,
        paddingTop: 7
      }}><Text style={{
          color: T.accent,
          fontSize: 9,
          fontWeight: '700'
        }}>Configurar cuenta atrás…</Text></Pressable></View></RelojEnVivo>;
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
    }}>{['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((d, i) => <Text key={i} style={{
        width: '14.285%',
        textAlign: 'center',
        color: T.muted,
        fontSize: 9,
        fontWeight: '700'
      }}>{d}</Text>)}</View><ContenidoDeslizable clave={`${mesCalendario.getFullYear()}-${mesCalendario.getMonth()}`} sentido={direccionMes.current}><CuadriculaCalendario dia={mesCalendario} selectedDate={dia} T={T} datos={datos} onSelect={d => {
        setDia(d);
      }} /></ContenidoDeslizable></View>;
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
  // Vista semanal independiente de los bloques del timeline anual.
  const vistaSemanal = <View style={[C.panel, {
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
      }}><BotonNavegacion sentido={-1} T={T} accessibilityLabel="Semana anterior" onPress={() => moverSemana(-7)}><ChevronLeft size={18} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel="Semana siguiente" onPress={() => moverSemana(7)}><ChevronRight size={18} color={T.text} /></BotonNavegacion></View></View><ScrollView horizontal showsHorizontalScrollIndicator><ContenidoDeslizable clave={fechaKey(semanaInicio)} sentido={direccionSemana.current}><View><View style={{
            flexDirection: 'row',
            paddingLeft: 46
          }}>{diasSemana.map((d, i) => {
              const key = fechaKey(d);
              return <Pressable key={key} onPress={() => {
                setDia(d);
                setAnioTimeline(d.getFullYear());
              }} style={{
                width: 112,
                alignItems: 'center',
                paddingVertical: 8,
                borderBottomWidth: 2,
                borderColor: fecha === key ? T.accent : T.line
              }}><Text style={{
                  fontSize: 10,
                  color: fecha === key ? T.accent : T.muted,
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
              width: 46
            }} /><View style={{
              flexDirection: 'row',
              gap: 4,
              paddingVertical: 6
            }}>{diasSemana.map(d => {
                const key = fechaKey(d);
                const list = (datos.eventosSemana || []).filter(e => e.fecha === key && !e.horaInicio);
                return <View key={key} style={{
                  width: 108,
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
              width: 46
            }}>{horasDia.map(h => <View key={h} style={{
                height: 52,
                justifyContent: 'flex-start'
              }}><Text style={{
                  fontSize: 9,
                  color: T.muted,
                  marginTop: -6
                }}>{pad(h)}:00</Text></View>)}</View>{diasSemana.map(d => {
              const key = fechaKey(d);
              const eventos = (datos.eventosSemana || []).filter(e => e.fecha === key && e.horaInicio);
              return <View key={key} style={{
                width: 112,
                height: horasDia.length * 52,
                position: 'relative',
                borderLeftWidth: 1,
                borderColor: T.line
              }}>{horasDia.map(h => <Pressable key={h} onPress={() => agregarEventoSemanal(key, h)} style={{
                  height: 52,
                  borderTopWidth: 1,
                  borderColor: T.line + '99'
                }} />)}{eventos.map(e => {
                  const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
                  const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
                  const top = (sh + sm / 60) * 52;
                  const height = Math.max(24, (eh + em / 60 - (sh + sm / 60)) * 52);
                  if (top < 0 || top >= horasDia.length * 52) return null;
                  return <EventoSemanalArrastrable key={e.id} evento={e} T={T} top={top} height={Math.min(height, horasDia.length * 52 - top)} onSelect={() => {
                    setEdicion({
                      ...e
                    });
                    setModal('eventoSemana');
                  }} onMove={(dx, dy) => moverEventoSemanal(e, dx, dy)} onResize={minutes => ajustarDuracionEventoSemanal(e, minutes)} />;
                })}</View>;
            })}</View></View></ContenidoDeslizable></ScrollView><Text style={{
      fontSize: 9,
      color: T.muted,
      marginTop: 8
    }}>Eventos semanales independientes del timeline. Pulsa una franja para agregar uno.</Text></View>;

  const distribucionActual = datos.distribucion || 'clasica';
  const propiedadesConfiguracion = {
    T,
    C,
    paletas: PALETAS,
    tema: datos.tema,
    distribucion: distribucionActual,
    respaldoRef: entradaRespaldoRef,
    alCambiarTema: nombre => actualizarDato('tema', nombre),
    alCambiarDistribucion: nombre => actualizarDato('distribucion', nombre),
    alExportarRespaldo: exportarRespaldoLocal,
    alImportarRespaldo: importarRespaldoLocal,
    github: {
      estado: estadoGithub,
      token: tokenGithub,
      mensaje: mensajeGithub,
      sincronizando: sincronizandoGithub,
      conflicto: conflictoGithub,
      automatico: datos.sincronizacionGithub,
      alCambiarToken: setTokenGithub,
      alConectar: conectarGithub,
      alCambiarAutomatico: () => actualizarDato('sincronizacionGithub', !datos.sincronizacionGithub),
      alSubir: () => sincronizarGithubAhora(false),
      alRestaurar: descargarGithub,
      alReemplazar: reemplazarCopiaGithub,
      alDesconectar: desconectarGithub
    }
  };
  const contenidoDistribucion = distribucionActual === 'agenda'
    ? <View style={{ gap: 12 }}>
      {timelineConAsignaturas}
      <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 12, alignItems: 'stretch' }}>
        <View style={{ flex: 1, minWidth: 0, gap: 12 }}>{mapaCalor}{vistaSemanal}</View>
        <View style={{ flex: 1, minWidth: 0, gap: 12 }}>{panelTemporizador}{panelTareas}</View>
        <View style={{ flex: 1, minWidth: 0, gap: 12 }}>{graficaSemanal}{calendarioPanel}{panelSesiones}</View>
      </View>
    </View>
    : distribucionActual === 'enfoque'
      ? <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 12, alignItems: 'stretch' }}>
        <View style={{ flex: compacto ? undefined : .82, minWidth: 0, gap: 12 }}>{panelTemporizador}{panelTareas}{calendarioPanel}</View>
        <View style={{ flex: compacto ? undefined : 1.55, minWidth: 0, gap: 12 }}>{timelineConAsignaturas}{mapaCalor}{vistaSemanal}{graficaSemanal}{panelSesiones}</View>
      </View>
      : <View style={{ flexDirection: compacto ? 'column' : 'row', gap: 12 }}>
        <View style={{ flex: 1.65, minWidth: 0, gap: 12 }}>{timelineConAsignaturas}{mapaCalor}{vistaSemanal}</View>
        <View style={{ flex: compacto ? undefined : .72, minWidth: 0, gap: 12 }}>{panelTemporizador}{panelTareas}{graficaSemanal}{calendarioPanel}{panelSesiones}</View>
      </View>;

  // El diseño seleccionado reordena los mismos paneles, sin duplicarlos.
  const tablero = <ScrollView contentContainerStyle={{
    padding: compacto ? 12 : 20,
    gap: 12,
    paddingBottom: 32
  }} showsVerticalScrollIndicator>{stats}<Text style={{
      color: T.muted,
      fontSize: 9,
      alignSelf: 'flex-end',
      marginTop: -7
    }}>{estadoGuardado}</Text>{!cargaSegura && !cargando ? <View style={[C.panel, {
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
          const respaldo = await leerUltimaVersionValida();
          if (respaldo?.datos) {
            setDatos(normalizarDatos(respaldo.datos));
            setCargaSegura(true);
            setEstadoGuardado('Versión anterior recuperada');
          } else setEstadoGuardado('No hay una versión válida disponible.');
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
          }}>Continuar vacío…</Text></Pressable></View></View> : null}{resumenEstudio}{contenidoDistribucion}</ScrollView>;
  const asignaturaEnVista = asignaturaAbierta ? semestres.flatMap(s => (s.asignaturas || []).map(a => ({
    ...a,
    semestre: s
  }))).find(a => a.id === asignaturaAbierta.asignaturaId) : null;
  const notasAsignatura = Array.isArray(asignaturaEnVista?.notas) ? asignaturaEnVista.notas : asignaturaEnVista?.apuntes ? [{
    id: 'nota-anterior',
    titulo: 'Apuntes',
    contenido: asignaturaEnVista.apuntes
  }] : [];
  const carpetasAsignatura = Array.isArray(asignaturaEnVista?.carpetas) ? asignaturaEnVista.carpetas : [];
  const ordenArbol = asignaturaEnVista?.ordenArbol || 'manual';
  const compararCreacion = (a, b) => (Number(a.creadoEn) || 0) - (Number(b.creadoEn) || 0);
  const ordenarArbol = elementos => [...elementos].sort((a, b) => ordenArbol === 'recientes' ? compararCreacion(b, a) : ordenArbol === 'antiguas' ? compararCreacion(a, b) : ordenArbol === 'az' ? String(a.titulo || a.nombre || '').localeCompare(String(b.titulo || b.nombre || ''), 'es') : 0);
  const carpetasOrdenadas = ordenarArbol(carpetasAsignatura);
  const notasOrdenadas = ordenarArbol(notasAsignatura);
  const notasVisibles = notasAsignatura.filter(n => (n.carpetaId || null) === (asignaturaAbierta?.carpetaId || null));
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
  const actualizarContenidoNota = contenido => {
    const notaId = notaActiva?.id;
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
        setEstadoGuardado('Nota guardada');
      } catch (error) {
        console.error('Error al guardar nota:', error);
        setEstadoGuardado(`Error al guardar nota: ${error.message || error}`);
      }
    }, 350);
  };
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
  const pantalla = asignaturaEnVista ? <PantallaApuntes {...propsApuntes} /> : tablero;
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
    iniciarTemporizador,
    modal,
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
  return <SafeAreaView style={C.root} onLayout={e => setAncho(e.nativeEvent.layout.width)}><StatusBar barStyle={['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla'].includes(datos.tema) ? 'dark-content' : 'light-content'} backgroundColor={T.bg} /><View style={{
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingHorizontal: 12,
      backgroundColor: T.bg,
      borderBottomWidth: 1,
      borderColor: T.line
    }}><Pressable onPress={() => setConfiguracionAbierta(true)} accessibilityRole="button" accessibilityLabel="Abrir configuración" title="Configuración" style={{
      width: 38,
      height: 38,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      backgroundColor: T.panel,
      borderWidth: 1,
      borderColor: T.line,
      shadowColor: '#000',
      shadowOpacity: 0.16,
      shadowRadius: 10,
      elevation: 5
    }}><Menu size={18} color={T.text} /></Pressable></View><View style={{ flex: 1, minWidth: 0 }}>{pantalla}</View><Modal transparent visible={configuracionAbierta} animationType="fade" onRequestClose={() => setConfiguracionAbierta(false)}>
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#0009' }}>
        <Pressable onPress={() => setConfiguracionAbierta(false)} accessibilityLabel="Cerrar configuración" style={{ flex: 1 }} />
        <Pressable className="study-settings-drawer" onPress={evento => evento.stopPropagation()} style={{
          width: Math.min(440, Math.max(300, ancho * 0.92)),
          maxWidth: '94%',
          height: '100%',
          backgroundColor: T.bg,
          borderLeftWidth: 1,
          borderColor: T.line,
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 24,
          elevation: 16
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 15, backgroundColor: T.panel, borderBottomWidth: 1, borderColor: T.line }}>
            <View><Text style={{ color: T.text, fontSize: 15, fontWeight: '800' }}>Configuración</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 3 }}>Apariencia, distribución y sincronización</Text></View>
            <Pressable onPress={() => setConfiguracionAbierta(false)} accessibilityRole="button" accessibilityLabel="Cerrar panel de configuración" style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><X size={16} color={T.text} /></Pressable>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 28 }} showsVerticalScrollIndicator>
            <PanelConfiguracion {...propiedadesConfiguracion} />
          </ScrollView>
        </Pressable>
      </View>
    </Modal><ModalesInicio {...propsModales} /></SafeAreaView>;
}
