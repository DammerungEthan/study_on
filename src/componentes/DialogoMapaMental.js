import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react-native';

const nuevoId = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const escapar = texto => String(texto || '').replace(/[&<>"']/g, caracter => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[caracter]));

export const mapaMentalVacio = () => ({
  version: 1,
  centro: 'Tema central',
  ramas: [
    { id: nuevoId(), texto: 'Idea principal 1', hijos: [] },
    { id: nuevoId(), texto: 'Idea principal 2', hijos: [] },
    { id: nuevoId(), texto: 'Idea principal 3', hijos: [] }
  ]
});

export const normalizarMapaMental = modelo => {
  const origen = modelo && typeof modelo === 'object' ? modelo : {};
  const ramas = Array.isArray(origen.ramas) ? origen.ramas.slice(0, 12).map(rama => ({
    id: String(rama?.id || nuevoId()).slice(0, 40),
    texto: String(rama?.texto || '').slice(0, 120),
    hijos: (Array.isArray(rama?.hijos) ? rama.hijos : []).slice(0, 6).map(hijo => ({
      id: String(hijo?.id || nuevoId()).slice(0, 40),
      texto: String(hijo?.texto || '').slice(0, 120)
    }))
  })) : [];
  return { version: 1, centro: String(origen.centro || 'Tema central').slice(0, 120), ramas };
};

export const leerModeloMapaMental = elemento => {
  try {
    const modelo = JSON.parse(decodeURIComponent(elemento?.getAttribute('data-mindmap-json') || ''));
    return normalizarMapaMental(modelo);
  } catch {
    return mapaMentalVacio();
  }
};

export const crearHtmlMapaMental = modeloEntrada => {
  const modelo = normalizarMapaMental(modeloEntrada);
  const ramasHtml = modelo.ramas.map(rama => `<div class="study-mindmap-branch"><span class="study-mindmap-label">${escapar(rama.texto || 'Nueva rama')}</span>${rama.hijos.length ? `<div class="study-mindmap-children">${rama.hijos.map(hijo => `<span class="study-mindmap-child">${escapar(hijo.texto || 'Subidea')}</span>`).join('')}</div>` : ''}</div>`).join('');
  const datos = encodeURIComponent(JSON.stringify(modelo));
  return `<div class="study-mindmap" data-mindmap-json="${datos}"><div class="study-mindmap-center">${escapar(modelo.centro)}</div><div class="study-mindmap-branches">${ramasHtml}</div></div>`;
};

const botonIcono = (Icono, etiqueta, accion, T, deshabilitado = false) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={accion} disabled={deshabilitado} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: T.panel2, opacity: deshabilitado ? 0.38 : 1 }}><Icono size={14} color={T.text} /></Pressable>;

export function DialogoMapaMental({ visible, T, compacto, alCerrar, alGuardar, mapaInicial, editando = false }) {
  const [mapa, setMapa] = useState(() => normalizarMapaMental(mapaInicial || mapaMentalVacio()));
  if (!visible) return null;

  const actualizarRama = (id, cambios) => setMapa(actual => ({ ...actual, ramas: actual.ramas.map(rama => rama.id === id ? { ...rama, ...cambios } : rama) }));
  const moverRama = (indice, direccion) => setMapa(actual => {
    const destino = indice + direccion;
    if (destino < 0 || destino >= actual.ramas.length) return actual;
    const ramas = [...actual.ramas];
    [ramas[indice], ramas[destino]] = [ramas[destino], ramas[indice]];
    return { ...actual, ramas };
  });
  const guardar = () => {
    const listo = normalizarMapaMental({ ...mapa, ramas: mapa.ramas.filter(rama => rama.texto.trim() || rama.hijos.some(hijo => hijo.texto.trim())) });
    if (!listo.ramas.length) listo.ramas.push({ id: nuevoId(), texto: 'Nueva idea', hijos: [] });
    alGuardar(listo);
  };
  const agregarRama = () => setMapa(actual => actual.ramas.length >= 12 ? actual : ({ ...actual, ramas: [...actual.ramas, { id: nuevoId(), texto: '', hijos: [] }] }));

  return <Modal transparent animationType="fade" visible={visible} onRequestClose={alCerrar}>
    <Pressable onPress={alCerrar} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#0009' }}>
      <Pressable onPress={evento => evento.stopPropagation()} style={{ width: compacto ? '100%' : 620, maxWidth: 720, maxHeight: '92%', padding: 18, borderRadius: 16, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 16, fontWeight: '800' }}>{editando ? 'Editar mapa mental' : 'Crear mapa mental'}</Text><Text style={{ color: T.muted, fontSize: 10, marginTop: 3 }}>Agrega ideas, subideas y reorganiza las ramas. Haz doble clic en el mapa de la nota para volver a editarlo.</Text></View>
          <Pressable onPress={agregarRama} disabled={mapa.ramas.length >= 12} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 9, backgroundColor: T.accent, opacity: mapa.ramas.length >= 12 ? 0.5 : 1 }}><Plus size={14} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>Rama</Text></Pressable>
        </View>
        <TextInput value={mapa.centro} onChangeText={centro => setMapa(actual => ({ ...actual, centro: centro.slice(0, 120) }))} placeholder="Tema central" placeholderTextColor={T.muted} accessibilityLabel="Tema central del mapa mental" style={{ color: T.text, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 8, padding: 9, fontSize: 11 }} />

        <ScrollView style={{ maxHeight: compacto ? 220 : 300 }} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
          {mapa.ramas.map((rama, indice) => <View key={rama.id} style={{ padding: 9, borderWidth: 1, borderColor: T.line, borderRadius: 10, backgroundColor: T.panel2, gap: 7 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ width: 22, color: T.muted, fontSize: 9, fontWeight: '700' }}>{String(indice + 1).padStart(2, '0')}</Text>
              <TextInput value={rama.texto} onChangeText={texto => actualizarRama(rama.id, { texto: texto.slice(0, 120) })} placeholder="Idea principal" placeholderTextColor={T.muted} accessibilityLabel={`Rama ${indice + 1}`} style={{ flex: 1, minWidth: 80, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 7, fontSize: 10 }} />
              {botonIcono(ArrowUp, 'Mover rama hacia arriba', () => moverRama(indice, -1), T, indice === 0)}
              {botonIcono(ArrowDown, 'Mover rama hacia abajo', () => moverRama(indice, 1), T, indice === mapa.ramas.length - 1)}
              {botonIcono(Plus, 'Agregar subidea', () => actualizarRama(rama.id, { hijos: rama.hijos.length >= 6 ? rama.hijos : [...rama.hijos, { id: nuevoId(), texto: '' }] }), T, rama.hijos.length >= 6)}
              {botonIcono(Trash2, 'Eliminar rama', () => setMapa(actual => ({ ...actual, ramas: actual.ramas.filter(item => item.id !== rama.id) })), T)}
            </View>
            {rama.hijos.map((hijo, hijoIndice) => <View key={hijo.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 28 }}>
              <Text style={{ color: T.accent, fontSize: 12 }}>↳</Text>
              <TextInput value={hijo.texto} onChangeText={texto => actualizarRama(rama.id, { hijos: rama.hijos.map(item => item.id === hijo.id ? { ...item, texto: texto.slice(0, 120) } : item) })} placeholder={`Subidea ${hijoIndice + 1}`} placeholderTextColor={T.muted} accessibilityLabel={`Subidea ${hijoIndice + 1} de la rama ${indice + 1}`} style={{ flex: 1, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 6, fontSize: 9 }} />
              {botonIcono(Trash2, 'Eliminar subidea', () => actualizarRama(rama.id, { hijos: rama.hijos.filter(item => item.id !== hijo.id) }), T)}
            </View>)}
          </View>)}
        </ScrollView>

        <View style={{ gap: 7 }}>
          <Text style={{ color: T.muted, fontSize: 9, fontWeight: '700', letterSpacing: 0.7 }}>VISTA PREVIA · {mapa.ramas.length} RAMAS</Text>
          <View style={{ alignItems: 'center', padding: 12, borderWidth: 1, borderColor: T.line, borderRadius: 12, backgroundColor: T.panel2, gap: 10 }}>
            <View style={{ maxWidth: '90%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: T.accent }}><Text numberOfLines={2} style={{ color: '#fff', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>{mapa.centro || 'Tema central'}</Text></View>
            <View style={{ width: 1, height: 12, backgroundColor: T.accent }} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 }}>
              {mapa.ramas.map(rama => <View key={rama.id} style={{ maxWidth: compacto ? 135 : 180, minWidth: 82, padding: 8, borderRadius: 9, backgroundColor: T.panel, borderWidth: 1, borderColor: T.accent + '88', gap: 5 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 9, fontWeight: '700', textAlign: 'center' }}>{rama.texto || 'Nueva rama'}</Text>{rama.hijos.filter(hijo => hijo.texto.trim()).map(hijo => <Text key={hijo.id} numberOfLines={1} style={{ color: T.muted, fontSize: 8, textAlign: 'center' }}>↳ {hijo.texto}</Text>)}</View>)}
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 7 }}><Pressable onPress={alCerrar} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Cancelar</Text></Pressable><Pressable onPress={guardar} style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 8, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{editando ? 'Guardar cambios' : 'Insertar mapa'}</Text></Pressable></View>
      </Pressable>
    </Pressable>
  </Modal>;
}
