import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BotonAccion } from './ElementosBase';
import { FolderOpen, Music2, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Trash2, Upload, X } from 'lucide-react-native';
import { curva } from '../datos/curva';

const tamanoLegible = bytes => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

export function ReproductorMusica({ T, C, playlistInicial = 'general', volumenInicial = 45, repetirInicial = false, aleatorioInicial = false, pausarAlTerminar = false, alCambiarVolumen, alCambiarRepetir, alCambiarAleatorio, sinBordes = false }) {
  const { width: anchoVentana } = useWindowDimensions();
  const compacto = anchoVentana < 900;
  const [abierto, setAbierto] = useState(false);
  const [biblioteca, setBiblioteca] = useState([]);
  const [playlists, setPlaylists] = useState({ general: [], concentracion: [] });
  const [playlistActiva, setPlaylistActiva] = useState(playlistInicial);
  const [pistaId, setPistaId] = useState('');
  const [reproduciendo, setReproduciendo] = useState(false);
  const [repetir, setRepetir] = useState(repetirInicial);
  const [aleatorio, setAleatorio] = useState(aleatorioInicial);
  const [volumen, setVolumen] = useState(volumenInicial / 100);
  const [error, setError] = useState('');
  const [infoImportacion, setInfoImportacion] = useState('');
  const audioRef = useRef(null);
  const actual = useMemo(() => biblioteca.find(pista => pista.id === pistaId) || null, [biblioteca, pistaId]);
  const pistasVisibles = useMemo(() => biblioteca.filter(pista => playlists[playlistActiva]?.includes(pista.id)), [biblioteca, playlists, playlistActiva]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.listMusic) { setError(tr('La música local necesita Study On para escritorio.')); return; }
    api.listMusic().then(resultado => {
      setBiblioteca(Array.isArray(resultado?.pistas) ? resultado.pistas : []);
      setPlaylists(resultado?.playlists || { general: (resultado?.pistas || []).map(pista => pista.id), concentracion: [] });
    })
      .catch(() => setError(tr('No se pudo cargar la biblioteca musical. Vuelve a abrir el reproductor e inténtalo de nuevo.')));
  }, []);

  useEffect(() => {
    setPlaylistActiva(playlistInicial);
    setVolumen(volumenInicial / 100);
    setRepetir(repetirInicial);
    setAleatorio(aleatorioInicial);
    if (audioRef.current) {
      audioRef.current.volume = volumenInicial / 100;
      audioRef.current.loop = repetirInicial;
    }
  }, [playlistInicial, volumenInicial, repetirInicial, aleatorioInicial]);

  useEffect(() => {
    const temporizadorVencido = () => {
      if (pausarAlTerminar && audioRef.current && !audioRef.current.paused) audioRef.current.pause();
    };
    window.addEventListener('study-on:temporizador-vencido', temporizadorVencido);
    return () => window.removeEventListener('study-on:temporizador-vencido', temporizadorVencido);
  }, [pausarAlTerminar]);


  const reproducir = async pista => {
    const audio = audioRef.current;
    if (!audio || !pista) return;
    try {
      setError('');
      setPistaId(pista.id);
      audio.src = window.electronAPI.musicUrl(pista.id);
      audio.volume = volumen;
      audio.loop = repetir;
      await audio.play();
      setReproduciendo(true);
    } catch (e) {
      setReproduciendo(false);
      setError(tr('No se pudo reproducir “{0}”. Comprueba que el archivo siga disponible y sea MP3, WAV u OGG.', pista.nombre));
    }
  };
  const alternar = async () => {
    if (!actual) return reproducir(pistasVisibles[0]);
    const audio = audioRef.current;
    if (reproduciendo) { audio?.pause(); setReproduciendo(false); }
    else if (audio?.src) {
      try { await audio.play(); setReproduciendo(true); }
      catch { setError(tr('No se pudo reanudar la pista. Comprueba el archivo y vuelve a intentarlo.')); }
    } else reproducir(actual);
  };
  const siguiente = () => {
    if (!pistasVisibles.length) return;
    if (aleatorio && pistasVisibles.length > 1) {
      const alternativas = pistasVisibles.filter(pista => pista.id !== pistaId);
      void reproducir(alternativas[Math.floor(Math.random() * alternativas.length)]);
      return;
    }
    const indice = pistasVisibles.findIndex(pista => pista.id === pistaId);
    void reproducir(pistasVisibles[(indice + 1 + pistasVisibles.length) % pistasVisibles.length]);
  };
  const anterior = () => {
    if (!pistasVisibles.length) return;
    const indice = pistasVisibles.findIndex(pista => pista.id === pistaId);
    void reproducir(pistasVisibles[(indice - 1 + pistasVisibles.length) % pistasVisibles.length]);
  };
  const cambiarPlaylist = playlist => {
    setPlaylistActiva(playlist);
    const ids = playlists[playlist] || [];
    if (pistaId && !ids.includes(pistaId)) {
      const primera = biblioteca.find(pista => ids.includes(pista.id));
      if (primera && reproduciendo) void reproducir(primera);
      else if (primera) {
        audioRef.current?.pause();
        if (audioRef.current) { audioRef.current.src = window.electronAPI.musicUrl(primera.id); audioRef.current.load(); }
        setPistaId(primera.id);
        setReproduciendo(false);
      }
      else { audioRef.current?.pause(); if (audioRef.current) audioRef.current.src = ''; setPistaId(''); setReproduciendo(false); }
    }
  };
  const alternarPlaylist = async (pista, playlist) => {
    try {
      const resultado = await window.electronAPI.toggleMusicPlaylist(pista.id, playlist);
      setPlaylists(resultado.playlists);
      if (playlist === playlistActiva && !resultado.playlists[playlist].includes(pista.id) && pista.id === pistaId) {
        const siguientePista = biblioteca.find(item => item.id !== pista.id && resultado.playlists[playlist].includes(item.id));
        if (siguientePista && reproduciendo) void reproducir(siguientePista);
        else if (siguientePista) {
          audioRef.current?.pause();
          if (audioRef.current) { audioRef.current.src = window.electronAPI.musicUrl(siguientePista.id); audioRef.current.load(); }
          setPistaId(siguientePista.id);
          setReproduciendo(false);
        }
        else { audioRef.current?.pause(); if (audioRef.current) audioRef.current.src = ''; setPistaId(''); setReproduciendo(false); }
      }
    } catch { setError(tr('No se pudo actualizar la playlist. Vuelve a intentarlo.')); }
  };
  const importar = async () => {
    try {
      setError('');
      const pista = await window.electronAPI.importMusic();
      if (pista?.cancelada) return;
      if (pista?.id) {
        setBiblioteca(actual => [...actual, pista]);
        setPlaylists(actual => ({ ...actual, general: [...actual.general, pista.id] }));
      }
    } catch { setError(tr('No se pudo importar la pista. Elige MP3, WAV u OGG de hasta 100 MB y comprueba el espacio disponible.')); }
  };
  const importarCarpeta = async () => {
    try {
      setError('');
      setInfoImportacion('');
      const resultado = await window.electronAPI.importMusicFolder();
      if (resultado?.cancelada) return;
      const nuevas = Array.isArray(resultado?.pistas) ? resultado.pistas : [];
      if (nuevas.length) {
        setBiblioteca(actual => [...actual, ...nuevas]);
        setPlaylists(actual => ({ ...actual, general: [...actual.general, ...nuevas.map(pista => pista.id)] }));
      }
      const omitidas = Number(resultado?.omitidas) || 0;
      const limite = resultado?.limiteAlcanzado ? tr(' Se alcanzó el límite de exploración de la carpeta.') : '';
      setInfoImportacion(nuevas.length
        ? tr('Se importaron {0} pistas{1}.{2}', nuevas.length, omitidas ? tr('; se omitieron {0} por formato, tamaño o lectura', omitidas) : '', limite)
        : tr('No se encontraron pistas compatibles.{0}{1}', omitidas ? tr(' Se omitieron {0}.', omitidas) : '', limite));
    } catch { setError(tr('No se pudo importar la carpeta. Comprueba que siga disponible y que Study On tenga espacio para copiar la música.')); }
  };
  const eliminar = async pista => {
    try {
      const detalle = pista.id === pistaId && reproduciendo ? tr(' También se detendrá la reproducción.') : '';
      if (!window.confirm(tr('¿Quitar «{0}» de toda la biblioteca y sus playlists?{1} Esta acción no se puede deshacer.', pista.nombre, detalle))) return;
      if (pista.id === pistaId) { audioRef.current?.pause(); audioRef.current.src = ''; setReproduciendo(false); setPistaId(''); }
      await window.electronAPI.removeMusic(pista.id);
      setBiblioteca(actual => actual.filter(item => item.id !== pista.id));
      setPlaylists(actual => Object.fromEntries(Object.entries(actual).map(([clave, ids]) => [clave, ids.filter(id => id !== pista.id)])));
    } catch { setError(tr('No se pudo quitar la pista de la biblioteca. Comprueba el espacio y vuelve a intentarlo.')); }
  };
  const cambiarVolumen = valor => {
    const siguienteVolumen = Number(valor) / 100;
    setVolumen(siguienteVolumen);
    if (audioRef.current) audioRef.current.volume = siguienteVolumen;
    alCambiarVolumen?.(Math.round(siguienteVolumen * 100));
  };

  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {actual && <View style={{ width: 218, minHeight: 30, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 5, borderRadius: curva(8), borderWidth: sinBordes ? 0 : 1, borderColor: T.line, backgroundColor: sinBordes ? 'transparent' : T.panel }}>
        <Text numberOfLines={1} title={actual.nombre} accessibilityLabel={tr('Pista seleccionada: {0}', actual.nombre)} style={{ width: 82, color: T.text, fontSize: 12, fontWeight: '700' }}>{actual.nombre}</Text>
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4 }}>
          <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={anterior} accessibilityRole="button" accessibilityLabel={tr('Pista anterior')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><SkipBack size={13} color={T.accent} /></Pressable>
          <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={() => void alternar()} accessibilityRole="button" accessibilityLabel={reproduciendo ? tr('Pausar música') : tr('Reproducir música')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
            {reproduciendo ? <Pause size={13} color={T.accent} /> : <Play size={13} color={T.accent} />}
          </Pressable>
          <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={siguiente} accessibilityRole="button" accessibilityLabel={tr('Siguiente pista')} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}><SkipForward size={13} color={T.accent} /></Pressable>
        </View>
      </View>}
      <Pressable dataSet={sinBordes ? { studyWindowAction: true } : undefined} onPress={() => setAbierto(true)} accessibilityRole="button" accessibilityLabel={tr('Abrir reproductor de música local')} title={tr('Música')} style={[C.button, { minHeight: 29, paddingHorizontal: compacto ? 6 : 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: sinBordes ? 'transparent' : T.panel2, ...(sinBordes ? { borderWidth: 0, borderColor: 'transparent' } : {}) }]}><Music2 size={13} color={T.accent} />{!compacto && <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Música')}</Text>}</Pressable>
    </View>
    <audio ref={audioRef} preload="none" onPlay={() => setReproduciendo(true)} onPause={() => setReproduciendo(false)} onEnded={() => { if (!repetir) setReproduciendo(false); }} />
    <Modal transparent animationType="fade" visible={abierto} onRequestClose={() => setAbierto(false)}>
      <Pressable onPress={() => setAbierto(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009', padding: 18 }}>
        <Pressable onPress={evento => evento.stopPropagation()} dataSet={{ studyDialog: true }} style={{ width: '100%', maxWidth: 520, maxHeight: '90%', padding: 18, borderRadius: curva(14), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Music2 size={18} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>{tr('Música local')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Se guarda en este equipo; el audio no se incluye en los respaldos.')}</Text></View><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => setAbierto(false)} accessibilityLabel={tr('Cerrar reproductor')} style={{ padding: 5 }}><X size={16} color={T.muted} /></Pressable></View>
          {actual && <View style={[C.panel, { padding: 11, gap: 8 }]}><Text numberOfLines={1} style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{actual.nombre}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Pressable onPress={() => void alternar()} accessibilityRole="button" accessibilityLabel={reproduciendo ? tr('Pausar música') : tr('Reproducir música')} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: T.accent }}>{reproduciendo ? <Pause size={15} color={T.onAccent} /> : <Play size={15} color={T.onAccent} />}</Pressable><Pressable onPress={anterior} accessibilityRole="button" accessibilityLabel={tr('Pista anterior')} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: T.panel2 }}><SkipBack size={15} color={T.accent} /></Pressable><Pressable onPress={siguiente} accessibilityRole="button" accessibilityLabel={tr('Siguiente pista')} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: T.panel2 }}><SkipForward size={15} color={T.accent} /></Pressable><Pressable onPress={() => { const nuevo = !repetir; setRepetir(nuevo); alCambiarRepetir?.(nuevo); if (audioRef.current) audioRef.current.loop = nuevo; }} accessibilityRole="button" accessibilityState={{ selected: repetir }} aria-pressed={repetir} accessibilityLabel={repetir ? tr('Desactivar repetición') : tr('Repetir pista')} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: repetir ? T.accent + '30' : T.panel2 }}><Repeat size={15} color={repetir ? T.accent : T.muted} /></Pressable><Pressable onPress={() => { const nuevo = !aleatorio; setAleatorio(nuevo); alCambiarAleatorio?.(nuevo); }} accessibilityRole="button" accessibilityState={{ selected: aleatorio }} aria-pressed={aleatorio} accessibilityLabel={aleatorio ? tr('Desactivar orden aleatorio') : tr('Activar orden aleatorio')} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: aleatorio ? T.accent + '30' : T.panel2 }}><Shuffle size={15} color={aleatorio ? T.accent : T.muted} /></Pressable><Text style={{ color: T.muted, fontSize: 12, marginLeft: 'auto' }}>{tr('Volumen') + ' '}{Math.round(volumen * 100)}%</Text></View><input aria-label={tr('Volumen de música')} type="range" min="0" max="100" value={Math.round(volumen * 100)} onChange={evento => cambiarVolumen(evento.target.value)} /></View>}
          {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
          {infoImportacion ? <Text accessibilityRole="status" style={{ color: T.accentText, fontSize: 12 }}>{infoImportacion}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[['general', tr('General')], ['concentracion', tr('Concentración')]].map(([idLista, nombre]) => <Pressable key={idLista} onPress={() => cambiarPlaylist(idLista)} accessibilityRole="tab" accessibilityState={{ selected: playlistActiva === idLista }} aria-selected={playlistActiva === idLista} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: curva(8), backgroundColor: playlistActiva === idLista ? T.accent : T.panel2 }}><Text style={{ color: playlistActiva === idLista ? '#fff' : T.text, fontSize: 12, fontWeight: '800' }}>{nombre} ({playlists[idLista]?.length || 0})</Text></Pressable>)}
            <Pressable onPress={() => void importar()} accessibilityRole="button" style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(8), backgroundColor: T.accent }}><Upload size={12} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Importar audio')}</Text></Pressable>
            <Pressable onPress={() => void importarCarpeta()} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(8), backgroundColor: T.panel2 }}><FolderOpen size={12} color={T.accent} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Importar carpeta')}</Text></Pressable>
          </View>
          <Text style={{ color: T.muted, fontSize: 12 }}>{tr('MP3, WAV u OGG · máximo 100 MB por pista · carpetas: hasta 100 pistas y 500 MB por importación. Los archivos se copian a la carpeta privada de Study On.')}</Text>
          <ScrollView style={{ maxHeight: 250 }} contentContainerStyle={{ gap: 5 }}>{pistasVisibles.map(pista => <View dataSet={{ studyZona: true }} key={pista.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, padding: 8, borderRadius: curva(8), backgroundColor: pista.id === pistaId ? T.accent + '20' : T.panel2 }}><Pressable dataSet={{ studyMusicTrackTitle: true }} onPress={() => void reproducir(pista)} accessibilityRole="button" accessibilityLabel={tr('Reproducir {0}', pista.nombre)} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: pista.id === pistaId ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{pista.nombre}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{pista.extension.slice(1).toUpperCase()} · {tamanoLegible(pista.bytes)}</Text></Pressable><Pressable dataSet={{ studyMusicTrackAction: true }} onPress={() => void alternarPlaylist(pista, 'concentracion')} accessibilityRole="button" accessibilityLabel={tr('{0} Concentración', playlists.concentracion.includes(pista.id) ? tr('Quitar de') : tr('Añadir a'))} style={{ padding: 5 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{playlists.concentracion.includes(pista.id) ? tr('En foco') : tr('+ Foco')}</Text></Pressable><View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Quitar {0} de toda la biblioteca', pista.nombre)} Icono={Trash2} onPress={() => void eliminar(pista)} peligro /></View></View>)}</ScrollView>
          {!pistasVisibles.length && <Text style={{ color: T.muted, fontSize: 12 }}>{playlistActiva === 'concentracion' ? tr('Aún no hay pistas de concentración. Añádelas desde General.') : tr('Importa una pista local para crear tu cola.')}</Text>}
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}
