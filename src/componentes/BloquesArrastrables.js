import { tr, locale } from '../i18n';
// Bloques arrastrables de las vistas semanal y anual.
import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, Platform, Pressable, Text, View } from 'react-native';
import { diasEntre, horaTexto, parseFecha } from '../datos/constantes';
import { curva } from '../datos/curva';

export function EventoSemanalArrastrable({
  acciones: menu,
  evento,
  T,
  anchoDia = 116,
  pixelesPorHora = 52,
  fechaInicioSemana,
  top,
  height,
  columna = 0,
  columnas = 1,
  onSelect,
  onMove,
  onResize
}) {
  const acciones = useRef({});
  acciones.current = {
    evento,
    anchoDia,
    pixelesPorHora,
    onSelect,
    onMove,
    onResize
  };
  const [arrastre, setArrastre] = useState({
    dx: 0,
    dy: 0,
    activo: false
  });
  const [duracionVista, setDuracionVista] = useState(null);
  const mover = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => setArrastre({
      dx: 0,
      dy: 0,
      activo: true
    }),
    onPanResponderMove: (_, g) => setArrastre({
      dx: g.dx,
      dy: g.dy,
      activo: true
    }),
    onPanResponderRelease: (_, g) => {
      const a = acciones.current;
      if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) a.onMove(g.dx, g.dy);else a.onSelect();
      setArrastre({
        dx: 0,
        dy: 0,
        activo: false
      });
    }
  })).current;
  const redimensionar = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 3,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      const e = acciones.current.evento;
      const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
      const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
      setDuracionVista(Math.max(30, eh * 60 + em - (sh * 60 + sm)));
    },
    onPanResponderMove: (_, g) => {
      const a = acciones.current;
      const e = acciones.current.evento;
      const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
      const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
      const actual = Math.max(30, eh * 60 + em - (sh * 60 + sm));
      setDuracionVista(Math.max(30, Math.round((actual + g.dy / Math.max(1, a.pixelesPorHora) * 60) / 30) * 30));
    },
    onPanResponderRelease: (_, g) => {
      const a = acciones.current,
        e = a.evento;
      const [sh, sm] = String(e.horaInicio || '09:00').split(':').map(Number);
      const [eh, em] = String(e.horaFin || '10:00').split(':').map(Number);
      const actual = Math.max(30, eh * 60 + em - (sh * 60 + sm));
      a.onResize(Math.max(30, Math.round((actual + g.dy / Math.max(1, a.pixelesPorHora) * 60) / 30) * 30));
      setDuracionVista(null);
    },
    onPanResponderTerminate: () => setDuracionVista(null)
  })).current;
  const [sh, sm] = String(evento.horaInicio || '09:00').split(':').map(Number);
  const [eh, em] = String(evento.horaFin || '10:00').split(':').map(Number);
  const originalMin = sh * 60 + sm;
  const dayShift = Math.round(arrastre.dx / Math.max(1, acciones.current.anchoDia));
  const dPreview = parseFecha(fechaInicioSemana || evento.fecha);
  const diaActual = fechaInicioSemana ? Math.max(0, Math.min(6, diasEntre(fechaInicioSemana, evento.fecha) - 1)) : 0;
  dPreview.setDate(dPreview.getDate() + Math.max(0, Math.min(6, diaActual + dayShift)));
  const startPreview = Math.max(0, Math.min(1380, Math.round((originalMin + arrastre.dy / Math.max(1, acciones.current.pixelesPorHora) * 60) / 30) * 30));
  const endPreview = duracionVista !== null ? Math.min(1440, startPreview + duracionVista) : Math.min(1440, startPreview + Math.max(30, eh * 60 + em - originalMin));
  const visibleHeight = duracionVista !== null ? Math.max(24, duracionVista / 60 * pixelesPorHora) : height;
  const colorEvento = evento.color || T.accent;
  const bajo = visibleHeight < 40;
  const horario = `${horaTexto(startPreview)}–${horaTexto(endPreview)}`;
  return <View dataSet={{ studyZona: true }} {...mover.panHandlers} style={{
    position: 'absolute',
    top,
    // Mientras se arrastra conserva su ancho: recupera el sitio que le toque al soltarlo.
    left: `${columna * 100 / columnas}%`,
    right: `${(columnas - columna - 1) * 100 / columnas}%`,
    marginHorizontal: columnas > 1 ? 1 : 3,
    height: visibleHeight,
    borderRadius: curva(7),
    backgroundColor: colorEvento + (arrastre.activo ? '55' : '35'),
    borderLeftWidth: 3,
    borderLeftColor: colorEvento,
    overflow: 'hidden',
    transform: [{
      translateX: arrastre.dx
    }, {
      translateY: arrastre.dy
    }],
    zIndex: arrastre.activo || duracionVista !== null ? 20 : 1,
    elevation: arrastre.activo || duracionVista !== null ? 8 : 0
  }}><View pointerEvents="none" style={{
      paddingHorizontal: 5,
      paddingTop: bajo ? 2 : 4,
      flex: 1
    }}><Text numberOfLines={visibleHeight < 60 ? 1 : 2} style={{
        fontSize: 12,
        color: T.text,
        fontWeight: '700'
      }}>{bajo ? `${evento.titulo} · ${horaTexto(startPreview)}` : evento.titulo}</Text>{(!bajo || arrastre.activo || duracionVista !== null) && <Text numberOfLines={1} style={{
        fontSize: 12,
        color: T.muted
      }}>{arrastre.activo ? `${new Intl.DateTimeFormat(locale, {
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        }).format(dPreview)} · ` : ''}{horario}</Text>}</View><View {...redimensionar.panHandlers} style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 8,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: 2,
      cursor: 'ns-resize'
    }}><View style={{
        width: 18,
        height: 2,
        borderRadius: curva(2),
        backgroundColor: colorEvento
      }} /></View>{menu ? <View style={{ display: 'none' }}>{menu}</View> : null}</View>;
}

export function BloqueTimelineArrastrable({
  acciones: menu,
  block,
  project,
  T,
  enabled,
  left,
  width,
  onPress,
  onMove,
  onResize
}) {
  const acciones = useRef({});
  acciones.current = {
    block,
    project,
    enabled,
    onPress,
    onMove,
    onResize
  };
  const [desplazamiento, setDesplazamiento] = useState(0);
  const [diasVista, setDiasVista] = useState(null);
  const [arrastrando, setArrastrando] = useState(false);
  const pointer = useRef(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const moverMouse = e => {
      const p = pointer.current;
      if (!p) return;
      p.lastX = e.clientX;
      const dx = p.lastX - p.startX;
      if (p.mode === 'move') setDesplazamiento(dx);
      else setDiasVista(Math.max(1, p.startDays + Math.round(dx / 24)));
    };
    const soltarMouse = e => {
      if (!pointer.current) return;
      pointer.current.lastX = e.clientX;
      terminarPuntero(true);
    };
    window.addEventListener('mousemove', moverMouse);
    window.addEventListener('mouseup', soltarMouse);
    return () => {
      window.removeEventListener('mousemove', moverMouse);
      window.removeEventListener('mouseup', soltarMouse);
    };
  }, []);
  const terminarPuntero = (commit = true) => {
    const p = pointer.current;
    if (!p) return;
    const a = acciones.current;
    const delta = p.lastX - p.startX;
    pointer.current = null;
    if (commit) {
      if (p.mode === 'move') {
        if (Math.abs(delta) > 8) a.onMove(Math.round(delta / 24));else a.onPress();
      } else if (Math.abs(delta) > 6) a.onResize(Math.round(delta / 24));
    }
    setDesplazamiento(0);
    setDiasVista(null);
    setArrastrando(false);
  };
  const eventosRaton = mode => Platform.OS === 'web' ? {
    onMouseDown: e => {
      const a = acciones.current;
      if (!a.enabled) return;
      e.preventDefault?.();
      e.stopPropagation?.();
      pointer.current = {
        mode,
        startX: e.clientX,
        lastX: e.clientX,
        startDays: Math.max(1, Number(a.block.dias) || 1)
      };
      if (mode === 'move') setArrastrando(true);else setDiasVista(pointer.current.startDays);
    }
  } : null;
  const mover = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => acciones.current.enabled,
    onMoveShouldSetPanResponder: (_, g) => acciones.current.enabled && Math.abs(g.dx) > 4,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      setDesplazamiento(0);
      setArrastrando(true);
    },
    onPanResponderMove: (_, g) => {
      if (acciones.current.enabled) setDesplazamiento(g.dx);
    },
    onPanResponderRelease: (_, g) => {
      const a = acciones.current;
      setDesplazamiento(0);
      setArrastrando(false);
      if (a.enabled && Math.abs(g.dx) > 8) a.onMove(Math.round(g.dx / 24));else a.onPress();
    }
  })).current;
  const redimensionar = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => acciones.current.enabled,
    onMoveShouldSetPanResponder: (_, g) => acciones.current.enabled && Math.abs(g.dx) > 3,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => setDiasVista(Math.max(1, Number(acciones.current.block.dias) || 1)),
    onPanResponderMove: (_, g) => {
      if (acciones.current.enabled) setDiasVista(Math.max(1, (Number(acciones.current.block.dias) || 1) + Math.round(g.dx / 24)));
    },
    onPanResponderRelease: (_, g) => {
      const a = acciones.current;
      if (a.enabled && Math.abs(g.dx) > 6) a.onResize(Math.round(g.dx / 24));
      setDiasVista(null);
    },
    onPanResponderTerminate: () => setDiasVista(null)
  })).current;
  const col = project.color === 'accent2' ? T.accent2Text : project.color === 'orange' ? T.orangeText : project.color === 'pink' ? T.pinkText : T.accentText;
  const previewDate = parseFecha(block.fecha);
  previewDate.setDate(previewDate.getDate() + Math.round(desplazamiento / 24));
  const moving = arrastrando && Math.abs(desplazamiento) > 4;
  const previewDays = (diasVista ?? Number(block.dias)) || 1;
  const common = Platform.OS === 'web' ? {
    touchAction: enabled ? 'none' : 'auto',
    userSelect: 'none',
    WebkitUserSelect: 'none'
  } : {};
  const bodyEvents = Platform.OS === 'web' ? eventosRaton('move') : mover.panHandlers;
  const resizeEvents = Platform.OS === 'web' ? eventosRaton('resize') : redimensionar.panHandlers;
  return <View dataSet={{ studyZona: true }} style={{
    position: 'absolute',
    left,
    top: 7,
    width: diasVista !== null ? Math.max(24, previewDays * 24 - 2) : Math.max(24, width - 2),
    height: 39,
    borderRadius: curva(8),
    backgroundColor: col + (moving || diasVista !== null ? '55' : '38'),
    borderLeftWidth: 3,
    borderLeftColor: col,
    overflow: 'hidden',
    flexDirection: 'row',
    transform: [{
      translateX: desplazamiento
    }],
    zIndex: moving || diasVista !== null ? 20 : 1,
    elevation: moving || diasVista !== null ? 8 : 0,
    ...common
  }}><Pressable {...bodyEvents} onPress={enabled ? undefined : onPress} accessibilityLabel={block.titulo || project.nombre} style={{
      flex: 1,
      paddingHorizontal: 5,
      justifyContent: 'center',
      cursor: enabled ? 'grab' : 'pointer',
      ...common
    }}>{(diasVista !== null || width >= 48) && <Text numberOfLines={1} style={{
        fontSize: 12,
        fontWeight: '800',
        color: col
      }}>{block.titulo || project.nombre}</Text>}{(moving || diasVista !== null) && <Text numberOfLines={1} style={{
        fontSize: 12,
        color: T.text
      }}>{moving ? `${new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'short'
        }).format(previewDate)} · ` : ''}{previewDays}{' ' + tr('día(s)')}</Text>}</Pressable><View {...resizeEvents} style={{
      width: 8,
      alignItems: 'center',
      justifyContent: 'center',
      cursor: enabled ? 'ew-resize' : 'default',
      ...common
    }}><View style={{
        width: 2,
        height: 18,
        borderRadius: curva(2),
        backgroundColor: enabled ? col : col + '66'
      }} /></View>{menu ? <View style={{ display: 'none' }}>{menu}</View> : null}</View>;
}
