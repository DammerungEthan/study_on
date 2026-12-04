import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { ArrowLeft, RotateCcw, Settings2, X } from 'lucide-react-native';
import { ESTILOS_BASE } from '../datos/estilos';
import { PALETAS, inicial } from '../datos/constantes';
import { PanelConfiguracion } from '../componentes/PanelConfiguracion';
import { reproducirTonoTemporizador } from '../datos/sonidoTemporizador';

const contextoVacio = { datos: inicial, github: { estado: {}, mensaje: '', sincronizando: false, conflicto: false } };
const preferenciasIniciales = { tema: inicial.tema, tipografia: inicial.tipografia, estiloControles: inicial.estiloControles, escalaTexto: inicial.escalaTexto, paginaInicial: inicial.paginaInicial, tonoTemporizador: inicial.tonoTemporizador, volumenTemporizador: inicial.volumenTemporizador, arrastrarHabilitado: inicial.arrastrarHabilitado, metaSemanalMinutos: inicial.metaSemanalMinutos, preferenciasMetricas: inicial.preferenciasMetricas, sincronizacionGithub: inicial.sincronizacionGithub };

export function VentanaConfiguracion() {
  const [contexto, setContexto] = useState(contextoVacio);
  const [token, setToken] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const respaldoRef = useRef(null);
  const datos = contexto.datos || inicial;
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const C = useMemo(() => ({ panel: [ESTILOS_BASE.panel, { backgroundColor: T.panel, borderColor: T.line }], button: [ESTILOS_BASE.boton, { backgroundColor: T.accent }] }), [T]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.getSettingsContext) { setMensaje('Esta ventana requiere la aplicación de escritorio Study On.'); setCargando(false); return undefined; }
    const quitar = api.onSettingsUpdate?.(siguiente => setContexto(siguiente || contextoVacio));
    api.getSettingsContext().then(siguiente => setContexto(siguiente || contextoVacio)).catch(error => setMensaje(error.message || 'No se pudo cargar Configuración.')).finally(() => setCargando(false));
    return () => quitar?.();
  }, []);

  const accion = async valor => {
    try { setMensaje(''); await window.electronAPI.settingsAction(valor); }
    catch (error) { setMensaje(error.message || 'No se pudo aplicar el cambio.'); }
  };
  const cambiar = (campo, valor) => { setContexto(actual => ({ ...actual, datos: { ...actual.datos, [campo]: valor } })); void accion({ tipo: 'preferencia', campo, valor }); };
  const previsualizarTono = async () => {
    try {
      const disponible = await reproducirTonoTemporizador(datos.tonoTemporizador, datos.volumenTemporizador);
      if (!disponible) setMensaje('La previsualización de audio no está disponible en este dispositivo.');
    } catch (error) { setMensaje(`No se pudo reproducir el tono: ${error.message || error}`); }
  };
  const importar = async archivo => {
    if (!archivo) return;
    try {
      if (archivo.size > 50 * 1024 * 1024) throw new Error('El respaldo supera el límite de 50 MB.');
      await accion({ tipo: 'importar', contenido: await archivo.text() });
    } catch (error) { setMensaje(`No se importó el respaldo: ${error.message || error}`); }
  };
  const githubEstado = contexto.github?.estado || {};
  const props = {
    T, C, paletas: PALETAS, tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles,
    escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador, arrastrarHabilitado: datos.arrastrarHabilitado,
    metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, respaldoRef,
    alCambiarTema: valor => cambiar('tema', valor), alCambiarTipografia: valor => cambiar('tipografia', valor),
    alCambiarEstiloControles: valor => cambiar('estiloControles', valor), alCambiarEscalaTexto: valor => cambiar('escalaTexto', valor), alCambiarPaginaInicial: valor => cambiar('paginaInicial', valor),
    alCambiarTonoTemporizador: valor => cambiar('tonoTemporizador', valor), alCambiarVolumenTemporizador: valor => cambiar('volumenTemporizador', valor), alPrevisualizarTono: previsualizarTono,
    alCambiarArrastre: valor => cambiar('arrastrarHabilitado', valor),
    alCambiarMetaSemanal: valor => cambiar('metaSemanalMinutos', valor), alCambiarPreferenciasMetricas: valor => cambiar('preferenciasMetricas', valor),
    alExportarRespaldo: () => void accion({ tipo: 'exportar' }), alImportarRespaldo: importar,
    github: {
      estado: githubEstado, token, mensaje: contexto.github?.mensaje || '', sincronizando: contexto.github?.sincronizando, conflicto: contexto.github?.conflicto,
      automatico: datos.sincronizacionGithub, alCambiarToken: setToken,
      alConectar: () => { void accion({ tipo: 'conectar', token }); setToken(''); }, alCambiarAutomatico: () => cambiar('sincronizacionGithub', !datos.sincronizacionGithub),
      alSubir: () => void accion({ tipo: 'subir' }), alRestaurar: () => void accion({ tipo: 'restaurar' }),
      alReemplazar: () => void accion({ tipo: 'reemplazar' }), alDesconectar: () => void accion({ tipo: 'desconectar' })
    }
  };
  const restablecer = async () => {
    const resultado = await accion({ tipo: 'restablecer' });
    if (resultado?.enviada) setContexto(actual => ({ ...actual, datos: { ...actual.datos, ...preferenciasIniciales } }));
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 13, borderBottomWidth: 1, borderColor: T.line }}>
      <Settings2 size={20} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 18, fontWeight: '900' }}>Configuración</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 2 }}>Preferencias locales de Study On</Text></View>
      <Pressable onPress={restablecer} accessibilityRole="button" style={{ padding: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}><RotateCcw size={14} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '700' }}>Restaurar valores</Text></Pressable>
      <Pressable onPress={() => window.electronAPI?.closeSettingsWindow?.()} accessibilityRole="button" accessibilityLabel="Cerrar Configuración" style={{ padding: 7 }}><X size={17} color={T.muted} /></Pressable>
    </View>
    {mensaje ? <Text accessibilityLiveRegion="polite" style={{ color: T.orange || T.accent, fontSize: 10, paddingHorizontal: 18, paddingTop: 8 }}>{mensaje}</Text> : null}
    {cargando ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: T.muted }}>Cargando preferencias…</Text></View> : <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30, gap: 12 }}>
      <Pressable onPress={() => window.electronAPI?.returnToMainFromSettings?.()} accessibilityRole="button" style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 5 }}><ArrowLeft size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '700' }}>Volver a Study On</Text></Pressable>
      <PanelConfiguracion {...props} />
    </ScrollView>}
  </SafeAreaView>;
}
