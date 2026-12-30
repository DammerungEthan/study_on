import { tr } from '../i18n';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react-native';
import { crearHtmlMapaMental, decodificarMapaMental, mapaMentalVacio, normalizarMapaMental, validarMapaMental } from '../datos/mapasMentales';
import { curva } from '../datos/curva';

export { crearHtmlMapaMental, mapaMentalVacio, normalizarMapaMental } from '../datos/mapasMentales';

export const leerModeloMapaMental = elemento => {
  try {
    return decodificarMapaMental(elemento?.getAttribute('data-mindmap-json')) || mapaMentalVacio();
  } catch {
    return mapaMentalVacio();
  }
};

const botonIcono = (Icono, etiqueta, accion, T, deshabilitado = false) => <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={accion} disabled={deshabilitado} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: T.panel2, opacity: deshabilitado ? 0.38 : 1 }}><Icono size={14} color={T.text} /></Pressable>;

export function DialogoMapaMental({ visible, T, compacto, alCerrar, alGuardar, mapaInicial, editando = false }) {
  const [mapa, setMapa] = useState(() => normalizarMapaMental(mapaInicial || mapaMentalVacio()));
  const errorValidacion = validarMapaMental(mapa);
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
    if (errorValidacion) return;
    const listo = normalizarMapaMental({ ...mapa, ramas: mapa.ramas.filter(rama => rama.texto.trim() || rama.hijos.some(hijo => hijo.texto.trim())) });
    if (!listo.ramas.length) listo.ramas.push({ id: nuevoId(), texto: tr('Nueva idea'), hijos: [] });
    alGuardar(listo);
  };
  const agregarRama = () => setMapa(actual => actual.ramas.length >= 12 ? actual : ({ ...actual, ramas: [...actual.ramas, { id: nuevoId(), texto: '', hijos: [] }] }));

  return <Modal transparent animationType="fade" visible={visible} onRequestClose={alCerrar}>
    <Pressable accessible={false} tabIndex={-1} onPress={alCerrar} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#0009' }}>
      <Pressable accessible={false} tabIndex={-1} onPress={evento => evento.stopPropagation()} dataSet={{ studyDialog: true }} style={{ width: compacto ? '100%' : 620, maxWidth: 720, maxHeight: '92%', padding: 18, borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 16, fontWeight: '800' }}>{editando ? tr('Editar mapa mental') : tr('Crear mapa mental')}</Text><Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Hasta 12 ideas principales y 6 subideas por rama. Haz doble clic en el mapa para editarlo.')}</Text></View>
          <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={agregarRama} disabled={mapa.ramas.length >= 12} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: curva(9), backgroundColor: T.accent, opacity: mapa.ramas.length >= 12 ? 0.5 : 1 }}><Plus size={14} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Rama')}</Text></Pressable>
        </View>
        <TextInput value={mapa.centro} onChangeText={centro => setMapa(actual => ({ ...actual, centro: centro.slice(0, 120) }))} placeholder={tr('Tema central')} placeholderTextColor={T.muted} accessibilityLabel={tr('Tema central del mapa mental')} style={{ color: T.text, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: curva(8), padding: 9, fontSize: 12 }} />
        {errorValidacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorValidacion}</Text> : null}

        <ScrollView style={{ maxHeight: compacto ? 220 : 300 }} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
          {mapa.ramas.map((rama, indice) => <View key={rama.id} style={{ padding: 9, borderWidth: 1, borderColor: T.line, borderRadius: curva(10), backgroundColor: T.panel2, gap: 7 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ width: 22, color: T.muted, fontSize: 12, fontWeight: '700' }}>{String(indice + 1).padStart(2, '0')}</Text>
              <TextInput value={rama.texto} onChangeText={texto => actualizarRama(rama.id, { texto: texto.slice(0, 120) })} placeholder={tr('Idea principal')} placeholderTextColor={T.muted} accessibilityLabel={tr('Rama {0}', indice + 1)} style={{ flex: 1, minWidth: 80, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), paddingHorizontal: 8, paddingVertical: 7, fontSize: 12 }} />
              {botonIcono(ArrowUp, tr('Mover rama hacia arriba'), () => moverRama(indice, -1), T, indice === 0)}
              {botonIcono(ArrowDown, tr('Mover rama hacia abajo'), () => moverRama(indice, 1), T, indice === mapa.ramas.length - 1)}
              {botonIcono(Plus, tr('Agregar subidea'), () => actualizarRama(rama.id, { hijos: rama.hijos.length >= 6 ? rama.hijos : [...rama.hijos, { id: nuevoId(), texto: '' }] }), T, rama.hijos.length >= 6)}
              {botonIcono(Trash2, tr('Eliminar rama'), () => setMapa(actual => ({ ...actual, ramas: actual.ramas.filter(item => item.id !== rama.id) })), T)}
            </View>
            {rama.hijos.map((hijo, hijoIndice) => <View key={hijo.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 28 }}>
              <Text style={{ color: T.accentText, fontSize: 12 }}>↳</Text>
              <TextInput value={hijo.texto} onChangeText={texto => actualizarRama(rama.id, { hijos: rama.hijos.map(item => item.id === hijo.id ? { ...item, texto: texto.slice(0, 120) } : item) })} placeholder={tr('Subidea {0}', hijoIndice + 1)} placeholderTextColor={T.muted} accessibilityLabel={tr('Subidea {0} de la rama {1}', hijoIndice + 1, indice + 1)} style={{ flex: 1, color: T.text, borderWidth: 1, borderColor: T.line, borderRadius: curva(7), paddingHorizontal: 8, paddingVertical: 6, fontSize: 12 }} />
              {botonIcono(Trash2, tr('Eliminar subidea'), () => actualizarRama(rama.id, { hijos: rama.hijos.filter(item => item.id !== hijo.id) }), T)}
            </View>)}
          </View>)}
        </ScrollView>

        <View style={{ gap: 7 }}>
          <Text style={{ color: T.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.7 }}>{tr('VISTA PREVIA ·') + ' '}{mapa.ramas.length}{' ' + tr('RAMAS')}</Text>
          <View style={{ alignItems: 'center', padding: 12, borderWidth: 1, borderColor: T.line, borderRadius: curva(12), backgroundColor: T.panel2, gap: 10 }}>
            <View style={{ maxWidth: '90%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: curva(12), backgroundColor: T.accent }}><Text numberOfLines={2} style={{ color: T.onAccent, fontSize: 12, fontWeight: '800', textAlign: 'center' }}>{mapa.centro || tr('Tema central')}</Text></View>
            <View style={{ width: 1, height: 12, backgroundColor: T.accent }} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7 }}>
              {mapa.ramas.map(rama => <View key={rama.id} style={{ maxWidth: compacto ? 135 : 180, minWidth: 82, padding: 8, borderRadius: curva(9), backgroundColor: T.panel, borderWidth: 1, borderColor: T.accent + '88', gap: 5 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>{rama.texto || tr('Nueva rama')}</Text>{rama.hijos.filter(hijo => hijo.texto.trim()).map(hijo => <Text key={hijo.id} numberOfLines={1} style={{ color: T.muted, fontSize: 12, textAlign: 'center' }}>↳ {hijo.texto}</Text>)}</View>)}
            </View>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 7 }}><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alCerrar} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: curva(8), backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cancelar')}</Text></Pressable><Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={guardar} disabled={Boolean(errorValidacion)} style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: curva(8), backgroundColor: T.accent, opacity: errorValidacion ? 0.45 : 1 }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{editando ? tr('Guardar cambios') : tr('Insertar mapa')}</Text></Pressable></View>
      </Pressable>
    </Pressable>
  </Modal>;
}
