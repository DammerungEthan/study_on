import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Dimensions, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Flame, Folder, FolderPlus, GripVertical, ListTodo, Pencil, Play, Plus, RotateCcw, Timer, Trash2, X } from 'lucide-react-native';
import { colorProyecto, diaInicial, fechaKey, horaTexto, id, inicial, CLAVE_ALMACENAMIENTO, pad, PALETAS, parseFecha } from '../datos/constantes';
import { calcularRacha } from '../datos/estadisticas';
import { CasillaVerificacion, BotonIcono, BotonNavegacion, ContenidoDeslizable } from '../componentes/ElementosBase';
import { CuadriculaCalendario } from '../componentes/Calendario';
import { BloqueTimelineArrastrable, EventoSemanalArrastrable } from '../componentes/BloquesArrastrables';
import { DetalleBloque, EditorBloque, EditorEventoSemana, EditorProyecto, EditorTarea } from '../componentes/Editores';
import { PanelTemporizador, ConfigurarTemporizador } from '../componentes/Temporizador';
import { PanelSemestres } from '../componentes/Semestres';
import { COLORES_HOJA, EditorNotas } from '../componentes/EditorNotas';

const milisegundosTranscurridos = (temporizador, ahora = Date.now()) => {
  if (!temporizador) return 0;
  const tramoActivo = temporizador.running && temporizador.inicioTramo
    ? Math.max(0, ahora - temporizador.inicioTramo)
    : 0;
  return Math.max(0, (temporizador.tiempoAcumuladoMs || 0) + tramoActivo);
};

const lunesDeSemana = fecha => {
  const lunes = new Date(fecha);
  lunes.setHours(0, 0, 0, 0);
  lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7);
  return lunes;
};

const crearDiasDelAnio = (anio, registros) => {
  const porFecha = {};
  registros.forEach(r => porFecha[r.fecha] = (porFecha[r.fecha] || 0) + (r.segundos ?? (r.minutos || 0) * 60));
  const dias = [];
  for (let d = new Date(anio, 0, 1); d <= new Date(anio, 11, 31); d.setDate(d.getDate() + 1)) {
    const key = fechaKey(d);
    dias.push({ key, seconds: porFecha[key] || 0 });
  }
  return dias;
};

const formatearAcumulado = segundos => {
  if (segundos < 60) return `${segundos}s`;
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor(segundos % 3600 / 60);
  return horas ? `${horas}h ${pad(minutos)}m` : `${minutos}m`;
};

export default function Inicio() {
  // Estado de los datos, del día seleccionado y del periodo visible en cada vista.
  const [datos, setDatos] = useState(inicial),
    [cargando, setCargando] = useState(true),
    [dia, setDia] = useState(diaInicial),
    [anioTimeline, setAnioTimeline] = useState(() => diaInicial().getFullYear()),
    [anioMapa, setAnioMapa] = useState(() => diaInicial().getFullYear()),
    [mesCalendario, setMesCalendario] = useState(diaInicial),
    [semanaVisible, setSemanaVisible] = useState(() => lunesDeSemana(diaInicial()));
  const [modal, setModal] = useState(''),
    [edicion, setEdicion] = useState(null),
    [seleccion, setSeleccion] = useState(null),
    [busqueda, setBusqueda] = useState(''),
    [ancho, setAncho] = useState(Dimensions.get('window').width);
  const [borradorNota, setBorradorNota] = useState({ titulo: '', colorHoja: 'blanco', carpetaId: null });
  const [temporizador, setTemporizador] = useState(null);
  const [asignaturaAbierta, setAsignaturaAbierta] = useState(null);
  const [carpetasAbiertas, setCarpetasAbiertas] = useState({});
  const arrastreArbol = useRef(null);
  const soltarArbolRef = useRef(null);
  const suprimirClicArrastre = useRef(false);
  const [destinoArbol, setDestinoArbol] = useState(null);
  const [vistaArrastre, setVistaArrastre] = useState(null);
  const [elementoAnimado, setElementoAnimado] = useState(null);
  const [ahora, setAhora] = useState(Date.now);
  const referenciaTimeline = useRef(null);
  const direccionAnioTimeline = useRef(1);
  const direccionAnioMapa = useRef(1);
  const direccionMes = useRef(1);
  const direccionSemana = useRef(1);
  const colaGuardado = useRef(Promise.resolve());
  const compacto = ancho < 820;
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const fecha = fechaKey(dia);
  const tiempoMedidoMs = milisegundosTranscurridos(temporizador, ahora);
  const tiempoActualMs = temporizador?.mode === 'countdown'
    ? Math.min(tiempoMedidoMs, temporizador.durationSec * 1000)
    : tiempoMedidoMs;
  const temporizadorVisible = temporizador ? {
    ...temporizador,
    elapsedSec: Math.floor(tiempoActualMs / 1000),
    remainingSec: temporizador.mode === 'countdown'
      ? Math.max(0, Math.ceil((temporizador.durationSec * 1000 - tiempoActualMs) / 1000))
      : 0
  } : null;
  const C = StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: T.bg
    },
    panel: {
      backgroundColor: T.panel,
      borderColor: T.line,
      borderWidth: 1,
      borderRadius: 20
    },
    subtle: {
      backgroundColor: T.panel2,
      borderRadius: 13
    },
    button: {
      backgroundColor: T.accent,
      borderRadius: 13,
      paddingHorizontal: 14,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7
    },
    input: {
      backgroundColor: T.input,
      borderColor: T.line,
      borderWidth: 1,
      borderRadius: 13,
      padding: 12,
      color: T.text,
      fontSize: 14
    }
  });
  // Carga inicial y persistencia local en el orden de los cambios.
  useEffect(() => {
    (async () => {
      try {
        const raw = (await AsyncStorage.getItem(CLAVE_ALMACENAMIENTO)) || (await AsyncStorage.getItem('study-on-local-v1'));
        if (raw) {
          const saved = JSON.parse(raw);
          const semestresGuardados = (saved.semestres || []).map(s => ({
            ...s,
            id: s.id || id(),
            nombre: s.nombre || 'Semestre',
            asignaturas: (s.asignaturas || []).map(a => typeof a === 'string' ? {
              id: id(),
              nombre: a
            } : {
              ...a,
              id: a.id || id(),
              nombre: a.nombre || 'Asignatura',
              notas: Array.isArray(a.notas) ? a.notas.map(n => ({ ...n, id: n.id || id(), titulo: typeof n.titulo === 'string' ? n.titulo : 'Nota', contenido: typeof n.contenido === 'string' ? n.contenido : '', carpetaId: typeof n.carpetaId === 'string' ? n.carpetaId : null })) : undefined,
              carpetas: Array.isArray(a.carpetas) ? a.carpetas.map(c => ({ ...c, id: c.id || id(), nombre: typeof c.nombre === 'string' ? c.nombre : 'Carpeta' })) : []
            })
          }));
          setDatos({
            ...inicial,
            ...saved,
            tema: PALETAS[saved.tema] ? saved.tema : inicial.tema,
            proyectos: (saved.proyectos || []).map(p => ({
              ...p,
              bloques: (p.bloques || []).map(b => ({
                ...b,
                dias: b.dias || 1,
                subtareas: b.subtareas || []
              }))
            })),
            registros: saved.registros || [],
            semestres: semestresGuardados,
            semestreActivoId: semestresGuardados.length ? semestresGuardados[semestresGuardados.length - 1].id : null
          });
        }
      } catch {} finally {
        setCargando(false);
      }
    })();
  }, []);
  useEffect(() => {
    if (cargando) return;
    let snapshot;
    try {
      snapshot = JSON.stringify(datos);
    } catch (error) {
      console.error('No se pudieron serializar los datos locales:', error);
      return;
    }
    colaGuardado.current = colaGuardado.current.catch(() => {}).then(() => AsyncStorage.setItem(CLAVE_ALMACENAMIENTO, snapshot));
  }, [datos, cargando]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let style = document.getElementById('study-on-scrollbars');
    if (!style) {
      style = document.createElement('style');
      style.id = 'study-on-scrollbars';
      document.head.appendChild(style);
    }
    style.textContent = `*{scrollbar-color:${T.accent} ${T.panel2};scrollbar-width:thin;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text}*::-webkit-scrollbar{width:9px;height:9px}*::-webkit-scrollbar-track{background:${T.panel2};border-radius:999px}*::-webkit-scrollbar-thumb{background:${T.accent};border:2px solid ${T.panel2};border-radius:999px}*::-webkit-scrollbar-thumb:hover{background:${T.accent2}}.study-tree-row{transition:transform 180ms cubic-bezier(.2,.8,.2,1),opacity 180ms ease,background-color 180ms ease,box-shadow 180ms ease}.study-tree-row:hover{transform:translateX(2px)}.study-tree-row.is-target{transform:scale(1.015);box-shadow:0 0 0 2px ${T.accent}66}.study-tree-row.is-moving{opacity:.34;transform:scale(.97)}.study-tree-row.is-arrived{animation:study-tree-arrive 560ms cubic-bezier(.2,.8,.2,1)}@keyframes study-tree-arrive{0%{transform:translateY(-5px) scale(.97);box-shadow:0 0 0 2px ${T.accent}88}65%{transform:translateY(1px) scale(1.01)}100%{transform:translateY(0) scale(1);box-shadow:0 0 0 0 ${T.accent}00}}`;
  }, [T]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const moverPuntero = e => {
      const arrastre = arrastreArbol.current;
      if (!arrastre) return;
      if (Math.abs(e.clientX - arrastre.x) + Math.abs(e.clientY - arrastre.y) > 6) {
        arrastre.movido = true;
        setVistaArrastre({ x: e.clientX, y: e.clientY, tipo: arrastre.tipo, nombre: arrastre.nombre });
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
  }, [anioTimeline]);
  useEffect(() => {
    if (!temporizador?.running) return;
    const tick = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [temporizador?.running]);
  useEffect(() => {
    if (temporizadorVisible?.running && temporizadorVisible.mode === 'countdown' && temporizadorVisible.remainingSec === 0) guardarTiempoEstudio();
  }, [temporizadorVisible?.remainingSec, temporizadorVisible?.running]);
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
  const renombrarSemestre = (semestreId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? { ...s, nombre } : s));
  const agregarAsignatura = (semestreId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    asignaturas: [...(s.asignaturas || []), { id: id(), nombre }]
  } : s));
  const renombrarAsignatura = (semestreId, asignaturaId, nombre) => actualizarDato('semestres', (datos.semestres || []).map(s => s.id === semestreId ? {
    ...s,
    asignaturas: s.asignaturas.map(a => a.id === asignaturaId ? { ...a, nombre } : a)
  } : s));
  const eliminarAsignatura = (semestreId, asignaturaId) => setDatos(prev => ({
    ...prev,
    semestres: (prev.semestres || []).map(s => s.id === semestreId ? {
      ...s,
      asignaturas: s.asignaturas.filter(a => a.id !== asignaturaId)
    } : s),
    proyectos: (prev.proyectos || []).map(p => p.asignaturaId === asignaturaId ? { ...p, asignaturaId: null } : p),
    tareas: (prev.tareas || []).map(t => t.asignaturaId === asignaturaId ? { ...t, asignaturaId: null } : t),
    registros: (prev.registros || []).map(r => r.asignaturaId === asignaturaId ? { ...r, asignaturaId: null } : r)
  }));
  // Datos derivados y operaciones que mantienen sincronizadas las sesiones.
  const proyectos = (datos.proyectos || []).map(p => ({
    ...p,
    bloques: p.bloques || []
  }));
  const tareasDia = datos.tareas.filter(t => t.fecha === fecha);
  const registros = datos.registros || [];
  const semestres = datos.semestres || [];
  const semestreActual = semestres.find(s => s.id === datos.semestreActivoId) || semestres[semestres.length - 1] || null;
  const asignaturas = semestreActual?.asignaturas || [];
  const segundosEnCurso = Math.floor(tiempoActualMs / 1000);
  const hoy = fechaKey(new Date());
  const hoyDate = parseFecha(hoy);
  const inicioSemanaActual = lunesDeSemana(hoyDate);
  const finSemanaActual = new Date(inicioSemanaActual);
  finSemanaActual.setDate(finSemanaActual.getDate() + 6);
  const rangosEstudio = {
    anio: [fechaKey(new Date(hoyDate.getFullYear(), 0, 1)), fechaKey(new Date(hoyDate.getFullYear(), 11, 31))],
    mes: [fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth(), 1)), fechaKey(new Date(hoyDate.getFullYear(), hoyDate.getMonth() + 1, 0))],
    semana: [fechaKey(inicioSemanaActual), fechaKey(finSemanaActual)],
    dia: [hoy, hoy]
  };
  const segundosEnRango = ([desde, hasta]) => registros.filter(r => r.fecha >= desde && r.fecha <= hasta).reduce((s, r) => s + (r.segundos ?? (r.minutos || 0) * 60), 0) + (temporizador?.target?.fecha >= desde && temporizador?.target?.fecha <= hasta ? segundosEnCurso : 0);
  const tiemposAcumulados = {
    anio: segundosEnRango(rangosEstudio.anio),
    mes: segundosEnRango(rangosEstudio.mes),
    semana: segundosEnRango(rangosEstudio.semana),
    dia: segundosEnRango(rangosEstudio.dia)
  };
  const proyectoDelTemporizador = proyectos.find(p => p.id === temporizador?.target?.proyectoId);
  const bloqueActivo = proyectos.flatMap(p => p.bloques.map(b => ({ proyecto: p, bloque: b }))).find(({ bloque }) => {
    if (!bloque.fecha) return false;
    const fin = parseFecha(bloque.fecha);
    fin.setDate(fin.getDate() + Math.max(1, Number(bloque.dias) || 1) - 1);
    return bloque.fecha <= hoy && fechaKey(fin) >= hoy;
  });
  const proyectoActual = proyectoDelTemporizador || bloqueActivo?.proyecto || null;
  const proyectosSiguientes = proyectos.flatMap(p => p.bloques.map(b => ({ proyecto: p, bloque: b }))).filter(x => x.bloque.fecha > hoy).sort((a, b) => a.bloque.fecha.localeCompare(b.bloque.fecha));
  const proyectoSiguiente = proyectosSiguientes[0]?.proyecto || null;
  const tareasSiguientes = (datos.tareas || []).filter(t => !t.hecha).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
  const tareaSiguiente = tareasSiguientes.find(t => (t.fecha || '') >= hoy) || tareasSiguientes[0] || null;
  const tiempoPorAsignatura = Object.fromEntries(asignaturas.map(a => [a.id, 0]));
  const asignaturaDeRegistro = r => r.asignaturaId || proyectos.find(p => p.id === r.proyectoId)?.asignaturaId || datos.tareas.find(t => t.id === r.tareaId)?.asignaturaId;
  registros.forEach(r => {
    const asignaturaId = asignaturaDeRegistro(r);
    if (asignaturaId && asignaturaId in tiempoPorAsignatura) tiempoPorAsignatura[asignaturaId] += r.segundos ?? (r.minutos || 0) * 60;
  });
  const asignaturaEnCurso = temporizador?.target?.asignaturaId || proyectoDelTemporizador?.asignaturaId || datos.tareas.find(t => t.id === temporizador?.target?.tareaId)?.asignaturaId;
  if (asignaturaEnCurso && asignaturaEnCurso in tiempoPorAsignatura) tiempoPorAsignatura[asignaturaEnCurso] += segundosEnCurso;
  const asignaturasOrdenadas = asignaturas.map(a => ({ ...a, segundos: tiempoPorAsignatura[a.id] || 0 })).sort((a, b) => b.segundos - a.segundos);
  const asignaturaMasAtencion = [...asignaturasOrdenadas].sort((a, b) => a.segundos - b.segundos)[0] || null;
  const asignaturaMenosAtencion = asignaturasOrdenadas[0] || null;
  const actualizarBloque = (blockId, fn) => setDatos(prev => ({
    ...prev,
    proyectos: (prev.proyectos || []).map(p => ({
      ...p,
      bloques: (p.bloques || []).map(b => b.id === blockId ? fn(b) : b)
    }))
  }));
  const iniciarTemporizador = (target = null, mode = 'stopwatch', minutes = 25) => {
    if (temporizador) return;
    setTemporizador({
      running: true,
      mode,
      elapsedSec: 0,
      tiempoAcumuladoMs: 0,
      inicioTramo: Date.now(),
      durationSec: minutes * 60,
      target: {
        ...target,
        fecha: target?.fecha || fechaKey(new Date())
      }
    });
  };
  function guardarTiempoEstudio() {
    if (!temporizador) return;
    const tiempoMs = milisegundosTranscurridos(temporizador);
    const tiempoRegistrableMs = temporizador.mode === 'countdown'
      ? Math.min(tiempoMs, temporizador.durationSec * 1000)
      : tiempoMs;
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
  const pausarTemporizador = () => setTemporizador(t => t ? {
    ...t,
    running: false,
    tiempoAcumuladoMs: milisegundosTranscurridos(t),
    inicioTramo: null
  } : t);
  const reanudarTemporizador = () => setTemporizador(t => t ? {
    ...t,
    running: true,
    inicioTramo: Date.now()
  } : t);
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
    if (!v.proyectoId) return;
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
    actualizarDato('tareas', [...datos.tareas, {
      ...v,
      id: id(),
      fecha,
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

const guardarEventoSemanal = v => {
    if (!v.titulo?.trim() || !v.fecha) return;
    let horaInicio = v.horaInicio || '09:00';
    let horaFin = v.horaFin || '10:00';
    
    // Validar formato HH:MM
    if (!validarHora(horaInicio)) horaInicio = '09:00';
    if (!validarHora(horaFin)) horaFin = '10:00';
    
    // Garantizar que horaFin sea posterior a horaInicio
    const [hi, mi] = horaInicio.split(':').map(Number);
    const [hf, mf] = horaFin.split(':').map(Number);
    const minutosInicio = hi * 60 + mi;
    const minutosFin = hf * 60 + mf;
    
    // Si horaFin <= horaInicio, swap them o usar defaults
    if (minutosFin <= minutosInicio) {
      horaInicio = '09:00';
      horaFin = '10:00';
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
    const start = Math.max(360, Math.min(1320, Math.round((hh * 60 + mm + dy / 52 * 60) / 30) * 30));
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
  const tarjetaResumen = (titulo, valor, detalle, color, Icon) => <View style={[C.panel, {
    flex: 1,
    minWidth: compacto ? 132 : 170,
    padding: 10,
    borderRadius: 14
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6
    }}><Icon size={13} color={color} /><Text numberOfLines={2} style={{
        flex: 1,
        color: T.muted,
        fontSize: 9,
        fontWeight: '700'
      }}>{titulo}</Text></View><Text numberOfLines={1} style={{
      color: T.text,
      fontSize: 11,
      fontWeight: '800',
      marginTop: 6
    }}>{valor}</Text><Text numberOfLines={1} style={{
      color: T.muted,
      fontSize: 9,
      marginTop: 2
    }}>{detalle}</Text></View>;
  const resumenEstudio = <View style={{
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7
  }}>{tarjetaResumen('Proyecto actual', proyectoActual?.nombre || 'Sin proyecto activo', proyectoActual && temporizador?.running ? 'En sesión' : bloqueActivo ? 'En curso' : 'Ahora', T.accent, BookOpen)}{tarjetaResumen('Proyecto siguiente', proyectoSiguiente?.nombre || 'Sin proyecto', proyectoSiguiente ? 'Próximo en timeline' : 'Agrega un bloque al timeline', T.accent2, BookOpen)}{tarjetaResumen('Tarea siguiente', tareaSiguiente?.texto || 'Sin tareas pendientes', tareaSiguiente ? `Para ${tareaSiguiente.fecha}` : 'Agrega una tarea', T.orange, ListTodo)}{tarjetaResumen('Asignatura que requiere más atención', asignaturaMasAtencion?.nombre || 'Sin datos', asignaturaMasAtencion?.segundos ? `${formatearAcumulado(asignaturaMasAtencion.segundos)} estudiados` : 'Sin tiempo registrado', T.pink, Activity)}{tarjetaResumen('Asignatura que requiere menos atención', asignaturaMenosAtencion?.nombre || 'Sin asignaturas', asignaturaMenosAtencion?.segundos ? `${formatearAcumulado(asignaturaMenosAtencion.segundos)} estudiados` : 'Sin sesiones aún', T.muted, Activity)}</View>;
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
        d.setDate(d.getDate() - d.getDay() + i);
        const secs = registros.filter(r => r.fecha === fechaKey(d)).reduce((a, r) => a + (r.segundos ?? (r.minutos || 0) * 60), 0);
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
          }}>{['D', 'L', 'M', 'X', 'J', 'V', 'S'][d.getDay()]}</Text></View>;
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
          }}>Bloque</Text></Pressable><Pressable onPress={agregarProyecto} style={[C.button, { paddingVertical: 9, paddingHorizontal: 10, backgroundColor: T.panel2 }]}><Plus size={14} color={T.accent} /><Text style={{ color: T.text, fontSize: 11, fontWeight: '700' }}>Proyecto</Text></Pressable></View></View>
 <ScrollView horizontal showsHorizontalScrollIndicator style={{ marginBottom: 8 }}><View style={{ flexDirection: 'row', gap: 7 }}>{proyectos.map(p => <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 9, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2, paddingHorizontal: 8, paddingVertical: 6 }}><Pressable onPress={() => { setEdicion({ ...p }); setModal('proyecto'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 5, height: 17, borderRadius: 4, backgroundColor: c(p.color, T) }} /><Text numberOfLines={1} style={{ maxWidth: 105, color: T.text, fontSize: 9, fontWeight: '700' }}>{p.nombre}</Text></Pressable><Pressable hitSlop={6} onPress={() => agregarBloque(p)}><Plus size={12} color={T.muted} /></Pressable><Pressable hitSlop={6} onPress={() => { setEdicion({ ...p }); setModal('proyecto'); }}><Pencil size={11} color={T.muted} /></Pressable></View>)}</View></ScrollView><ScrollView ref={referenciaTimeline} horizontal showsHorizontalScrollIndicator style={{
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
          borderColor: T.line,
        }}><View style={{ width: 44, justifyContent: 'center', paddingRight: 4 }}><Text numberOfLines={1} style={{ fontSize: 9, color: T.muted }}>{p.nombre}</Text></View><View style={{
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
  const panelSemestres = <PanelSemestres semestres={semestres} activoId={semestreActual?.id} ancho={compacto ? '100%' : 252} T={T} C={C} onSeleccionar={seleccionarSemestre} onCrear={crearSemestre} onRenombrar={renombrarSemestre} onAgregarAsignatura={agregarAsignatura} onRenombrarAsignatura={renombrarAsignatura} onEliminarAsignatura={eliminarAsignatura} onAbrirAsignatura={idAsignatura => setAsignaturaAbierta({ asignaturaId: idAsignatura, notaId: null })} />;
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
        }}>Nueva</Text></Pressable></View>{tareasDia.filter(t => !busqueda || t.texto.toLowerCase().includes(busqueda.toLowerCase())).map(t => <View key={t.id} style={{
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
      }}><Pencil size={13} color={T.muted} /></Pressable><Pressable onPress={() => actualizarDato('tareas', datos.tareas.filter(x => x.id !== t.id))}><X size={13} color={T.muted} /></Pressable></View>)}{!tareasDia.length && <Text style={{
      color: T.muted,
      fontSize: 11,
      paddingVertical: 8
    }}>Sin tareas para este día.</Text>}</View>;
  const panelTemporizador = <PanelTemporizador T={T} C={C} timer={temporizadorVisible} onStart={iniciarTemporizador} onPause={pausarTemporizador} onResume={reanudarTemporizador} onStop={guardarTiempoEstudio} />;
  const panelProyectos = <View style={[C.panel, {
    padding: 16
  }]}><View style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8
    }}><View><Text style={{
          fontSize: 14,
          fontWeight: '700',
          color: T.text
        }}>Proyectos</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>Tus espacios de estudio</Text></View><Pressable onPress={agregarProyecto}><Plus size={16} color={T.accent} /></Pressable></View>{proyectos.map((p, i) => <View key={p.id} style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
      paddingVertical: 9,
      borderTopWidth: i ? 1 : 0,
      borderColor: T.line
    }}><View style={{
        width: 8,
        height: 30,
        borderRadius: 5,
        backgroundColor: c(p.color, T)
      }} /><View style={{
        flex: 1
      }}><Text style={{
          color: T.text,
          fontSize: 11,
          fontWeight: '700'
        }}>{p.nombre}</Text><Text style={{
          color: T.muted,
          fontSize: 9,
          marginTop: 2
        }}>{p.bloques.length} bloques</Text></View><Pressable onPress={() => {
        setEdicion({
          ...p
        });
        setModal('proyecto');
      }}><Pencil size={13} color={T.muted} /></Pressable><Pressable onPress={() => agregarBloque(p)}><Plus size={14} color={T.muted} /></Pressable><Pressable onPress={() => Alert.alert('Eliminar proyecto', `¿Eliminar ${p.nombre} y sus bloques?`, [{
        text: 'Cancelar'
      }, {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => actualizarDato('proyectos', datos.proyectos.filter(x => x.id !== p.id))
      }])}><Trash2 size={13} color={T.danger} /></Pressable></View>)}</View>;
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
          const d = new Date(mesCalendario);
          d.setMonth(d.getMonth() - 1);
          setMesCalendario(d);
        }}><ChevronLeft size={17} color={T.text} /></BotonNavegacion><BotonNavegacion sentido={1} T={T} accessibilityLabel="Mes siguiente" onPress={() => {
          direccionMes.current = 1;
          const d = new Date(mesCalendario);
          d.setMonth(d.getMonth() + 1);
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
    length: 17
  }, (_, i) => i + 6);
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
            return <Pressable key={key} onPress={() => setDia(d)} style={{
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
                const top = (sh + sm / 60 - 6) * 52;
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
  // Distribución: timelineAnual y mapa a la izquierda; gestión y calendario a la derecha.
  const tablero = <ScrollView contentContainerStyle={{
    padding: compacto ? 12 : 20,
    gap: 12,
    paddingBottom: 32
  }} showsVerticalScrollIndicator>{stats}{resumenEstudio}<View style={{
      flexDirection: compacto ? 'column' : 'row',
      gap: 12
    }}><View style={{
        flex: 1.65,
        gap: 12
      }}>{timelineConAsignaturas}{mapaCalor}{vistaSemanal}</View><View style={{
        flex: compacto ? undefined : .72,
        gap: 12
      }}>{panelTemporizador}{panelTareas}{graficaSemanal}{calendarioPanel}</View></View><View style={{
      gap: 12
    }}><View style={[C.panel, {
        padding: 15
      }]}><Text style={{
          fontSize: 13,
          fontWeight: '700',
          color: T.text
        }}>Tema de color</Text><ScrollView horizontal showsHorizontalScrollIndicator style={{
          marginTop: 10
        }}><View style={{
            flexDirection: 'row',
            gap: 8
          }}>{Object.entries(PALETAS).map(([name, p]) => <Pressable key={name} onPress={() => actualizarDato('tema', name)} style={{
              width: 92,
              padding: 8,
              borderRadius: 11,
              borderWidth: datos.tema === name ? 2 : 1,
              borderColor: datos.tema === name ? p.accent : T.line,
              backgroundColor: p.bg
            }}><View style={{
                height: 18,
                flexDirection: 'row',
                gap: 4
              }}>{[p.accent, p.accent2, p.orange, p.pink].map((co, i) => <View key={i} style={{
                  height: 12,
                  width: 12,
                  borderRadius: 4,
                  backgroundColor: co
                }} />)}</View><Text numberOfLines={1} style={{
                color: p.text,
                fontSize: 9,
                fontWeight: '700',
                marginTop: 5
              }}>{name}</Text></Pressable>)}</View></ScrollView></View></View></ScrollView>;
  const asignaturaEnVista = asignaturaAbierta ? semestres.flatMap(s => (s.asignaturas || []).map(a => ({ ...a, semestre: s }))).find(a => a.id === asignaturaAbierta.asignaturaId) : null;
  const notasAsignatura = Array.isArray(asignaturaEnVista?.notas) ? asignaturaEnVista.notas : (asignaturaEnVista?.apuntes ? [{ id: 'nota-anterior', titulo: 'Apuntes', contenido: asignaturaEnVista.apuntes }] : []);
  const carpetasAsignatura = Array.isArray(asignaturaEnVista?.carpetas) ? asignaturaEnVista.carpetas : [];
  const ordenArbol = asignaturaEnVista?.ordenArbol || 'manual';
  const compararCreacion = (a, b) => (Number(a.creadoEn) || 0) - (Number(b.creadoEn) || 0);
  const ordenarArbol = elementos => [...elementos].sort((a, b) => ordenArbol === 'recientes' ? compararCreacion(b, a) : ordenArbol === 'antiguas' ? compararCreacion(a, b) : ordenArbol === 'az' ? String(a.titulo || a.nombre || '').localeCompare(String(b.titulo || b.nombre || ''), 'es') : 0);
  const carpetasOrdenadas = ordenarArbol(carpetasAsignatura);
  const notasOrdenadas = ordenarArbol(notasAsignatura);
  const notasVisibles = notasAsignatura.filter(n => (n.carpetaId || null) === (asignaturaAbierta?.carpetaId || null));
  const notaActiva = notasVisibles.find(n => n.id === asignaturaAbierta?.notaId) || null;
  const actualizarAsignaturaAbierta = cambios => {
    const asignaturaId = asignaturaEnVista?.id;
    const semestreId = asignaturaEnVista?.semestre?.id;
    if (!asignaturaId || !semestreId) return;
    setDatos(prev => ({ ...prev, semestres: (prev.semestres || []).map(s => s.id === semestreId ? { ...s, asignaturas: (s.asignaturas || []).map(a => a.id === asignaturaId ? { ...a, ...cambios } : a) } : s) }));
  };
  const guardarNotasAsignatura = notas => actualizarAsignaturaAbierta({ notas, apuntes: undefined });
  const guardarCarpetasAsignatura = carpetas => actualizarAsignaturaAbierta({ carpetas });
  const guardarOrdenArbol = orden => actualizarAsignaturaAbierta({ ordenArbol: orden });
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
      setElementoAnimado({ tipo, id: origen.id });
      setTimeout(() => setElementoAnimado(null), 650);
      actualizarAsignaturaAbierta({ carpetas: reordenarElementos(carpetasAsignatura, origen.id, idDestino), ordenArbol: 'manual' });
      return;
    }
    if ((origen.carpetaId || null) !== (carpetaId || null)) return;
    const grupo = notasAsignatura.filter(n => (n.carpetaId || null) === (carpetaId || null));
    const reordenadas = reordenarElementos(grupo, origen.id, idDestino);
    if (reordenadas === grupo || reordenadas.every((nota, indice) => nota.id === grupo[indice]?.id)) return;
    setElementoAnimado({ tipo, id: origen.id });
    setTimeout(() => setElementoAnimado(null), 650);
    let indice = 0;
    const notas = notasAsignatura.map(n => (n.carpetaId || null) === (carpetaId || null) ? reordenadas[indice++] : n);
    actualizarAsignaturaAbierta({ notas, apuntes: undefined, ordenArbol: 'manual' });
  };
  soltarArbolRef.current = soltarEnElemento;
  const iniciarArrastre = (tipo, elemento, carpetaId = null) => e => {
    if (Platform.OS !== 'web' || e.button !== 0) return;
    e.preventDefault?.();
    arrastreArbol.current = { tipo, id: elemento.id, carpetaId, nombre: elemento.titulo || elemento.nombre || 'Elemento', x: e.clientX, y: e.clientY, movido: false, destino: null };
    suprimirClicArrastre.current = false;
  };
  const propsDestinoArrastre = (tipo, elemento, carpetaId = null) => ({
    onMouseEnter: () => {
      const arrastre = arrastreArbol.current;
      if (!arrastre || arrastre.tipo !== tipo || arrastre.id === elemento.id) return;
      if (tipo === 'nota' && (arrastre.carpetaId || null) !== (carpetaId || null)) return;
      arrastre.destino = { id: elemento.id, carpetaId };
      setDestinoArbol({ tipo, id: elemento.id });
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
    const carpeta = { id: id(), nombre: `Carpeta ${carpetasAsignatura.length + 1}`, creadoEn: Date.now() };
    guardarCarpetasAsignatura([...carpetasAsignatura, carpeta]);
    setCarpetasAbiertas(actual => ({ ...actual, [carpeta.id]: true }));
    setAsignaturaAbierta(actual => ({ ...actual, carpetaId: carpeta.id, notaId: null }));
  };
  const renombrarCarpetaAsignatura = (carpetaId, nombre) => guardarCarpetasAsignatura(carpetasAsignatura.map(c => c.id === carpetaId ? { ...c, nombre } : c));
  const eliminarCarpetaAsignatura = carpetaId => {
    actualizarDato('semestres', semestres.map(s => s.id === asignaturaEnVista.semestre.id ? { ...s, asignaturas: s.asignaturas.map(a => a.id === asignaturaEnVista.id ? { ...a, carpetas: carpetasAsignatura.filter(c => c.id !== carpetaId), notas: notasAsignatura.map(n => n.carpetaId === carpetaId ? { ...n, carpetaId: null } : n), apuntes: undefined } : a) } : s));
    setAsignaturaAbierta(actual => ({ ...actual, carpetaId: null, notaId: null }));
  };
  const abrirFormularioNota = (carpetaId = asignaturaAbierta?.carpetaId || null) => {
    const destinoCarpeta = typeof carpetaId === 'string' && carpetasAsignatura.some(c => c.id === carpetaId) ? carpetaId : null;
    setBorradorNota({ titulo: `Nota ${notasAsignatura.length + 1}`, colorHoja: 'blanco', carpetaId: destinoCarpeta });
    setModal('nuevaNota');
  };
  const crearNotaAsignatura = () => {
    const destinoCarpeta = typeof borradorNota.carpetaId === 'string' && carpetasAsignatura.some(c => c.id === borradorNota.carpetaId) ? borradorNota.carpetaId : null;
    const titulo = borradorNota.titulo.trim();
    if (!titulo) return;
    const nota = { id: id(), titulo, contenido: '', colorHoja: borradorNota.colorHoja || 'blanco', carpetaId: destinoCarpeta, creadoEn: Date.now() };
    guardarNotasAsignatura([...notasAsignatura, nota]);
    setAsignaturaAbierta(actual => ({ ...actual, carpetaId: destinoCarpeta, notaId: nota.id }));
    setModal('');
  };
  const actualizarNotaActiva = cambios => guardarNotasAsignatura(notasAsignatura.map(n => n.id === notaActiva?.id ? { ...n, ...cambios } : n));
  const eliminarNotaActiva = () => {
    const restantes = notasVisibles.filter(n => n.id !== notaActiva?.id);
    guardarNotasAsignatura(notasAsignatura.filter(n => n.id !== notaActiva?.id));
    setAsignaturaAbierta(actual => ({ ...actual, notaId: restantes[0]?.id || null }));
  };
  let pantalla = asignaturaEnVista ? <View style={{ flex: 1, paddingHorizontal: compacto ? 7 : 12, paddingTop: 0, paddingBottom: compacto ? 7 : 12 }}><View style={[C.panel, { flex: 1, paddingHorizontal: compacto ? 9 : 12, paddingTop: compacto ? 6 : 8, paddingBottom: compacto ? 9 : 12, gap: 5 }]}>
    <View style={{ flex: 1, minHeight: 320, flexDirection: compacto ? 'column' : 'row', gap: 8 }}>
      <View style={{ width: compacto ? '100%' : 230, minHeight: compacto ? 0 : 320, gap: 6 }}>
        <Pressable onPress={() => setAsignaturaAbierta(null)} accessibilityRole="button" style={[C.button, { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 9 }]}><ChevronLeft size={14} color="white" /><Text style={{ color: 'white', fontWeight: '700', fontSize: 10 }}>Atrás</Text></Pressable>
        <View><Text style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>{asignaturaEnVista.nombre}</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 2 }}>{asignaturaEnVista.semestre.nombre} · Apuntes</Text></View>
      <View style={{ flex: 1, minHeight: 120, maxHeight: compacto ? 150 : undefined, borderRadius: 10, backgroundColor: T.panel2, padding: 7, gap: 5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.text, fontSize: 11, fontWeight: '800' }}>{asignaturaAbierta?.carpetaId ? carpetasAsignatura.find(c => c.id === asignaturaAbierta.carpetaId)?.nombre || 'Carpeta' : 'Apuntes'}</Text><View style={{ flexDirection: 'row', gap: 5 }}><Pressable onPress={crearCarpetaAsignatura} accessibilityLabel="Crear carpeta" style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: T.panel }}><FolderPlus size={14} color={T.accent} /></Pressable><Pressable onPress={() => abrirFormularioNota()} accessibilityRole="button" accessibilityLabel="Crear nota" style={{ width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent }}><Plus size={14} color="white" /></Pressable></View></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}><View style={{ flexDirection: 'row', gap: 4 }}>{[['manual', 'Manual'], ['recientes', 'Recientes'], ['antiguas', 'Antiguas'], ['az', 'A–Z']].map(([valor, texto]) => <Pressable key={valor} onPress={() => guardarOrdenArbol(valor)} style={{ paddingHorizontal: 7, paddingVertical: 5, borderRadius: 7, backgroundColor: ordenArbol === valor ? T.accent + '30' : T.panel, borderWidth: 1, borderColor: ordenArbol === valor ? T.accent : T.line }}><Text style={{ color: ordenArbol === valor ? T.accent : T.muted, fontSize: 8, fontWeight: '700' }}>{texto}</Text></Pressable>)}</View></ScrollView>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 3 }} showsVerticalScrollIndicator>
          {notasOrdenadas.filter(n => !n.carpetaId || !carpetasAsignatura.some(c => c.id === n.carpetaId)).map(n => <Pressable key={n.id} className={claseFilaArbol('nota', n)} {...propsDestinoArrastre('nota', n, null)} onPress={() => manejarClicDespuesDeArrastre(() => setAsignaturaAbierta(actual => ({ ...actual, carpetaId: null, notaId: n.id })))} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, paddingVertical: 7, borderRadius: 8, backgroundColor: notaActiva?.id === n.id ? T.accent + '30' : T.panel, borderWidth: 1, borderColor: destinoArbol?.id === n.id ? T.accent : notaActiva?.id === n.id ? T.accent : T.line }}><View onMouseDown={iniciarArrastre('nota', n, null)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View><BookOpen size={12} color={T.muted} /><Text numberOfLines={2} style={{ flex: 1, color: T.text, fontSize: 9, fontWeight: notaActiva?.id === n.id ? '800' : '600' }}>{n.titulo || 'Sin título'}</Text></Pressable>)}
          {carpetasOrdenadas.map(carpeta => {
            const abierta = carpetasAbiertas[carpeta.id] !== false;
            const notasCarpeta = notasOrdenadas.filter(n => n.carpetaId === carpeta.id);
            return <View key={carpeta.id} style={{ gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 8, backgroundColor: T.panel }}>
                <Pressable className={claseFilaArbol('carpeta', carpeta)} {...propsDestinoArrastre('carpeta', carpeta)} onPress={() => manejarClicDespuesDeArrastre(() => { setCarpetasAbiertas(actual => ({ ...actual, [carpeta.id]: !abierta })); setAsignaturaAbierta(actual => ({ ...actual, carpetaId: carpeta.id })); })} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 7, paddingVertical: 7, cursor: 'default', backgroundColor: destinoArbol?.id === carpeta.id ? T.accent + '20' : 'transparent' }}><View onMouseDown={iniciarArrastre('carpeta', carpeta)} style={{ paddingVertical: 4, cursor: 'grab' }}><GripVertical size={12} color={T.muted} /></View><ChevronDown size={12} color={T.muted} style={{ transform: [{ rotate: abierta ? '0deg' : '-90deg' }] }} /><Folder size={13} color={T.accent} /><Text numberOfLines={1} style={{ flex: 1, color: T.text, fontSize: 9, fontWeight: '700' }}>{carpeta.nombre}</Text><Text style={{ color: T.muted, fontSize: 8 }}>{notasCarpeta.length}</Text></Pressable>
                <Pressable onPress={() => abrirFormularioNota(carpeta.id)} accessibilityLabel="Crear nota en carpeta" style={{ padding: 6 }}><Plus size={12} color={T.accent} /></Pressable>
                <Pressable onPress={() => eliminarCarpetaAsignatura(carpeta.id)} accessibilityLabel="Eliminar carpeta" style={{ paddingHorizontal: 6, paddingVertical: 6 }}><X size={11} color={T.muted} /></Pressable>
              </View>
              {abierta && notasCarpeta.map(n => <Pressable key={n.id} className={claseFilaArbol('nota', n)} {...propsDestinoArrastre('nota', n, carpeta.id)} onPress={() => manejarClicDespuesDeArrastre(() => setAsignaturaAbierta(actual => ({ ...actual, carpetaId: carpeta.id, notaId: n.id })))} style={{ marginLeft: 20, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 7, backgroundColor: notaActiva?.id === n.id ? T.accent + '30' : 'transparent', borderWidth: 1, borderColor: destinoArbol?.id === n.id ? T.accent : notaActiva?.id === n.id ? T.accent : 'transparent' }}><View onMouseDown={iniciarArrastre('nota', n, carpeta.id)} style={{ paddingVertical: 3, cursor: 'grab' }}><GripVertical size={11} color={T.muted} /></View><BookOpen size={11} color={T.muted} /><Text numberOfLines={2} style={{ flex: 1, color: T.text, fontSize: 9, fontWeight: notaActiva?.id === n.id ? '800' : '500' }}>{n.titulo || 'Sin título'}</Text></Pressable>)}
            </View>;
          })}
          {!notasAsignatura.length && !carpetasAsignatura.length && <Text style={{ color: T.muted, fontSize: 9, padding: 5 }}>Crea una nota o carpeta para empezar.</Text>}
        </ScrollView>

      </View>
      </View>
      {notaActiva ? <View style={{ flex: 1, minWidth: 0, minHeight: compacto ? 520 : 420, gap: 7 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><TextInput value={notaActiva.titulo} onChangeText={titulo => actualizarNotaActiva({ titulo })} placeholder="Título de la nota" placeholderTextColor={T.muted} style={{ flex: 1, color: T.text, fontSize: 13, fontWeight: '700', backgroundColor: T.panel2, borderColor: T.line, borderWidth: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7 }} /><Pressable onPress={eliminarNotaActiva} accessibilityLabel="Eliminar nota" style={{ padding: 7 }}><Trash2 size={15} color={T.danger} /></Pressable></View><EditorNotas notaId={notaActiva.id} titulo={notaActiva.titulo} valor={notaActiva.contenido || ''} esHtml={notaActiva.formato === 'html'} onChange={contenido => actualizarNotaActiva({ contenido, formato: 'html' })} colorHoja={notaActiva.colorHoja || 'blanco'} onColorHojaChange={colorHoja => actualizarNotaActiva({ colorHoja })} colorTexto={notaActiva.colorTexto || '#202838'} onColorTextoChange={colorTexto => actualizarNotaActiva({ colorTexto })} T={T} ancho={ancho - (compacto ? 20 : 300)} compacto={compacto} /></View> : <View style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 8 }}><BookOpen size={20} color={T.accent} /><Text style={{ color: T.muted, fontSize: 10 }}>Selecciona una nota o crea una nueva.</Text></View>}
    </View>
  </View></View> : tablero;
  // Marco de pantalla y formularios modales.
  return <SafeAreaView style={C.root} onLayout={e => setAncho(e.nativeEvent.layout.width)}><StatusBar barStyle={['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla'].includes(datos.tema) ? 'dark-content' : 'light-content'} backgroundColor={T.bg} /><View style={{
      flex: 1,
      minWidth: 0
    }}>{pantalla}</View>
 {vistaArrastre && <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(8, Math.min(ancho - 236, vistaArrastre.x + 14)), top: Math.max(8, vistaArrastre.y + 14), zIndex: 10000, width: 222, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 13, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.accent, shadowColor: T.accent, shadowOpacity: 0.28, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}><View style={{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent + '28' }}>{vistaArrastre.tipo === 'carpeta' ? <Folder size={15} color={T.accent} /> : <BookOpen size={15} color={T.accent} />}</View><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{vistaArrastre.nombre}</Text><Text style={{ color: T.accent, fontSize: 8, fontWeight: '700', marginTop: 2 }}>Suelta sobre otra fila</Text></View><GripVertical size={14} color={T.accent} /></View>}
 <Modal transparent animationType="fade" visible={modal === 'nuevaNota'} onRequestClose={() => setModal('')}><Pressable onPress={() => setModal('')} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009', padding: 18 }}><Pressable onPress={evento => evento.stopPropagation()} style={{ width: compacto ? '100%' : 420, maxWidth: 420, padding: 20, borderRadius: 18, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, gap: 13 }}><View><Text style={{ color: T.text, fontSize: 17, fontWeight: '800' }}>Crear nota</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 4 }}>{borradorNota.carpetaId ? `Se guardará en ${carpetasAsignatura.find(c => c.id === borradorNota.carpetaId)?.nombre || 'la carpeta'}` : 'Define el nombre y el color de la hoja antes de crearla.'}</Text></View><View style={{ gap: 6 }}><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Nombre</Text><TextInput autoFocus value={borradorNota.titulo} onChangeText={titulo => setBorradorNota(actual => ({ ...actual, titulo }))} onSubmitEditing={crearNotaAsignatura} placeholder="Nombre de la nota" placeholderTextColor={T.muted} style={{ color: T.text, fontSize: 12, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9 }} /></View><View style={{ gap: 8 }}><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Color de la hoja</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{COLORES_HOJA.map(color => <Pressable key={color.id} onPress={() => setBorradorNota(actual => ({ ...actual, colorHoja: color.id }))} accessibilityRole="button" accessibilityLabel={`Usar hoja ${color.nombre}`} title={color.nombre} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 9, backgroundColor: borradorNota.colorHoja === color.id ? T.accent + '24' : T.panel2, borderWidth: 1, borderColor: borradorNota.colorHoja === color.id ? T.accent : T.line }}><View style={{ width: 17, height: 17, borderRadius: 5, backgroundColor: color.fondo, borderWidth: 1, borderColor: color.borde }} /><Text style={{ color: T.text, fontSize: 9, fontWeight: borradorNota.colorHoja === color.id ? '800' : '600' }}>{color.nombre}</Text></Pressable>)}</View></View><View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 2 }}><Pressable onPress={() => setModal('')} style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 9, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10, fontWeight: '700' }}>Cancelar</Text></Pressable><Pressable disabled={!borradorNota.titulo.trim()} onPress={crearNotaAsignatura} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 9, backgroundColor: borradorNota.titulo.trim() ? T.accent : T.accent + '66' }}><Text style={{ color: 'white', fontSize: 10, fontWeight: '800' }}>Crear nota</Text></Pressable></View></Pressable></Pressable></Modal>
 <Modal transparent animationType="fade" visible={!!modal && modal !== 'nuevaNota'} onRequestClose={() => setModal('')}><Pressable onPress={() => setModal('')} style={{
        flex: 1,
        backgroundColor: '#0009',
        justifyContent: 'center',
        alignItems: compacto ? 'center' : 'flex-end',
        padding: compacto ? 12 : 0
      }}><Pressable onPress={e => e.stopPropagation()} style={{
          width: compacto ? '100%' : 410,
          maxWidth: 500,
          height: compacto ? '90%' : '100%',
          backgroundColor: T.panel,
          borderLeftWidth: 1,
          borderColor: T.line,
          borderRadius: compacto ? 22 : 0,
          padding: 20
        }}><View style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 17
          }}><View><Text style={{
                color: T.text,
                fontWeight: '800',
                fontSize: 17
              }}>{modal === 'detalle' ? 'Detalle del bloque' : modal === 'proyecto' ? edicion?.id ? 'Editar proyecto' : 'Nuevo proyecto' : modal === 'tarea' ? 'Nueva tarea' : modal === 'editarTarea' ? 'Editar tarea' : modal === 'temporizador' ? 'Temporizador' : modal === 'eventoSemana' ? edicion?.id ? 'Editar evento semanal' : 'Nuevo evento semanal' : 'Bloque del timeline'}</Text><Text style={{
                color: T.muted,
                fontSize: 10,
                marginTop: 4
              }}>Se sincroniza con tus estadísticas</Text></View><BotonIcono onPress={() => setModal('')} style={C.subtle}><X color={T.muted} size={17} /></BotonIcono></View>
 {modal === 'proyecto' && <EditorProyecto value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={guardarProyecto} onClose={() => setModal('')} />}
 {modal === 'bloque' && <EditorBloque value={edicion || {}} proyectos={proyectos} T={T} C={C} onSave={guardarBloque} onDelete={eliminarBloque} onClose={() => setModal('')} />}
 {modal === 'eventoSemana' && <EditorEventoSemana value={edicion || {}} T={T} C={C} onSave={guardarEventoSemanal} onDelete={eliminarEventoSemanal} onClose={() => setModal('')} />}
 {(modal === 'tarea' || modal === 'editarTarea') && <EditorTarea value={edicion || {}} asignaturas={asignaturas} T={T} C={C} onSave={modal === 'editarTarea' ? v => {
            actualizarDato('tareas', datos.tareas.map(t => t.id === edicion.id ? {
              ...t,
              ...v
            } : t));
            setModal('');
          } : agregarTarea} onClose={() => setModal('')} />}
 {modal === 'temporizador' && <ConfigurarTemporizador T={T} C={C} onClose={() => setModal('')} onStart={m => {
            setModal('');
            iniciarTemporizador(null, 'countdown', m);
          }} />}
 {modal === 'detalle' && seleccion && <DetalleBloque bloque={seleccion} T={T} C={C} enabled={datos.arrastrarHabilitado} onToggleDrag={() => actualizarDato('arrastrarHabilitado', !datos.arrastrarHabilitado)} onAddSubtask={text => {
            const st = {
              id: id(),
              texto: text,
              minutos: 25,
              hecha: false
            };
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: [...(b.subtareas || []), st]
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: [...(s.subtareas || []), st]
            }));
          }} onToggleSubtask={st => {
            const updated = (seleccion.subtareas || []).map(x => x.id === st.id ? {
              ...x,
              hecha: !x.hecha
            } : x);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onTimeSubtask={st => {
            const updated = (seleccion.subtareas || []).map(x => x.id === st.id ? {
              ...x,
              minutos: [15, 25, 45, 60][([15, 25, 45, 60].indexOf(x.minutos) + 1) % 4]
            } : x);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onDeleteSubtask={st => {
            const updated = (seleccion.subtareas || []).filter(x => x.id !== st.id);
            actualizarBloque(seleccion.id, b => ({
              ...b,
              subtareas: updated
            }));
            setSeleccion(s => ({
              ...s,
              subtareas: updated
            }));
          }} onTimer={st => iniciarTemporizador({
            proyectoId: seleccion.proyecto.id,
            bloqueId: seleccion.id,
            subtareaId: st.id,
            asignaturaId: seleccion.proyecto.asignaturaId
          }, 'countdown', st.minutos)} onEdit={() => {
            setEdicion({
              ...seleccion,
              proyectoId: seleccion.proyecto.id
            });
            setModal('bloque');
          }} onClose={() => setModal('')} />}
 </Pressable></Pressable></Modal></SafeAreaView>;
}
