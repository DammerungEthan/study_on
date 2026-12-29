import { descifrarRespaldo, esRespaldoCifrado } from '../datos/cifradoRespaldo';
import { tr } from '../i18n';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { ArrowLeft, RotateCcw, Settings2 } from 'lucide-react-native';
import { ESTILOS_BASE } from '../datos/estilos';
import { PALETAS, inicial } from '../datos/constantes';
import { PanelConfiguracion } from '../componentes/PanelConfiguracion';
import { BarraTituloVentana } from '../componentes/BarraTituloVentana';
import { reproducirTonoTemporizador } from '../datos/sonidoTemporizador';
import { crearEstilosGlobales } from '../datos/estilosWeb';
import { obtenerEstiloControles } from '../datos/presentacion';

const contextoVacio = { datos: inicial, github: { estado: {}, mensaje: '', sincronizando: false, conflicto: false } };
const MENSAJES_EXPORTACION_RESPALDO = new Set([
  tr('El respaldo supera el límite de 50 MB. Reduce o exporta aparte las imágenes grandes.'),
  tr('El archivo supera el límite permitido. Elige una ubicación o contenido más pequeño.'),
  tr('No hay espacio suficiente para guardar el respaldo. Libera espacio y vuelve a intentarlo.'),
  tr('Study On no tiene permiso para guardar en esa carpeta. Elige otra ubicación o revisa sus permisos.'),
  tr('No se pudo escribir el archivo. Elige otra ubicación y comprueba que permita guardar.'),
  tr('No se pudo preparar el respaldo. Comprueba el almacenamiento local y vuelve a intentarlo.')
]);
const MENSAJES_IMPORTACION_RESPALDO = new Set([
  tr('Este respaldo se creó con una versión más reciente de Study On. Actualiza la aplicación para importarlo; tus datos actuales se conservaron.'),
  tr('El respaldo supera el límite de 50 MB. Tus datos actuales se conservaron.'),
  tr('El archivo no contiene un JSON válido. Tus datos actuales se conservaron.'),
  tr('El respaldo contiene datos no válidos o incompatibles. Tus datos actuales se conservaron.'),
  tr('No se pudo guardar el respaldo completo. El perfil anterior se conserva; comprueba el espacio y los permisos del almacenamiento.'),
  tr('No se pudo importar el respaldo. Comprueba que sea un archivo JSON válido de Study On. Tus datos actuales se conservaron.')
]);
const preferenciasIniciales = { tema: inicial.tema, tipografia: inicial.tipografia, estiloControles: inicial.estiloControles, escalaTexto: inicial.escalaTexto, paginaInicial: inicial.paginaInicial, tonoTemporizador: inicial.tonoTemporizador, volumenTemporizador: inicial.volumenTemporizador, playlistMusicaInicial: inicial.playlistMusicaInicial, volumenMusicaInicial: inicial.volumenMusicaInicial, repetirMusica: inicial.repetirMusica, aleatorioMusica: inicial.aleatorioMusica, pausarMusicaAlTerminarTemporizador: inicial.pausarMusicaAlTerminarTemporizador, mostrarAppAlVencerTemporizador: inicial.mostrarAppAlVencerTemporizador, reducirMovimiento: inicial.reducirMovimiento, arrastrarHabilitado: inicial.arrastrarHabilitado, metaSemanalMinutos: inicial.metaSemanalMinutos, preferenciasMetricas: inicial.preferenciasMetricas, sincronizacionGithub: inicial.sincronizacionGithub };

export function VentanaConfiguracion() {
  const [contexto, setContexto] = useState(contextoVacio);
  const [token, setToken] = useState('');
  const [cargando, setCargando] = useState(true);
  const [mensaje, setMensaje] = useState('');
  const respaldoRef = useRef(null);
  // Contenido cifrado a la espera de la contraseña.
  const [respaldoProtegido, setRespaldoProtegido] = useState(null);
  const datos = contexto.datos || inicial;
  const T = PALETAS[datos.tema] || PALETAS['Violeta nocturno'];
  const controles = obtenerEstiloControles(datos.estiloControles);
  const C = useMemo(() => ({ panel: [ESTILOS_BASE.panel, { backgroundColor: T.panel, borderColor: 'transparent', borderWidth: 0, borderRadius: controles.radioPanel, shadowOpacity: 0, elevation: 0 }], button: [ESTILOS_BASE.boton, { backgroundColor: T.accent, borderWidth: 0, borderRadius: controles.radioControl }] }), [T, controles]);

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return;
    let style = document.getElementById('study-on-window-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'study-on-window-style';
      document.head.appendChild(style);
    }
    style.textContent = crearEstilosGlobales(T, datos.tipografia, datos.estiloControles, datos.reducirMovimiento, datos.escalaTexto);
    document.documentElement.dataset.studyReduceMotion = datos.reducirMovimiento ? 'true' : 'false';
  }, [T, datos.tipografia, datos.estiloControles, datos.reducirMovimiento, datos.escalaTexto]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.getSettingsContext) { setMensaje(tr('Esta ventana requiere la aplicación de escritorio Study On.')); setCargando(false); return undefined; }
    const quitar = api.onSettingsUpdate?.(siguiente => setContexto(siguiente || contextoVacio));
    api.getSettingsContext().then(siguiente => setContexto(siguiente || contextoVacio)).catch(error => {
      console.error('No se pudo cargar el contexto de Configuración.', error?.name || 'Error');
      setMensaje(tr('No se pudieron cargar las preferencias. Cierra y vuelve a abrir Configuración; tus datos académicos no se modificaron.'));
    }).finally(() => setCargando(false));
    return () => quitar?.();
  }, []);

  const accion = async valor => {
    try { setMensaje(''); return await window.electronAPI.settingsAction(valor); }
    catch (error) {
      console.error('Falló una acción de Configuración.', error?.name || 'Error');
      const mensajes = { preferencia: tr('No se guardó la preferencia. Vuelve a intentarlo.'), exportar: tr('No se pudo exportar el respaldo. Comprueba espacio y permisos.'), importar: tr('No se importó el respaldo. Revisa que el archivo sea válido y vuelve a intentarlo.'), restablecer: tr('No se pudieron restablecer las preferencias. Tus datos académicos siguen intactos.'), conectar: tr('No se pudo conectar con GitHub. Revisa la conexión y los permisos.'), subir: tr('No se pudo subir el respaldo a GitHub. Revisa la conexión y el estado del repositorio.'), restaurar: tr('No se pudo restaurar el respaldo de GitHub. Los datos locales no se reemplazaron.'), reemplazar: tr('No se pudo reemplazar el respaldo remoto. La copia local sigue disponible.'), desconectar: tr('No se pudo desconectar GitHub. Vuelve a intentarlo.') };
      const mensajeSeguro = valor?.tipo === 'exportar' && MENSAJES_EXPORTACION_RESPALDO.has(error?.message)
        ? error.message
        : valor?.tipo === 'importar' && MENSAJES_IMPORTACION_RESPALDO.has(error?.message)
          ? error.message
          : mensajes[valor?.tipo] || tr('No se pudo completar la acción. Vuelve a intentarlo.');
      setMensaje(mensajeSeguro);
      return null;
    }
  };
  const cambiar = async (campo, valor) => {
    const resultado = await accion({ tipo: 'preferencia', campo, valor });
    if (resultado?.enviada) setContexto(actual => ({ ...actual, datos: { ...actual.datos, [campo]: valor } }));
  };
  const previsualizarTono = async () => {
    try {
      const disponible = await reproducirTonoTemporizador(datos.tonoTemporizador, datos.volumenTemporizador);
      if (!disponible) setMensaje(tr('La previsualización de audio no está disponible en este dispositivo.'));
    } catch (error) { console.error('Falló la previsualización del tono.', error?.name || 'Error'); setMensaje(tr('No se pudo reproducir el tono. Revisa el volumen del sistema y vuelve a probar.')); }
  };
  const restaurar = async contenido => {
    const resultado = await accion({ tipo: 'importar', contenido });
    if (resultado && !resultado.cancelada) setMensaje(tr('Respaldo restaurado.'));
  };
  const importar = async archivo => {
    if (!archivo) return;
    setRespaldoProtegido(null);
    try {
      // Un respaldo cifrado ocupa un tercio más que su contenido.
      if (archivo.size > 68 * 1024 * 1024) { setMensaje(tr('El respaldo supera el límite de 50 MB. Elige un archivo más pequeño.')); return; }
      const contenido = await archivo.text();
      if (esRespaldoCifrado(contenido)) { setMensaje(''); setRespaldoProtegido(contenido); return; }
      if (archivo.size > 50 * 1024 * 1024) { setMensaje(tr('El respaldo supera el límite de 50 MB. Elige un archivo más pequeño.')); return; }
      await restaurar(contenido);
    } catch (error) { console.error('Falló la lectura del respaldo seleccionado.', error?.name || 'Error'); setMensaje(tr('No se pudo leer el archivo de respaldo. Comprueba que sea accesible y vuelve a seleccionarlo.')); }
  };
  const abrirProtegido = async clave => {
    try {
      setMensaje('');
      const contenido = await descifrarRespaldo(respaldoProtegido, clave);
      setRespaldoProtegido(null);
      await restaurar(contenido);
    } catch (error) { setMensaje(error.message); }
  };
  const githubEstado = contexto.github?.estado || {};
  const props = {
    T, C, paletas: PALETAS, tema: datos.tema, tipografia: datos.tipografia, estiloControles: datos.estiloControles,
    escalaTexto: datos.escalaTexto, paginaInicial: datos.paginaInicial, tonoTemporizador: datos.tonoTemporizador, volumenTemporizador: datos.volumenTemporizador,
    playlistMusicaInicial: datos.playlistMusicaInicial, volumenMusicaInicial: datos.volumenMusicaInicial, repetirMusica: datos.repetirMusica, aleatorioMusica: datos.aleatorioMusica,
    pausarMusicaAlTerminarTemporizador: datos.pausarMusicaAlTerminarTemporizador, mostrarAppAlVencerTemporizador: datos.mostrarAppAlVencerTemporizador, reducirMovimiento: datos.reducirMovimiento, arrastrarHabilitado: datos.arrastrarHabilitado,
    metaSemanalMinutos: datos.metaSemanalMinutos, preferenciasMetricas: datos.preferenciasMetricas, respaldoRef,
    alCambiarTema: valor => cambiar('tema', valor), alCambiarTipografia: valor => cambiar('tipografia', valor),
    alCambiarEstiloControles: valor => cambiar('estiloControles', valor), alCambiarEscalaTexto: valor => cambiar('escalaTexto', valor), alCambiarPaginaInicial: valor => cambiar('paginaInicial', valor),
    alCambiarTonoTemporizador: valor => cambiar('tonoTemporizador', valor), alCambiarVolumenTemporizador: valor => cambiar('volumenTemporizador', valor), alPrevisualizarTono: previsualizarTono,
    alCambiarPlaylistMusica: valor => cambiar('playlistMusicaInicial', valor), alCambiarVolumenMusica: valor => cambiar('volumenMusicaInicial', valor),
    alCambiarRepetirMusica: valor => cambiar('repetirMusica', valor), alCambiarAleatorioMusica: valor => cambiar('aleatorioMusica', valor),
    alCambiarPausarMusica: valor => cambiar('pausarMusicaAlTerminarTemporizador', valor), alCambiarMostrarAppAlVencer: valor => cambiar('mostrarAppAlVencerTemporizador', valor), alCambiarReducirMovimiento: valor => cambiar('reducirMovimiento', valor),
    alCambiarArrastre: valor => cambiar('arrastrarHabilitado', valor),
    alCambiarMetaSemanal: valor => cambiar('metaSemanalMinutos', valor), alCambiarPreferenciasMetricas: valor => cambiar('preferenciasMetricas', valor),
    alExportarRespaldo: async clave => {
      const resultado = await accion({ tipo: 'exportar', ...(clave ? { clave } : {}) });
      if (resultado && !resultado.cancelada) setMensaje(tr('Respaldo exportado.'));
      return Boolean(resultado && !resultado.cancelada);
    },
    alImportarRespaldo: importar,
    respaldoProtegido: Boolean(respaldoProtegido), alAbrirProtegido: abrirProtegido, alCancelarProtegido: () => { setRespaldoProtegido(null); setMensaje(''); },
    github: {
      estado: githubEstado, token, mensaje: contexto.github?.mensaje || '', sincronizando: contexto.github?.sincronizando, conflicto: contexto.github?.conflicto,
      automatico: datos.sincronizacionGithub, alCambiarToken: setToken,
      alConectar: async () => { const resultado = await accion({ tipo: 'conectar', token }); if (resultado?.enviada) setToken(''); }, alCambiarAutomatico: () => cambiar('sincronizacionGithub', !datos.sincronizacionGithub),
      alSubir: () => void accion({ tipo: 'subir' }), alRestaurar: () => void accion({ tipo: 'restaurar' }),
      alReemplazar: () => void accion({ tipo: 'reemplazar' }), alDesconectar: () => void accion({ tipo: 'desconectar' })
    }
  };
  const restablecer = async () => {
    const resultado = await accion({ tipo: 'restablecer' });
    if (resultado?.enviada) setContexto(actual => ({ ...actual, datos: { ...actual.datos, ...preferenciasIniciales } }));
  };

  return <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }}>
    <BarraTituloVentana T={T} titulo="Study On" />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingVertical: 13, borderBottomWidth: 1, borderColor: T.line }}>
      <Settings2 size={20} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 18, fontWeight: '900' }}>{tr('Configuración')}</Text></View>
      <Pressable onPress={restablecer} accessibilityRole="button" style={{ padding: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}><RotateCcw size={14} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Restaurar valores')}</Text></Pressable>
    </View>
    {mensaje ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ color: [tr('Respaldo exportado.'), tr('Respaldo restaurado.')].includes(mensaje) ? T.accent2Text : T.orangeText || T.accentText, fontSize: 12, paddingHorizontal: 18, paddingTop: 8 }}>{mensaje}</Text> : null}
    {cargando ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: T.muted }}>{tr('Cargando preferencias…')}</Text></View> : <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 30, gap: 12 }}>
      <Pressable dataSet={{ studySettingsBack: true }} onPress={() => window.electronAPI?.returnToMainFromSettings?.().catch(error => { console.error('No se pudo volver a la ventana principal.', error?.name || 'Error'); setMensaje(tr('No se pudo volver a Study On. Vuelve a intentarlo.')); })} accessibilityRole="button" style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 5 }}><ArrowLeft size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Volver a Study On')}</Text></Pressable>
      <PanelConfiguracion {...props} />
    </ScrollView>}
  </SafeAreaView>;
}
