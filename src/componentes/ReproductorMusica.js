import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { BotonAccion, estiloPestana } from './ElementosBase';
import { BotonDialogo, Confirmacion, Dialogo, PieDialogo } from './Dialogo';
import { Check, Music2, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward, Target, Trash2, Volume2 } from 'lucide-react-native';
import { curva } from '../datos/curva';

const tamanoLegible = bytes => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

export function ReproductorMusica({ T, C, playlistInicial = 'general', volumenInicial = 45, repetirInicial = false, aleatorioInicial = false, pausarAlTerminar = false, alCambiarVolumen, alCambiarRepetir, alCambiarAleatorio, sinBordes = false }) {
  const [porQuitar, setPorQuitar] = useState(null);
  const { width: anchoVentana, height: altoVentana } = useWindowDimensions();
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
      if (pista?.repetida) { setInfoImportacion(tr('“{0}” ya estaba en la biblioteca.', pista.nombre)); return; }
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
      const repetidas = Number(resultado?.repetidas) || 0;
      if (!nuevas.length && repetidas && !omitidas) { setInfoImportacion(tr('Esas pistas ya estaban en la biblioteca.') + limite); return; }
      setInfoImportacion(nuevas.length
        ? tr('Se importaron {0} pistas{1}.{2}', nuevas.length, omitidas ? tr('; se omitieron {0} por formato, tamaño o lectura', omitidas) : '', limite)
        : tr('No se encontraron pistas compatibles.{0}{1}', omitidas ? tr(' Se omitieron {0}.', omitidas) : '', limite));
    } catch { setError(tr('No se pudo importar la carpeta. Comprueba que siga disponible y que Study On tenga espacio para copiar la música.')); }
  };
  const eliminar = async pista => {
    try {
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

  const control = (etiqueta, Icono, accion, activo) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} title={etiqueta} aria-pressed={activo} dataSet={{ studyPlainButton: true }} onPress={accion} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: activo ? T.accent + '25' : 'transparent' }}><Icono size={15} color={activo ? T.accent : T.muted} /></Pressable>;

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
    {abierto && <Dialogo T={T} titulo={tr('Música local')} ancho={560} onCerrar={() => setAbierto(false)}>
      {/* Reproductor: la pista y sus controles, centrados. */}
      <View style={{ gap: 8, paddingBottom: 10, borderBottomWidth: 1, borderColor: T.line }}>
        <Text numberOfLines={1} style={{ color: actual ? T.text : T.muted, fontSize: 13, fontWeight: '700', textAlign: 'center' }}>{actual ? actual.nombre : tr('Elige una pista de la lista')}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
          {control(aleatorio ? tr('Desactivar orden aleatorio') : tr('Activar orden aleatorio'), Shuffle, () => { const nuevo = !aleatorio; setAleatorio(nuevo); alCambiarAleatorio?.(nuevo); }, aleatorio)}
          {control(tr('Pista anterior'), SkipBack, anterior)}
          <Pressable onPress={() => void alternar()} accessibilityRole="button" accessibilityLabel={reproduciendo ? tr('Pausar música') : tr('Reproducir música')} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: curva(21), backgroundColor: T.accent }}>{reproduciendo ? <Pause size={17} color={T.onAccent} /> : <Play size={17} color={T.onAccent} />}</Pressable>
          {control(tr('Siguiente pista'), SkipForward, siguiente)}
          {control(repetir ? tr('Desactivar repetición') : tr('Repetir pista'), Repeat, () => { const nuevo = !repetir; setRepetir(nuevo); alCambiarRepetir?.(nuevo); if (audioRef.current) audioRef.current.loop = nuevo; }, repetir)}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <Volume2 size={14} color={T.muted} />
          <input aria-label={tr('Volumen de música')} type="range" min="0" max="100" value={Math.round(volumen * 100)} onChange={evento => cambiarVolumen(evento.target.value)} style={{ width: '50%', accentColor: T.accent }} />
          <Text style={{ color: T.muted, fontSize: 12, width: 38, textAlign: 'right' }}>{Math.round(volumen * 100)}%</Text>
        </View>
      </View>
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
      {infoImportacion ? <Text accessibilityRole="status" style={{ color: T.accentText, fontSize: 12 }}>{infoImportacion}</Text> : null}
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 14, borderBottomWidth: 1, borderColor: T.line }}>
        {[['general', tr('General')], ['concentracion', tr('Concentración')]].map(([idLista, nombre]) => <Pressable key={idLista} onPress={() => cambiarPlaylist(idLista)} accessibilityRole="tab" aria-selected={playlistActiva === idLista} dataSet={{ studyPlainButton: true }} style={estiloPestana(T, playlistActiva === idLista)}><Text style={{ color: playlistActiva === idLista ? T.accentText : T.muted, fontSize: 12, fontWeight: '700' }}>{nombre} ({playlists[idLista]?.length || 0})</Text></Pressable>)}
      </View>
      <ScrollView style={{ height: Math.max(120, Math.min(300, altoVentana - 440)) }}>
        {pistasVisibles.map(pista => {
          const enFoco = playlists.concentracion.includes(pista.id);
          const etiquetaFoco = tr('{0} Concentración', enFoco ? tr('Quitar de') : tr('Añadir a'));
          return <View dataSet={{ studyZona: true }} key={pista.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8, borderBottomWidth: 1, borderColor: T.line, backgroundColor: pista.id === pistaId ? T.accent + '18' : 'transparent' }}>
            <Pressable dataSet={{ studyMusicTrackTitle: true, studyPlainButton: true }} onPress={() => void reproducir(pista)} accessibilityRole="button" accessibilityLabel={tr('Reproducir {0}', pista.nombre)} style={{ flex: 1, minWidth: 0, paddingVertical: 6 }}>
              <Text numberOfLines={1} style={{ color: pista.id === pistaId ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{pista.nombre}</Text>
              <Text style={{ color: T.muted, fontSize: 11 }}>{pista.extension.slice(1).toUpperCase()} · {tamanoLegible(pista.bytes)}</Text>
            </Pressable>
            {/* En Concentración siempre visible; el resto aparece al pasar el ratón. */}
            <View dataSet={enFoco ? undefined : { studyAcciones: true }}><BotonAccion T={T} etiqueta={etiquetaFoco} title={etiquetaFoco} Icono={enFoco ? Check : Target} onPress={() => void alternarPlaylist(pista, 'concentracion')} /></View>
            <View dataSet={{ studyAcciones: true }}><BotonAccion T={T} etiqueta={tr('Quitar {0} de toda la biblioteca', pista.nombre)} title={tr('Quitar')} Icono={Trash2} peligro onPress={() => setPorQuitar(pista)} /></View>
          </View>;
        })}
        {!pistasVisibles.length && <Text style={{ color: T.muted, fontSize: 12, textAlign: 'center', paddingVertical: 24 }}>{playlistActiva === 'concentracion' ? tr('Aún no hay pistas de concentración. Añádelas desde General.') : tr('Importa una pista local para crear tu cola.')}</Text>}
      </ScrollView>
      <Text style={{ color: T.muted, fontSize: 11 }}>{tr('Se guarda en este equipo; el audio no se incluye en los respaldos.')} {tr('MP3, WAV u OGG · máximo 100 MB por pista · carpetas: hasta 100 pistas y 500 MB por importación. Los archivos se copian a la carpeta privada de Study On.')}</Text>
      <PieDialogo>
        <BotonDialogo T={T} texto={tr('Importar carpeta')} onPress={() => void importarCarpeta()} />
        <BotonDialogo T={T} principal texto={tr('Importar audio')} onPress={() => void importar()} />
      </PieDialogo>
    </Dialogo>}
    {porQuitar && <Confirmacion T={T} titulo={tr('Quitar canción')} accion={tr('Quitar')} onCerrar={() => setPorQuitar(null)} onAceptar={() => void eliminar(porQuitar)}
      mensaje={tr('¿Quitar «{0}» de toda la biblioteca y sus playlists?{1} Esta acción no se puede deshacer.', porQuitar.nombre, porQuitar.id === pistaId && reproduciendo ? tr(' También se detendrá la reproducción.') : '')} />}
  </>;
}
