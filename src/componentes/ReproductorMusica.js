import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Music2, Pause, Play, Repeat, SkipForward, Trash2, Upload, X } from 'lucide-react-native';

const tamanoLegible = bytes => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;

export function ReproductorMusica({ T, C }) {
  const [abierto, setAbierto] = useState(false);
  const [biblioteca, setBiblioteca] = useState([]);
  const [pistaId, setPistaId] = useState('');
  const [reproduciendo, setReproduciendo] = useState(false);
  const [repetir, setRepetir] = useState(false);
  const [volumen, setVolumen] = useState(0.45);
  const [error, setError] = useState('');
  const audioRef = useRef(null);
  const actual = useMemo(() => biblioteca.find(pista => pista.id === pistaId) || null, [biblioteca, pistaId]);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api?.listMusic) { setError('La música local necesita Study On para escritorio.'); return; }
    api.listMusic().then(pistas => setBiblioteca(Array.isArray(pistas) ? pistas : []))
      .catch(e => setError(e.message || 'No se pudo cargar la biblioteca musical.'));
  }, []);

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
      setError(`No se pudo reproducir ${pista.nombre}: ${e.message || 'formato no compatible o archivo no disponible.'}`);
    }
  };
  const alternar = async () => {
    if (!actual) return reproducir(biblioteca[0]);
    const audio = audioRef.current;
    if (reproduciendo) { audio?.pause(); setReproduciendo(false); }
    else if (audio?.src) {
      try { await audio.play(); setReproduciendo(true); }
      catch (e) { setError(`No se pudo reanudar la pista: ${e.message || e}`); }
    } else reproducir(actual);
  };
  const siguiente = () => {
    if (!biblioteca.length) return;
    const indice = biblioteca.findIndex(pista => pista.id === pistaId);
    void reproducir(biblioteca[(indice + 1 + biblioteca.length) % biblioteca.length]);
  };
  const importar = async () => {
    try {
      setError('');
      const pista = await window.electronAPI.importMusic();
      if (pista?.cancelada) return;
      if (pista?.id) setBiblioteca(actual => [...actual, pista]);
    } catch (e) { setError(e.message || 'No se pudo importar el audio.'); }
  };
  const eliminar = async pista => {
    try {
      if (pista.id === pistaId) { audioRef.current?.pause(); audioRef.current.src = ''; setReproduciendo(false); setPistaId(''); }
      await window.electronAPI.removeMusic(pista.id);
      setBiblioteca(actual => actual.filter(item => item.id !== pista.id));
    } catch (e) { setError(e.message || 'No se pudo quitar la pista.'); }
  };
  const cambiarVolumen = valor => {
    const siguienteVolumen = Number(valor) / 100;
    setVolumen(siguienteVolumen);
    if (audioRef.current) audioRef.current.volume = siguienteVolumen;
  };

  return <>
    <Pressable onPress={() => setAbierto(true)} accessibilityRole="button" accessibilityLabel="Abrir reproductor de música local" style={[C.button, { minHeight: 29, paddingHorizontal: 9, paddingVertical: 4, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: T.panel2 }]}><Music2 size={13} color={T.accent} /><Text style={{ color: T.text, fontSize: 9, fontWeight: '800' }}>Música</Text></Pressable>
    <audio ref={audioRef} preload="none" onPlay={() => setReproduciendo(true)} onPause={() => setReproduciendo(false)} onEnded={() => { if (!repetir) setReproduciendo(false); }} />
    <Modal transparent animationType="fade" visible={abierto} onRequestClose={() => setAbierto(false)}>
      <Pressable onPress={() => setAbierto(false)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0009', padding: 18 }}>
        <Pressable onPress={evento => evento.stopPropagation()} style={{ width: '100%', maxWidth: 520, maxHeight: '90%', padding: 18, borderRadius: 16, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Music2 size={18} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>Música local</Text><Text style={{ color: T.muted, fontSize: 9 }}>Se guarda en este equipo; el audio no se incluye en los respaldos.</Text></View><Pressable onPress={() => setAbierto(false)} accessibilityLabel="Cerrar reproductor" style={{ padding: 5 }}><X size={16} color={T.muted} /></Pressable></View>
          {actual && <View style={[C.panel, { padding: 11, gap: 8 }]}><Text numberOfLines={1} style={{ color: T.text, fontSize: 11, fontWeight: '800' }}>{actual.nombre}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Pressable onPress={() => void alternar()} accessibilityRole="button" accessibilityLabel={reproduciendo ? 'Pausar música' : 'Reproducir música'} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: T.accent }}>{reproduciendo ? <Pause size={15} color="#fff" /> : <Play size={15} color="#fff" />}</Pressable><Pressable onPress={siguiente} accessibilityRole="button" accessibilityLabel="Siguiente pista" style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: T.panel2 }}><SkipForward size={15} color={T.accent} /></Pressable><Pressable onPress={() => { setRepetir(valor => !valor); if (audioRef.current) audioRef.current.loop = !repetir; }} accessibilityRole="button" accessibilityState={{ selected: repetir }} accessibilityLabel={repetir ? 'Desactivar repetición' : 'Repetir pista'} style={{ minWidth: 38, minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: repetir ? T.accent + '30' : T.panel2 }}><Repeat size={15} color={repetir ? T.accent : T.muted} /></Pressable><Text style={{ color: T.muted, fontSize: 9, marginLeft: 'auto' }}>Volumen {Math.round(volumen * 100)}%</Text></View><input aria-label="Volumen de música" type="range" min="0" max="100" value={Math.round(volumen * 100)} onChange={evento => cambiarVolumen(evento.target.value)} /></View>}
          {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={{ flex: 1, color: T.text, fontSize: 11, fontWeight: '800' }}>Biblioteca ({biblioteca.length})</Text><Pressable onPress={() => void importar()} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.accent }}><Upload size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Importar audio</Text></Pressable></View>
          <Text style={{ color: T.muted, fontSize: 8 }}>MP3, WAV u OGG · máximo 100 MB por pista · copiada a la carpeta privada de Study On.</Text>
          <ScrollView style={{ maxHeight: 250 }} contentContainerStyle={{ gap: 5 }}>{biblioteca.map(pista => <View key={pista.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, padding: 8, borderRadius: 8, backgroundColor: pista.id === pistaId ? T.accent + '20' : T.panel2 }}><Pressable onPress={() => void reproducir(pista)} accessibilityRole="button" accessibilityLabel={`Reproducir ${pista.nombre}`} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: pista.id === pistaId ? T.accent : T.text, fontSize: 10, fontWeight: '700' }}>{pista.nombre}</Text><Text style={{ color: T.muted, fontSize: 8 }}>{pista.extension.slice(1).toUpperCase()} · {tamanoLegible(pista.bytes)}</Text></Pressable><Pressable onPress={() => void eliminar(pista)} accessibilityRole="button" accessibilityLabel={`Quitar ${pista.nombre}`} style={{ padding: 6 }}><Trash2 size={13} color={T.danger} /></Pressable></View>)}</ScrollView>
          {!biblioteca.length && <Text style={{ color: T.muted, fontSize: 9 }}>Importa una pista local para crear tu cola.</Text>}
        </Pressable>
      </Pressable>
    </Modal>
  </>;
}
