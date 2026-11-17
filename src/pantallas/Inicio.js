import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Dimensions, Modal, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Activity, BarChart3, Check, ChevronLeft, ChevronRight, Clock3, Flame, ListTodo, Pencil, Play, Plus, RotateCcw, Timer, Trash2, X } from 'lucide-react-native';
import { colorProyecto, diasEntre, diaInicial, fechaKey, formatearSegundos, horaTexto, id, inicial, CLAVE_ALMACENAMIENTO, pad, PALETAS, parseFecha } from '../datos/constantes';
import { calcularRacha } from '../datos/estadisticas';
import { CasillaVerificacion, BotonIcono } from '../componentes/ElementosBase';
import { CuadriculaCalendario } from '../componentes/Calendario';
import { BloqueTimelineArrastrable, EventoSemanalArrastrable } from '../componentes/BloquesArrastrables';
import { DetalleBloque, EditorBloque, EditorEventoSemana, EditorProyecto, EditorTarea } from '../componentes/Editores';
import { PanelTemporizador, ConfigurarTemporizador } from '../componentes/Temporizador';

export default function Inicio() {
  // Estado general, selección del día y referencia del timeline.
  const [datos, setDatos] = useState(inicial),
    [cargando, setCargando] = useState(true),
    [dia, setDia] = useState(diaInicial),
    [anio, setAnio] = useState(() => diaInicial().getFullYear());
  const [modal, setModal] = useState(''),
    [edicion, setEdicion] = useState(null),
    [seleccion, setSeleccion] = useState(null),
    [busqueda, setBusqueda] = useState(''),
    [ancho, setAncho] = useState(Dimensions.get('window').width);
  const [temporizador, setTemporizador] = useState(null);
  const referenciaTimeline = useRef(null);
  const colaGuardado = useRef(Promise.resolve());
  const compacto = ancho < 820;
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const fecha = fechaKey(dia);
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
            registros: saved.registros || []
          });
        }
      } catch {} finally {
        setCargando(false);
      }
    })();
  }, []);
  useEffect(() => {
    if (cargando) return;
    const snapshot = JSON.stringify(datos);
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
    style.textContent = `*{scrollbar-color:${T.accent} ${T.panel2};scrollbar-width:thin;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}input,textarea,[contenteditable="true"]{-webkit-user-select:text;user-select:text}*::-webkit-scrollbar{width:9px;height:9px}*::-webkit-scrollbar-track{background:${T.panel2};border-radius:999px}*::-webkit-scrollbar-thumb{background:${T.accent};border:2px solid ${T.panel2};border-radius:999px}*::-webkit-scrollbar-thumb:hover{background:${T.accent2}}`;
  }, [T]);
  useEffect(() => {
    const offset = 44 + Math.max(0, Math.min(diasAnio.length - 1, diaDelAnio(fecha))) * 24;
    const t = setTimeout(() => referenciaTimeline.current?.scrollTo({
      x: Math.max(0, offset - 96),
      animated: false
    }), 180);
    return () => clearTimeout(t);
  }, [anio, fecha]);
  useEffect(() => {
    if (!temporizador?.running) return;
    const tick = setInterval(() => setTemporizador(t => {
      if (!t?.running) return t;
      const next = {
        ...t,
        elapsedSec: t.elapsedSec + 1
      };
      if (t.mode === 'countdown') next.remainingSec = Math.max(0, t.remainingSec - 1);
      return next;
    }), 1000);
    return () => clearInterval(tick);
  }, [temporizador?.running]);
  useEffect(() => {
    if (temporizador?.running && temporizador.mode === 'countdown' && temporizador.remainingSec === 0) guardarTiempoEstudio();
  }, [temporizador?.remainingSec, temporizador?.running]);
  const actualizarDato = (key, val) => setDatos(d => ({
    ...d,
    [key]: val
  }));
  // Datos derivados y operaciones que mantienen sincronizadas las sesiones.
  const proyectos = (datos.proyectos || []).map(p => ({
    ...p,
    bloques: p.bloques || []
  }));
  const tareasDia = datos.tareas.filter(t => t.fecha === fecha);
  const registros = datos.registros || [];
  const segundosRegistrados = registros.reduce((s, r) => s + (r.segundos ?? (r.minutos || 0) * 60), 0);
  const totalSegundos = segundosRegistrados + (temporizador?.elapsedSec || 0);
  const minsDia = registros.filter(r => r.fecha === fecha).reduce((s, r) => s + (r.segundos ?? (r.minutos || 0) * 60), 0) / 60 + (temporizador?.target?.fecha === fecha ? (temporizador.elapsedSec || 0) / 60 : 0);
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
      remainingSec: minutes * 60,
      durationSec: minutes * 60,
      target: {
        ...target,
        fecha: target?.fecha || fechaKey(new Date())
      }
    });
  };
  function guardarTiempoEstudio() {
    if (!temporizador) return;
    const secs = temporizador.elapsedSec;
    if (secs > 0) {
      const rec = {
        id: id(),
        fecha: temporizador.target?.fecha || fechaKey(new Date()),
        segundos: secs,
        minutos: Math.round(secs / 60),
        proyectoId: temporizador.target?.proyectoId || null,
        bloqueId: temporizador.target?.bloqueId || null,
        subtareaId: temporizador.target?.subtareaId || null,
        tareaId: temporizador.target?.tareaId || null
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
    running: false
  } : t);
  const reanudarTemporizador = () => setTemporizador(t => t ? {
    ...t,
    running: true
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
  const guardarEventoSemanal = v => {
    if (!v.titulo?.trim() || !v.fecha) return;
    const evento = {
      ...v,
      titulo: v.titulo.trim()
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
  const moverDia = n => {
    const d = new Date(dia);
    d.setDate(d.getDate() + n);
    setDia(d);
    if (d.getFullYear() !== anio) setAnio(d.getFullYear());
  };
  // Datos calculados para estadísticas, mapa de calor y calendario.
  const diasAnio = useMemo(() => {
    const start = new Date(anio, 0, 1),
      end = new Date(anio, 11, 31),
      arr = [];
    const by = {};
    registros.forEach(r => by[r.fecha] = (by[r.fecha] || 0) + (r.segundos ?? (r.minutos || 0) * 60));
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const k = fechaKey(d);
      arr.push({
        key: k,
        seconds: by[k] || 0
      });
    }
    return arr;
  }, [registros, anio]);
  const c = colorProyecto;
  const diaDelAnio = d => Math.floor((parseFecha(d) - new Date(anio, 0, 1)) / 86400000);
  // Paneles visibles de la pantalla principal.
  const tarjetaEstadistica = (title, value, sub, Icon, color) => <View style={[C.panel, {
    flex: 1,
    padding: compacto ? 12 : 14,
    minWidth: compacto ? 90 : 100
  }]}><View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}><Text style={{
        fontSize: 11,
        color: T.muted
      }}>{title}</Text><Icon size={15} color={color} /></View><Text style={{
      fontSize: compacto ? 19 : 22,
      fontWeight: '800',
      color: T.text,
      marginTop: 8
    }}>{value}</Text><Text style={{
      fontSize: 10,
      color: T.muted,
      marginTop: 3
    }}>{sub}</Text></View>;
  const stats = <View style={{
    flexDirection: 'row',
    flexWrap: compacto ? 'wrap' : 'nowrap',
    gap: 10
  }}>{tarjetaEstadistica('Estudio total', `${Math.floor(totalSegundos / 3600)}h ${pad(Math.floor(totalSegundos % 3600 / 60))}m`, 'Tiempo cronometrado', Clock3, T.accent)}{tarjetaEstadistica('Día elegido', `${Math.floor(minsDia / 60)}h ${pad(Math.floor(minsDia % 60))}m`, 'Enfoque registrado', Activity, T.accent2)}{tarjetaEstadistica('Sesiones', String(registros.length), 'Completadas', BarChart3, T.orange)}{tarjetaEstadistica('Racha', String(calcularRacha(registros)) + ' días', 'Días con enfoque', Flame, T.pink)}</View>;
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
        }}>Mapa de calor · {anio}</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>Sólo tiempo registrado</Text></View><View style={{
        flexDirection: 'row',
        gap: 5,
        alignItems: 'center'
      }}><Pressable onPress={() => setAnio(a => a - 1)}><ChevronLeft size={16} color={T.muted} /></Pressable><Text style={{
          color: T.text,
          fontSize: 11
        }}>{anio}</Text><Pressable onPress={() => setAnio(a => a + 1)}><ChevronRight size={16} color={T.muted} /></Pressable></View></View><ScrollView horizontal showsHorizontalScrollIndicator style={{
      marginTop: 13
    }}><View style={{
        height: 90,
        flexDirection: 'column',
        flexWrap: 'wrap',
        gap: 3
      }}>{diasAnio.map(cell => {
          const mins = cell.seconds / 60;
          const color = mins === 0 ? T.panel2 : mins < 25 ? T.accent + '55' : mins < 60 ? T.accent + '99' : mins < 120 ? T.accent : T.accent2;
          return <View key={cell.key} style={{
            width: 10,
            height: 10,
            borderRadius: 3,
            backgroundColor: color
          }} />;
        })}</View></ScrollView></View>;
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
        }}>Timeline · {anio}</Text><Text style={{
          fontSize: 10,
          color: T.muted,
          marginTop: 3
        }}>Cada columna es un día del año</Text></View><View style={{
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center'
      }}><BotonIcono onPress={() => setAnio(a => a - 1)} style={C.subtle}><ChevronLeft size={16} color={T.text} /></BotonIcono><BotonIcono onPress={() => setAnio(a => a + 1)} style={C.subtle}><ChevronRight size={16} color={T.text} /></BotonIcono><Pressable onPress={() => agregarBloque()} style={[C.button, {
          paddingVertical: 9,
          paddingHorizontal: 10
        }]}><Plus size={14} color="white" /><Text style={{
            color: 'white',
            fontSize: 11,
            fontWeight: '700'
          }}>Bloque</Text></Pressable></View></View>
 <ScrollView ref={referenciaTimeline} horizontal showsHorizontalScrollIndicator style={{
      flexGrow: 0
    }}><View style={{
        width: 44 + diasAnio.length * 24
      }}><View style={{
          height: 37,
          flexDirection: 'row',
          marginLeft: 44
        }}>{diasAnio.map(d => {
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
            width: diasAnio.length * 24,
            position: 'relative',
            backgroundColor: pi % 2 ? T.panel : T.bg + '33'
          }}>{diasAnio.map(d => {
              const day = parseFecha(d.key);
              return <Pressable key={d.key} onPress={() => agregarBloque(p, d.key)} style={{
                position: 'absolute',
                left: diaDelAnio(d.key) * 24,
                width: 24,
                height: '100%',
                borderLeftWidth: day.getDate() === 1 ? 1 : 0,
                borderColor: T.line + '99',
                backgroundColor: fecha === d.key ? T.accent + '12' : 'transparent'
              }} />;
            })}{p.bloques.filter(b => String(b.fecha).startsWith(String(anio))).map(b => <BloqueTimelineArrastrable key={b.id} block={b} project={p} T={T} enabled={datos.arrastrarHabilitado} left={diaDelAnio(b.fecha) * 24} width={Math.max(1, Number(b.dias) || 1) * 24} onPress={() => abrirDetalleBloque(b, p)} onMove={delta => actualizarBloque(b.id, x => {
              const d = parseFecha(x.fecha);
              d.setDate(d.getDate() + delta);
              return {
                ...x,
                fecha: fechaKey(d)
              };
            })} onResize={delta => actualizarBloque(b.id, x => ({
              ...x,
              dias: Math.max(1, (Number(x.dias) || 1) + delta)
            }))} />)}</View></View>)}</View></ScrollView><View style={{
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
          minutos: 25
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
        tareaId: t.id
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
  const panelTemporizador = <PanelTemporizador T={T} C={C} timer={temporizador} onStart={iniciarTemporizador} onPause={pausarTemporizador} onResume={reanudarTemporizador} onStop={guardarTiempoEstudio} />;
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
        }).format(dia)}</Text><View style={{
        flexDirection: 'row',
        gap: 10
      }}><Pressable onPress={() => {
          const d = new Date(dia);
          d.setMonth(d.getMonth() - 1);
          setDia(d);
          setAnio(d.getFullYear());
        }}><ChevronLeft size={17} color={T.text} /></Pressable><Pressable onPress={() => {
          const d = new Date(dia);
          d.setMonth(d.getMonth() + 1);
          setDia(d);
          setAnio(d.getFullYear());
        }}><ChevronRight size={17} color={T.text} /></Pressable></View></View><View style={{
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 5
    }}>{['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((d, i) => <Text key={i} style={{
        width: '14.285%',
        textAlign: 'center',
        color: T.muted,
        fontSize: 9,
        fontWeight: '700'
      }}>{d}</Text>)}</View><CuadriculaCalendario dia={dia} T={T} datos={datos} onSelect={d => {
      setDia(d);
      setAnio(d.getFullYear());
    }} /></View>;
  // Preparación de la semana, de lunes a domingo.
  const semanaInicio = new Date(dia);
  semanaInicio.setDate(semanaInicio.getDate() - (semanaInicio.getDay() + 6) % 7);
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
      }}><Pressable onPress={() => moverDia(-7)}><ChevronLeft size={18} color={T.text} /></Pressable><Pressable onPress={() => moverDia(7)}><ChevronRight size={18} color={T.text} /></Pressable></View></View><ScrollView horizontal showsHorizontalScrollIndicator><View><View style={{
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
          })}</View></View></ScrollView><Text style={{
      fontSize: 9,
      color: T.muted,
      marginTop: 8
    }}>Eventos semanales independientes del timeline. Pulsa una franja para agregar uno.</Text></View>;
  // Distribución: timelineAnual y mapa a la izquierda; gestión y calendario a la derecha.
  const tablero = <ScrollView contentContainerStyle={{
    padding: compacto ? 12 : 20,
    gap: 12,
    paddingBottom: 32
  }} showsVerticalScrollIndicator>{stats}<View style={{
      flexDirection: compacto ? 'column' : 'row',
      gap: 12
    }}><View style={{
        flex: 1.65,
        gap: 12
      }}>{timelineAnual}{mapaCalor}{vistaSemanal}</View><View style={{
        flex: compacto ? undefined : .72,
        gap: 12
      }}>{panelTemporizador}{panelTareas}{panelProyectos}{graficaSemanal}{calendarioPanel}</View></View><View style={{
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
  let pantalla = tablero;
  // Marco de pantalla y formularios modales.
  return <SafeAreaView style={C.root} onLayout={e => setAncho(e.nativeEvent.layout.width)}><StatusBar barStyle={['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla'].includes(datos.tema) ? 'dark-content' : 'light-content'} backgroundColor={T.bg} /><View style={{
      flex: 1,
      minWidth: 0
    }}>{pantalla}</View>
 <Modal transparent animationType="fade" visible={!!modal} onRequestClose={() => setModal('')}><Pressable onPress={() => setModal('')} style={{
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
 {modal === 'proyecto' && <EditorProyecto value={edicion || {}} T={T} C={C} onSave={guardarProyecto} onClose={() => setModal('')} />}
 {modal === 'bloque' && <EditorBloque value={edicion || {}} proyectos={proyectos} T={T} C={C} onSave={guardarBloque} onDelete={eliminarBloque} onClose={() => setModal('')} />}
 {modal === 'eventoSemana' && <EditorEventoSemana value={edicion || {}} T={T} C={C} onSave={guardarEventoSemanal} onDelete={eliminarEventoSemanal} onClose={() => setModal('')} />}
 {(modal === 'tarea' || modal === 'editarTarea') && <EditorTarea value={edicion || {}} T={T} C={C} onSave={modal === 'editarTarea' ? v => {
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
            subtareaId: st.id
          }, 'countdown', st.minutos)} onEdit={() => {
            setEdicion({
              ...seleccion,
              proyectoId: seleccion.proyecto.id
            });
            setModal('bloque');
          }} onClose={() => setModal('')} />}
 </Pressable></Pressable></Modal></SafeAreaView>;
}
