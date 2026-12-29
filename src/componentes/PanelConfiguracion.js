import { estiloPestana } from './ElementosBase';
import { tr, locale, IDIOMAS, avisoReinicio, idiomaGuardado, guardarIdioma } from '../i18n';
// Ajustes persistentes de colores, respaldos locales y sincronización remota.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, Check, Download, Play, Upload, Volume2 } from 'lucide-react-native';
import { TIPOGRAFIAS, ESTILOS_CONTROLES } from '../datos/presentacion';

const NOMBRES_TEMA = {
  'Violeta nocturno': tr('Violeta profundo'),
  'Lavanda': tr('Lavanda suave'),
  'Océano profundo': tr('Azul petróleo'),
  'Bosque': tr('Verde pino'),
  'Atardecer': tr('Terracota'),
  'Azul hielo': tr('Azul ejecutivo'),
  'Rosa cuarzo': tr('Rosa empolvado'),
  'Menta': tr('Salvia'),
  'Grafito': tr('Grafito'),
  'Citrus': tr('Oliva suave'),
  'Medianoche azul': tr('Medianoche'),
  'Pizarra azul': tr('Pizarra azul'),
  'Bosque apagado': tr('Bosque apagado'),
  'Ciruela nocturna': tr('Ciruela nocturna'),
  'Arena nocturna': tr('Arena nocturna'),
  'Arcilla': tr('Arena cálida'),
  'Pizarra de luna': tr('Pizarra de luna'),
  'Tinta y papel': tr('Tinta y papel')
};
const TEMAS_CLAROS = ['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla', 'Tinta y papel'];
const TEMAS_OSCUROS = ['Violeta nocturno', 'Océano profundo', 'Bosque', 'Atardecer', 'Grafito', 'Medianoche azul', 'Pizarra azul', 'Bosque apagado', 'Ciruela nocturna', 'Arena nocturna', 'Pizarra de luna'];
const TEMAS_DESTACADOS = ['Lavanda', 'Azul hielo', 'Arcilla', 'Violeta nocturno', 'Grafito', 'Océano profundo'];

function SelectorTemas({ T, paletas, tema, alCambiarTema }) {
  const [verTodos, setVerTodos] = useState(false);
  const lista = (titulo, nombres) => {
    const temas = nombres.filter(nombre => verTodos || TEMAS_DESTACADOS.includes(nombre) || nombre === tema)
      .map(nombre => [nombre, paletas[nombre]]).filter(([, paleta]) => Boolean(paleta));
    if (!temas.length) return null;
    return <View style={{ marginTop: 11, gap: 7 }}>
      <Text style={{ color: T.muted, fontSize: 12, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{titulo}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 2 }}>
          {temas.map(([nombre, paleta]) => <Pressable
            key={nombre}
            onPress={() => alCambiarTema(nombre)}
            accessibilityRole="button"
            accessibilityLabel={tr('Usar tema {0}', NOMBRES_TEMA[nombre] || nombre)}
            title={NOMBRES_TEMA[nombre] || nombre}
            style={{ width: 118, padding: 9, borderRadius: 13, borderWidth: tema === nombre ? 2 : 1, borderColor: tema === nombre ? paleta.accent : T.line, backgroundColor: paleta.panel, gap: 7 }}
          >
            <View style={{ height: 32, borderRadius: 8, padding: 5, flexDirection: 'row', alignItems: 'flex-end', gap: 4, backgroundColor: paleta.bg, borderWidth: 1, borderColor: paleta.line }}>
              <View style={{ width: 26, height: 19, borderRadius: 5, backgroundColor: paleta.panel, borderWidth: 1, borderColor: paleta.line }} />
              <View style={{ width: 17, height: 14, borderRadius: 4, backgroundColor: paleta.panel2 }} />
              {[paleta.accent, paleta.accent2].map(color => <View key={color} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />)}
              {tema === nombre && <View style={{ marginLeft: 'auto', width: 16, height: 16, borderRadius: 8, backgroundColor: paleta.accent, alignItems: 'center', justifyContent: 'center' }}><Check size={10} color={paleta.onAccent} /></View>}
            </View>
            <Text numberOfLines={1} style={{ color: paleta.text, fontSize: 12, fontWeight: '700' }}>{NOMBRES_TEMA[nombre] || nombre}</Text>
          </Pressable>)}
        </View>
      </ScrollView>
    </View>;
  };
  return <>{lista(tr('Temas claros'), TEMAS_CLAROS)}{lista(tr('Temas oscuros'), TEMAS_OSCUROS)}
    <Pressable onPress={() => setVerTodos(valor => !valor)} accessibilityRole="button" accessibilityState={{ expanded: verTodos }} aria-expanded={verTodos} dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{verTodos ? tr('Ver menos temas') : tr('Ver todos los temas')}</Text></Pressable>
  </>;
}

const canalLineal = valor => {
  const canal = parseInt(valor, 16) / 255;
  return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
};
const luminancia = color => {
  const rgb = color.replace('#', '');
  return 0.2126 * canalLineal(rgb.slice(0, 2)) + 0.7152 * canalLineal(rgb.slice(2, 4)) + 0.0722 * canalLineal(rgb.slice(4, 6));
};
const contraste = (primero, segundo) => {
  const valores = [luminancia(primero), luminancia(segundo)].sort((a, b) => b - a);
  return ((valores[0] + 0.05) / (valores[1] + 0.05)).toFixed(2);
};
function VistaPreviaTema({ T }) {
  const ratios = [
    [tr('Texto normal / fondo'), contraste(T.text, T.bg), 4.5],
    [tr('Texto secundario / panel'), contraste(T.muted, T.panel), 4.5],
    [tr('Acento / panel'), contraste(T.accent, T.panel), 3]
  ];
  return <View accessibilityLabel={tr('Vista previa del tema y contraste')} style={{ marginTop: 12, padding: 12, gap: 8, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.bg }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Vista previa de lectura')}</Text>
    <View style={{ padding: 10, gap: 6, borderRadius: 9, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel }}>
      <Text style={{ color: T.text, fontSize: 12, lineHeight: 17 }}>{tr('Una sesión breve permite recordar una idea y revisar la respuesta después.')}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Texto secundario · materia y fecha de repaso')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><View style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Acción principal')}</Text></View><View style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Control secundario')}</Text></View><Text style={{ alignSelf: 'center', color: T.dangerText, fontSize: 12 }}>{tr('Aviso de ejemplo')}</Text></View>
      <View accessibilityLabel={tr('Vista previa del mapa de calor')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 7, borderTopWidth: 1, borderColor: T.line }}>
        {(T.heatmap || [T.panel2, T.accent + '66', T.accent + 'AA', T.accent, T.accent2]).map((color, indice) => <View key={`${color}-${indice}`} style={{ width: 15, height: 15, borderRadius: 4, backgroundColor: color, borderWidth: indice === 0 ? 1 : 0, borderColor: T.line }} />)}
        <Text style={{ color: T.muted, fontSize: 11, marginLeft: 3 }}>{tr('Mapa de calor')}</Text>
      </View>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ratios.map(([titulo, ratio, minimo]) => <Text key={titulo} style={{ color: Number(ratio) >= minimo ? T.accent2Text : T.dangerText, fontSize: 12 }}>{titulo}: {ratio}{tr(':1 (mín.') + ' '}{minimo}:1)</Text>)}</View>
  </View>;
}

function SelectorPresentacion({ T, titulo, opciones, valor, alCambiar, tipo }) {
  return <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line, gap: 7 }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{titulo}</Text>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Elige una de las cinco opciones predeterminadas.')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {opciones.map(opcion => {
        const seleccionada = valor === opcion.id;
        return <Pressable key={opcion.id} dataSet={tipo === 'controles' ? { studyStylePreview: opcion.id } : undefined} onPress={() => alCambiar(opcion.id)} accessibilityRole="button" accessibilityState={{ selected: seleccionada }} aria-pressed={seleccionada} accessibilityLabel={`${titulo}: ${opcion.nombre}`} style={{ flexGrow: 1, flexBasis: 105, minWidth: 100, padding: 9, borderRadius: tipo === 'controles' ? opcion.radioControl : 10, borderWidth: seleccionada ? 2 : 1, borderColor: seleccionada ? T.accent : T.line, backgroundColor: seleccionada ? T.accent + '12' : T.panel2, gap: 7 }}>
          {tipo === 'tipografia' ? <Text style={{ color: T.text, fontFamily: opcion.familia, fontSize: 17, fontWeight: '700' }}>{tr('Ag')}</Text> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View dataSet={{ studyStyleSamplePanel: true }} style={{ flex: 1, height: 25, borderRadius: opcion.radioPanel, backgroundColor: T.panel, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.lineField, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: opcion.radioSombra, elevation: opcion.elevacion }} /><View dataSet={{ studyStyleSampleButton: true }} style={{ minWidth: 42, height: 24, borderRadius: opcion.radioControl, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.lineField, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: Math.min(opcion.radioSombra, 8), elevation: Math.min(opcion.elevacion, 4) }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Botón')}</Text></View></View>}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}><View><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{opcion.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{opcion.descripcion}</Text></View>{seleccionada && <Check size={13} color={T.accent} />}</View>
        </Pressable>;
      })}
    </View>
  </View>;
}

const METRICAS = [
  ['anio', tr('Tiempo acumulado año')],
  ['mes', tr('Tiempo acumulado mes')],
  ['semana', tr('Tiempo acumulado semana')],
  ['dia', tr('Tiempo acumulado día')],
  ['racha', tr('Racha')]
];

function PreferenciasMetricas({ T, preferencias = {}, alCambiar }) {
  const orden = preferencias.orden?.length ? preferencias.orden : METRICAS.map(([id]) => id);
  const visibles = preferencias.visibles || METRICAS.map(([id]) => id);
  const cambiarVisibilidad = id => {
    const siguiente = visibles.includes(id) ? visibles.filter(item => item !== id) : [...visibles, id];
    if (!siguiente.length) return;
    alCambiar({ ...preferencias, orden, visibles: siguiente });
  };
  const mover = (id, desplazamiento) => {
    const indice = orden.indexOf(id);
    const destino = indice + desplazamiento;
    if (indice < 0 || destino < 0 || destino >= orden.length) return;
    const siguiente = [...orden];
    [siguiente[indice], siguiente[destino]] = [siguiente[destino], siguiente[indice]];
    alCambiar({ ...preferencias, orden: siguiente, visibles });
  };
  return <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line, gap: 7 }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Métricas de la portada')}</Text>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Activa, oculta o cambia el orden de las tarjetas superiores.')}</Text>
    {orden.map((id, indice) => {
      const etiqueta = METRICAS.find(([clave]) => clave === id)?.[1];
      if (!etiqueta) return null;
      const visible = visibles.includes(id);
      return <View key={id} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => cambiarVisibilidad(id)} accessibilityRole="checkbox" accessibilityState={{ checked: visible }} aria-checked={visible} accessibilityLabel={`${visible ? tr('Ocultar') : tr('Mostrar')} ${etiqueta}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 5 }}>
          <View style={{ width: 15, height: 15, borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: visible ? T.accent : T.muted, backgroundColor: visible ? T.accent : 'transparent' }}>{visible && <Check size={10} color="#fff" />}</View>
          <Text style={{ color: visible ? T.text : T.muted, fontSize: 12 }}>{etiqueta}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={indice === 0} onPress={() => mover(id, -1)} accessibilityLabel={tr('Subir {0}', etiqueta)} style={{ padding: 5, opacity: indice === 0 ? .35 : 1 }}><ArrowUp size={13} color={T.muted} /></Pressable>
        <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={indice === orden.length - 1} onPress={() => mover(id, 1)} accessibilityLabel={tr('Bajar {0}', etiqueta)} style={{ padding: 5, opacity: indice === orden.length - 1 ? .35 : 1 }}><ArrowDown size={13} color={T.muted} /></Pressable>
      </View>;
    })}
  </View>;
}

function MetaSemanal({ T, metaMinutos, alCambiar }) {
  const [horas, setHoras] = useState(metaMinutos ? String(Math.round(metaMinutos / 6) / 10) : '');
  useEffect(() => setHoras(metaMinutos ? String(Math.round(metaMinutos / 6) / 10) : ''), [metaMinutos]);
  const guardar = () => {
    const numero = Number(horas.replace(',', '.'));
    alCambiar(Number.isFinite(numero) ? Math.max(0, Math.min(168, Math.round(numero * 60))) : 0);
  };
  return <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line, gap: 7 }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Meta semanal de estudio')}</Text>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Opcional. Se compara con el tiempo real registrado; usa 0 para desactivarla.')}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <TextInput value={horas} onChangeText={setHoras} onBlur={guardar} onSubmitEditing={guardar} keyboardType="decimal-pad" accessibilityLabel={tr('Meta semanal en horas')} placeholder="0" placeholderTextColor={T.muted} style={{ width: 90, color: T.text, fontSize: 12, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7 }} />
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('horas por semana')}</Text>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={() => { setHoras(''); alCambiar(0); }} style={{ marginLeft: 'auto', padding: 7 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Desactivar')}</Text></Pressable>
    </View>
  </View>;
}

function AjustesSonidoTemporizador({ T, tono, volumen, alCambiarTono, alCambiarVolumen, alPrevisualizar }) {
  const tonos = [['silencio', tr('Sin sonido')], ['suave', tr('Suave')], ['campana', tr('Campana')], ['doble', tr('Doble aviso')]];
  return <View style={{ gap: 10 }}>
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Tonos sintetizados localmente; no se descargan ni se añaden al respaldo.')}</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{tonos.map(([id, titulo]) => <Pressable key={id} onPress={() => alCambiarTono(id)} accessibilityRole="radio" accessibilityState={{ selected: tono === id }} aria-checked={tono === id} style={{ minWidth: 95, padding: 9, borderRadius: 9, borderWidth: 1, borderColor: tono === id ? T.accent : T.line, backgroundColor: tono === id ? T.accent + '20' : T.panel2 }}><Text style={{ color: tono === id ? T.accentText : T.text, fontSize: 12, fontWeight: '700' }}>{titulo}</Text></Pressable>)}</View>
    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}><Volume2 size={14} color={T.accent} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Volumen')}</Text>{[0, 25, 50, 75, 100].map(valor => <Pressable key={valor} onPress={() => alCambiarVolumen(valor)} accessibilityRole="radio" accessibilityState={{ selected: volumen === valor }} aria-checked={volumen === valor} style={{ minWidth: 42, padding: 7, borderRadius: 7, borderWidth: 1, borderColor: volumen === valor ? T.accent : T.line, backgroundColor: volumen === valor ? T.accent + '20' : T.panel2 }}><Text style={{ color: volumen === valor ? T.accentText : T.text, fontSize: 12, textAlign: 'center' }}>{valor}%</Text></Pressable>)}</View>
    <Pressable onPress={alPrevisualizar} disabled={tono === 'silencio' || volumen === 0} accessibilityRole="button" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: T.panel2, opacity: tono === 'silencio' || volumen === 0 ? .5 : 1 }}><Play size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Previsualizar tono')}</Text></Pressable>
  </View>;
}

function PanelGitHub({
  T, C, estado, token, mensaje, sincronizando, conflicto, automatico,
  alCambiarToken, alConectar, alCambiarAutomatico, alSubir, alRestaurar,
  alReemplazar, alDesconectar
}) {
  const conectarDisponible = estado?.disponible && !sincronizando;

  return <View style={[C.panel, { padding: 15, gap: 9 }]}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
        <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Sincronización con GitHub')}</Text>
        <Text style={{ color: T.orangeText, fontSize: 12, fontWeight: '800', backgroundColor: T.panel2, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3 }}>{tr('BETA · no probada de extremo a extremo')}</Text>
      </View>
      <Text style={{ color: T.muted, fontSize: 12, marginTop: 4 }}>{tr('Respaldo privado en DammerungEthan/study-on-data · respaldo.json · rama') + ' '}{estado?.branch || 'main'}
      </Text>
      <Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Incluye proyectos, calendario, tareas, sesiones, asignaturas y notas. Cada sincronización aceptada crea una versión en el historial del repositorio.')}</Text>
      <Text style={{ color: T.orangeText, fontSize: 12, marginTop: 3 }}>{tr('El JSON del respaldo no se cifra antes de subirlo. El repositorio debe seguir privado: quienes tengan acceso podrán leer esos datos. El token sí se guarda cifrado en este equipo.')}</Text>
    </View>

    {!estado?.disponible && <Text style={{ color: T.orangeText, fontSize: 12 }}>{tr('La conexión con GitHub solo funciona desde Study On para escritorio Linux.')}</Text>}
    {estado?.disponible && !estado.almacenamientoSeguro && <Text style={{ color: T.dangerText, fontSize: 12 }}>{tr('Activa GNOME Keyring, KWallet o Secret Service para guardar el token de forma segura.')}</Text>}

    <TextInput
      value={token}
      onChangeText={alCambiarToken}
      secureTextEntry
      placeholder={estado?.conectado ? tr('Token guardado de forma segura (vacío)') : tr('Pega aquí el token fine-grained')}
      placeholderTextColor={T.muted}
      autoCapitalize="none"
      autoCorrect={false}
      style={{ color: T.text, fontSize: 12, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9 }}
    />
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Limita el token a este repositorio y al permiso Contents: Read and write. No necesita acceso a otros repositorios ni a Actions. El token no se incluye en el respaldo.')}</Text>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={!conectarDisponible} onPress={alConectar} style={[C.button, { paddingVertical: 8, opacity: conectarDisponible ? 1 : .55 }]}>
        <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>{estado?.conectado ? tr('Actualizar conexión') : tr('Conectar GitHub')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alCambiarAutomatico} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.panel2 }}>
        <View style={{ width: 14, height: 14, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: automatico ? T.accent : 'transparent', borderWidth: 1, borderColor: automatico ? T.accent : T.muted }}>
          {automatico && <Check size={10} color="white" />}
        </View>
        <Text style={{ color: T.text, fontSize: 12 }}>{tr('Sincronizar automáticamente')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={sincronizando || !estado?.conectado} onPress={alSubir} style={[C.button, { paddingVertical: 8, backgroundColor: T.panel2, opacity: sincronizando || !estado?.conectado ? .55 : 1 }]}>
        <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{sincronizando ? tr('Sincronizando…') : tr('Subir ahora')}</Text>
      </Pressable>
    </View>

    {estado?.conectado && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alRestaurar} style={[C.button, { paddingVertical: 7, backgroundColor: T.panel2 }]}>
        <Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Restaurar desde GitHub…')}</Text>
      </Pressable>
      {conflicto && <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alReemplazar} style={[C.button, { paddingVertical: 7, backgroundColor: T.danger }]}>
        <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>{tr('Reemplazar copia remota…')}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alDesconectar} style={{ paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.panel2 }}>
        <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Desconectar')}</Text>
      </Pressable>
    </View>}

    <Text accessibilityLiveRegion="polite" style={{ color: conflicto ? T.orangeText : T.muted, fontSize: 12 }}>
      {mensaje || (estado?.conectado
        ? tr('Conectado{0}', estado.ultimaSincronizacion ? tr(' · último respaldo {0}', new Date(estado.ultimaSincronizacion).toLocaleString(locale)) : tr(' · todavía no hay respaldo enviado'))
        : tr('Desconectado · tus datos siguen guardándose localmente'))}
    </Text>
  </View>;
}

// El cambio se aplica al reiniciar: así no se recargan ventanas con cambios sin guardar.
// Cada idioma se nombra a sí mismo, para poder volver aunque no se entienda el actual.
function SelectorIdioma({ T }) {
  const [elegido, setElegido] = useState(idiomaGuardado);
  const [aviso, setAviso] = useState('');
  const elegir = valor => {
    if (!guardarIdioma(valor)) { setAviso('No se pudo guardar. · Could not be saved.'); return; }
    setElegido(valor);
    setAviso(avisoReinicio(valor));
  };
  return <View style={{ marginBottom: 12, gap: 6 }}>
    <Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>Idioma · Language</Text>
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 17 }}>
      {IDIOMAS.map(([valor, nombre]) => <Pressable key={valor} onPress={() => elegir(valor)} accessibilityRole="radio" accessibilityState={{ checked: elegido === valor }} aria-checked={elegido === valor} dataSet={{ studyPlainButton: true }} style={[estiloPestana(T, elegido === valor), { paddingHorizontal: 2 }]}>
        <Text style={{ color: elegido === valor ? T.text : T.muted, fontSize: 12, fontWeight: '700' }}>{nombre}</Text>
      </Pressable>)}
    </View>
    {aviso ? <Text accessibilityLiveRegion="polite" style={{ color: T.muted, fontSize: 12 }}>{aviso}</Text> : null}
  </View>;
}

function RespaldoLocal({ T, C, alExportar, alElegirArchivo, protegido, alAbrir, alCancelar }) {
  const [conClave, setConClave] = useState(false);
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [claveImportar, setClaveImportar] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const campo = (valor, cambiar, etiqueta, alEnviar) => <TextInput value={valor} onChangeText={texto => { cambiar(texto); setError(''); }} onSubmitEditing={alEnviar} secureTextEntry autoComplete="new-password" maxLength={200} placeholder={etiqueta} placeholderTextColor={T.muted} accessibilityLabel={etiqueta} style={[C.input, { maxWidth: 340, minHeight: 36, paddingHorizontal: 10, fontSize: 12 }]} />;
  const exportar = async () => {
    if (conClave && clave.length < 8) return setError(tr('La contraseña debe tener entre 8 y 200 caracteres.'));
    if (conClave && clave !== repetida) return setError(tr('Las contraseñas no coinciden.'));
    setError(''); setOcupado(true);
    if (await alExportar(conClave ? clave : null)) { setClave(''); setRepetida(''); }
    setOcupado(false);
  };
  const abrir = async () => { setOcupado(true); await alAbrir(claveImportar); setClaveImportar(''); setOcupado(false); };
  const boton = (texto, accion, Icono) => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={ocupado} onPress={accion} style={[C.button, { backgroundColor: T.panel2, paddingVertical: 9, opacity: ocupado ? 0.55 : 1 }]}>{Icono ? <Icono size={14} color={T.accent} /> : null}<Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>;
  return <View style={{ gap: 8, marginTop: 8 }}>
    <Pressable onPress={() => { setConClave(valor => !valor); setClave(''); setRepetida(''); setError(''); }} accessibilityRole="checkbox" accessibilityState={{ checked: conClave }} aria-checked={conClave} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 }}><View style={{ width: 15, height: 15, borderRadius: 3, borderWidth: 1, borderColor: conClave ? T.accent : T.muted, backgroundColor: conClave ? T.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{conClave ? <Check size={11} color={T.onAccent} /> : null}</View><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Proteger el respaldo con contraseña')}</Text></Pressable>
    {conClave ? <View style={{ gap: 6 }}>{campo(clave, setClave, tr('Contraseña (mínimo 8 caracteres)'), exportar)}{campo(repetida, setRepetida, tr('Repite la contraseña'), exportar)}<Text style={{ color: T.orangeText, fontSize: 12, fontWeight: '700' }}>{tr('Si olvidas la contraseña, ese respaldo no se podrá recuperar.')}</Text></View>
      : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Sin contraseña, cualquiera que tenga el archivo puede leer su contenido. Guárdalo en un lugar privado.')}</Text>}
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{boton(tr('Exportar respaldo JSON'), exportar, Download)}{boton(tr('Importar respaldo'), alElegirArchivo, Upload)}<Text style={{ alignSelf: 'center', color: T.muted, fontSize: 12 }}>{tr('Se crean hasta 8 versiones automáticas.')}</Text></View>
    {protegido ? <View style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Este respaldo está protegido. Escribe su contraseña.')}</Text>{campo(claveImportar, setClaveImportar, tr('Contraseña del respaldo'), abrir)}<View style={{ flexDirection: 'row', gap: 8 }}>{boton(tr('Abrir respaldo'), abrir)}{boton(tr('Cancelar'), () => { setClaveImportar(''); alCancelar(); })}</View></View> : null}
  </View>;
}

export function PanelConfiguracion({
  T, C, paletas, tema, tipografia, estiloControles, escalaTexto = 100, paginaInicial = 'inicio', tonoTemporizador = 'suave', volumenTemporizador = 45,
  playlistMusicaInicial = 'general', volumenMusicaInicial = 45, repetirMusica = false, aleatorioMusica = false, pausarMusicaAlTerminarTemporizador = false, mostrarAppAlVencerTemporizador = false, reducirMovimiento = false, arrastrarHabilitado = false,
  metaSemanalMinutos = 0, preferenciasMetricas, respaldoRef, alCambiarTema, alCambiarTipografia,
  alCambiarEstiloControles, alCambiarEscalaTexto, alCambiarPaginaInicial, alCambiarTonoTemporizador, alCambiarVolumenTemporizador, alPrevisualizarTono,
  alCambiarPlaylistMusica, alCambiarVolumenMusica, alCambiarRepetirMusica, alCambiarAleatorioMusica, alCambiarPausarMusica, alCambiarMostrarAppAlVencer, alCambiarReducirMovimiento, alCambiarArrastre, alCambiarMetaSemanal,
  alCambiarPreferenciasMetricas, alExportarRespaldo, alImportarRespaldo, respaldoProtegido = false, alAbrirProtegido, alCancelarProtegido, alAbrirMusica, github
}) {
  const [categoria, setCategoria] = useState('apariencia');
  const secciones = [
    ['apariencia', tr('Apariencia y legibilidad')], ['espacio', tr('Espacio de trabajo')],
    ['inicio', tr('Inicio')], ['temporizador', tr('Temporizador')], ['musica', tr('Música')], ['accesibilidad', tr('Accesibilidad')], ['metas', tr('Metas y paneles')], ['datos', tr('Datos y respaldos')], ['sincronizacion', tr('Sincronización')]
  ];
  const encabezado = titulo => <View style={{ marginBottom: 5 }}><Text style={{ color: T.text, fontSize: 15, fontWeight: '900' }}>{titulo}</Text></View>;
  const alternar = (valor, callback, etiqueta, detalle) => <Pressable onPress={() => callback(!valor)} accessibilityRole="checkbox" accessibilityState={{ checked: valor }} aria-checked={valor} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8 }}><View style={{ width: 17, height: 17, borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: valor ? T.accent : T.muted, backgroundColor: valor ? T.accent : 'transparent' }}>{valor && <Check size={11} color="#fff" />}</View><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{etiqueta}</Text>{detalle ? <Text style={{ color: T.muted, fontSize: 12, marginTop: 2 }}>{detalle}</Text> : null}</View></Pressable>;
  return <View style={{ gap: 12 }}>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 17, paddingBottom: 0, borderBottomWidth: 1, borderColor: T.line }}>{secciones.filter(([id]) => id !== 'sincronizacion' || github?.estado?.conectado || (typeof window !== 'undefined' && window.electronAPI?.githubSyncVisible)).map(([id, titulo]) => <Pressable key={id} onPress={() => setCategoria(id)} accessibilityRole="tab" accessibilityState={{ selected: categoria === id }} aria-selected={categoria === id} style={{ paddingHorizontal: 2, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: categoria === id ? T.accent : 'transparent' }}><Text style={{ color: categoria === id ? T.text : T.muted, fontSize: 12, fontWeight: categoria === id ? '800' : '600' }}>{titulo}</Text></Pressable>)}</ScrollView>
    <View style={{ paddingVertical: 8, gap: 8 }}>
      {categoria === 'apariencia' && <SelectorIdioma T={T} />}
      {categoria === 'apariencia' && <>{encabezado(tr('Apariencia y legibilidad'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Ajusta el aspecto en todas las ventanas. Los cambios se guardan localmente.')}</Text><View style={{ marginTop: 5, gap: 7 }}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Tamaño de interfaz')}</Text><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800', minWidth: 48, textAlign: 'right' }}>{escalaTexto}%</Text></View><input type="range" min="85" max="125" step="1" value={Math.max(85, Math.min(125, Number(escalaTexto) || 100))} onChange={evento => alCambiarEscalaTexto(Number(evento.target.value))} aria-label={tr('Tamaño de interfaz')} aria-valuemin={85} aria-valuemax={125} aria-valuenow={escalaTexto} style={{ width: '100%', height: 24, margin: 0, padding: 0, accentColor: T.accent, cursor: 'pointer', background: 'transparent' }} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: T.muted, fontSize: 12 }}>85%</Text><Text style={{ color: T.muted, fontSize: 12 }}>125%</Text></View></View><SelectorTemas T={T} paletas={paletas} tema={tema} alCambiarTema={alCambiarTema} /><VistaPreviaTema T={T} /><SelectorPresentacion T={T} titulo={tr('Tipografía')} opciones={TIPOGRAFIAS} valor={tipografia} alCambiar={alCambiarTipografia} tipo="tipografia" /><SelectorPresentacion T={T} titulo={tr('Bordes y botones')} opciones={ESTILOS_CONTROLES} valor={estiloControles} alCambiar={alCambiarEstiloControles} tipo="controles" /></>}
      {categoria === 'espacio' && <>{encabezado(tr('Espacio de trabajo'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Controla la composición y las interacciones del espacio de estudio.')}</Text>{alternar(arrastrarHabilitado, alCambiarArrastre, tr('Permitir arrastrar elementos'), tr('Activa el movimiento de bloques en calendarios y proyectos.'))}</>}
      {categoria === 'inicio' && <>{encabezado(tr('Pestaña al abrir Study On'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Esta preferencia se aplica al abrir la app. Cambiar de sección durante una sesión no la modifica.')}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{[['inicio', tr('Inicio')], ['calendario', tr('Calendario')], ['universidad', tr('Universidad')], ['proyectos', tr('Proyectos')]].map(([valor, etiqueta]) => <Pressable key={valor} onPress={() => alCambiarPaginaInicial(valor)} accessibilityRole="radio" accessibilityState={{ selected: paginaInicial === valor }} aria-checked={paginaInicial === valor} style={{ minWidth: 110, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 9, borderWidth: 1, borderColor: paginaInicial === valor ? T.accent : T.line, backgroundColor: paginaInicial === valor ? T.accent + '20' : T.panel2 }}><Text style={{ color: paginaInicial === valor ? T.accentText : T.text, fontSize: 12, fontWeight: '800' }}>{etiqueta}</Text></Pressable>)}</View></>}
      {categoria === 'temporizador' && <>{encabezado(tr('Sonido de fin'))}<AjustesSonidoTemporizador T={T} tono={tonoTemporizador} volumen={volumenTemporizador} alCambiarTono={alCambiarTonoTemporizador} alCambiarVolumen={alCambiarVolumenTemporizador} alPrevisualizar={alPrevisualizarTono} />{alternar(mostrarAppAlVencerTemporizador, alCambiarMostrarAppAlVencer, tr('Mostrar Study On a pantalla completa al terminar'), tr('Al vencer, la app intentará restaurar y traer su ventana al frente. El escritorio puede limitar el cambio de foco.'))}</>}
      {categoria === 'musica' && <>{encabezado(tr('Preferencias de reproducción'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('La biblioteca y asignación de pistas siguen en el reproductor del encabezado. Estas opciones no eliminan archivos ni inician música automáticamente.')}</Text><Text style={{ color: T.text, fontSize: 12, fontWeight: '800', marginTop: 8 }}>{tr('Playlist inicial')}</Text><View style={{ flexDirection: 'row', gap: 7 }}>{[['general', tr('General')], ['concentracion', tr('Concentración')]].map(([id, etiqueta]) => <Pressable key={id} onPress={() => alCambiarPlaylistMusica(id)} accessibilityRole="radio" accessibilityState={{ selected: playlistMusicaInicial === id }} aria-checked={playlistMusicaInicial === id} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: playlistMusicaInicial === id ? T.accent + '25' : T.panel2, borderWidth: 1, borderColor: playlistMusicaInicial === id ? T.accent : T.line }}><Text style={{ color: T.text, fontSize: 12 }}>{etiqueta}</Text></Pressable>)}</View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 7 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{tr('Volumen inicial')}</Text><input aria-label={tr('Volumen inicial de música')} type="range" min="0" max="100" value={volumenMusicaInicial} onChange={evento => alCambiarVolumenMusica(Number(evento.target.value))} style={{ flex: 1 }} /><Text style={{ color: T.muted, fontSize: 12, minWidth: 34 }}>{volumenMusicaInicial}%</Text></View>{alternar(repetirMusica, alCambiarRepetirMusica, tr('Repetir pista'), tr('Mantén la pista actual en repetición.'))}{alternar(aleatorioMusica, alCambiarAleatorioMusica, tr('Orden aleatorio'), tr('El siguiente control elige otra pista de la playlist activa.'))}{alternar(pausarMusicaAlTerminarTemporizador, alCambiarPausarMusica, tr('Pausar música al terminar el temporizador'), tr('Desactivado por defecto; la sesión y el tono de fin funcionan igual.'))}</>}
      {categoria === 'accesibilidad' && <>{encabezado(tr('Accesibilidad y uso'))}<Text style={{ color: T.muted, fontSize: 12, lineHeight: 16 }}>{tr('Usa Tab y Mayús+Tab para recorrer los controles, y Espacio o Intro para activarlos. La escala y tipografía se ajustan en «Apariencia y legibilidad».')}</Text>{alternar(reducirMovimiento, alCambiarReducirMovimiento, tr('Reducir animaciones'), tr('Desactiva transiciones visuales de la interfaz. También se respeta la preferencia de movimiento del sistema.')) }<View style={{ marginTop: 6, gap: 7 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Atajos disponibles')}</Text>{[[tr('Ctrl + 1–4'), tr('Cambiar entre Inicio, Calendario, Universidad y Proyectos')], [tr('Ctrl + ,'), tr('Abrir Configuración')], [tr('Esc'), tr('Cerrar el cuadro o panel activo')]].map(([atajo, descripcion]) => <View key={atajo} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Text style={{ minWidth: 64, color: T.accentText, fontSize: 12, fontWeight: '800' }}>{atajo}</Text><Text style={{ flex: 1, color: T.muted, fontSize: 12 }}>{descripcion}</Text></View>)}</View><Text style={{ color: T.muted, fontSize: 12, marginTop: 5 }}>{tr('Estas indicaciones no sustituyen una revisión con lector de pantalla y teclado en Linux.')}</Text></>}
      {categoria === 'metas' && <>{encabezado(tr('Metas y paneles'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Las métricas describen actividad registrada; no son medidas de dominio.')}</Text><PreferenciasMetricas T={T} preferencias={preferenciasMetricas} alCambiar={alCambiarPreferenciasMetricas} /><MetaSemanal T={T} metaMinutos={metaSemanalMinutos} alCambiar={alCambiarMetaSemanal} /></>}
      {categoria === 'datos' && <>{encabezado(tr('Datos y respaldos'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Exporta una copia portable o restaura un respaldo JSON de hasta 50 MB. La restauración reemplaza los datos locales.')}</Text><RespaldoLocal T={T} C={C} alExportar={alExportarRespaldo} alElegirArchivo={() => respaldoRef.current?.click()} protegido={respaldoProtegido} alAbrir={alAbrirProtegido} alCancelar={alCancelarProtegido} /><input ref={respaldoRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={evento => { alImportarRespaldo(evento.target.files?.[0]); evento.target.value = ''; }} /></>}
      {categoria === 'sincronizacion' && <><PanelGitHub T={T} C={C} {...github} /></>}
    </View>
  </View>;
}
