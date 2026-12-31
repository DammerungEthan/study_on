import { nombreDePais } from '../datos/festivos';
import { AcercaDe } from './AcercaDe';
import { AyudaEditor } from './AyudaEditor';
import { Boton, Fila, FilaInterruptor, Interruptor, Seccion, Segmentado } from './ControlesAjustes';
import { tr, locale, idioma, IDIOMAS, avisoReinicio, idiomaGuardado, guardarIdioma } from '../i18n';
// Ajustes persistentes de colores, respaldos locales y sincronización remota.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Accessibility, ArrowDown, ArrowLeft, ArrowUp, Check, Cloud, Database, Download, Info, Keyboard, Music, Palette, Play, RotateCcw, SlidersHorizontal, Target, Timer, Upload } from 'lucide-react-native';
import { TIPOGRAFIAS, ESTILOS_CONTROLES } from '../datos/presentacion';
import { curva } from '../datos/curva';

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
    return <View style={{ marginTop: 14, gap: 8 }}>
      <Text style={{ color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{titulo}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={titulo} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {temas.map(([nombre, paleta]) => <Pressable
          key={nombre}
          onPress={() => alCambiarTema(nombre)}
          accessibilityRole="radio"
          accessibilityState={{ checked: tema === nombre }}
          aria-checked={tema === nombre}
          accessibilityLabel={tr('Usar tema {0}', NOMBRES_TEMA[nombre] || nombre)}
          title={NOMBRES_TEMA[nombre] || nombre}
          style={{ width: 138, padding: 7, borderRadius: curva(11), borderWidth: 2, borderColor: tema === nombre ? T.accent : T.line, backgroundColor: paleta.panel, gap: 7 }}
        >
          <View style={{ height: 44, borderRadius: curva(6), flexDirection: 'row', overflow: 'hidden', backgroundColor: paleta.bg, borderWidth: 1, borderColor: paleta.line }}>
            <View style={{ width: 30, backgroundColor: paleta.panel2 }} />
            <View style={{ flex: 1, padding: 6, gap: 4 }}>
              <View style={{ width: '70%', height: 4, borderRadius: curva(2), backgroundColor: paleta.text }} />
              <View style={{ width: '90%', height: 4, borderRadius: curva(2), backgroundColor: paleta.muted }} />
              <View style={{ flexDirection: 'row', gap: 4, marginTop: 4 }}>{[paleta.accent, paleta.accent2].map(color => <View key={color} style={{ width: 18, height: 9, borderRadius: curva(3), backgroundColor: color }} />)}</View>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text numberOfLines={1} style={{ flex: 1, color: paleta.text, fontSize: 12, fontWeight: '700' }}>{NOMBRES_TEMA[nombre] || nombre}</Text>
            {tema === nombre && <View style={{ width: 16, height: 16, borderRadius: curva(8), backgroundColor: paleta.accent, alignItems: 'center', justifyContent: 'center' }}><Check size={10} color={paleta.onAccent} /></View>}
          </View>
        </Pressable>)}
      </View>
    </View>;
  };
  return <View>{lista(tr('Temas claros'), TEMAS_CLAROS)}{lista(tr('Temas oscuros'), TEMAS_OSCUROS)}
    <Pressable onPress={() => setVerTodos(valor => !valor)} accessibilityRole="button" accessibilityState={{ expanded: verTodos }} aria-expanded={verTodos} dataSet={{ studyPlainButton: true }} style={{ alignSelf: 'flex-start', paddingVertical: 10 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{verTodos ? tr('Ver menos temas') : tr('Ver todos los temas')}</Text></Pressable>
  </View>;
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
  return <View accessibilityLabel={tr('Vista previa del tema y contraste')} style={{ marginTop: 12, padding: 12, gap: 8, borderRadius: curva(12), borderWidth: 1, borderColor: T.line, backgroundColor: T.bg }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Vista previa de lectura')}</Text>
    <View style={{ padding: 10, gap: 6, borderRadius: curva(9), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel }}>
      <Text style={{ color: T.text, fontSize: 12, lineHeight: 17 }}>{tr('Una sesión breve permite recordar una idea y revisar la respuesta después.')}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Texto secundario · materia y fecha de repaso')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}><View style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: curva(6), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Acción principal')}</Text></View><View style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: curva(6), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 12 }}>{tr('Control secundario')}</Text></View><Text style={{ alignSelf: 'center', color: T.dangerText, fontSize: 12 }}>{tr('Aviso de ejemplo')}</Text></View>
      <View accessibilityLabel={tr('Vista previa del mapa de calor')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingTop: 7, borderTopWidth: 1, borderColor: T.line }}>
        {(T.heatmap || [T.panel2, T.accent + '66', T.accent + 'AA', T.accent, T.accent2]).map((color, indice) => <View key={`${color}-${indice}`} style={{ width: 15, height: 15, borderRadius: curva(4), backgroundColor: color, borderWidth: indice === 0 ? 1 : 0, borderColor: T.line }} />)}
        <Text style={{ color: T.muted, fontSize: 11, marginLeft: 3 }}>{tr('Mapa de calor')}</Text>
      </View>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{ratios.map(([titulo, ratio, minimo]) => <Text key={titulo} style={{ color: Number(ratio) >= minimo ? T.accent2Text : T.dangerText, fontSize: 12 }}>{titulo}: {ratio}{tr(':1 (mín.') + ' '}{minimo}:1)</Text>)}</View>
  </View>;
}

function SelectorPresentacion({ T, titulo, opciones, valor, alCambiar, tipo }) {
  return <Seccion T={T} titulo={titulo} detalle={tr('Elige una de las opciones predeterminadas.')}>
    <View accessibilityRole="radiogroup" accessibilityLabel={titulo} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 14 }}>
      {opciones.map(opcion => {
        const seleccionada = valor === opcion.id;
        return <Pressable key={opcion.id} dataSet={tipo === 'controles' ? { studyStylePreview: opcion.id } : undefined} onPress={() => alCambiar(opcion.id)} accessibilityRole="radio" accessibilityState={{ checked: seleccionada }} aria-checked={seleccionada} accessibilityLabel={`${titulo}: ${opcion.nombre}`} style={{ flexGrow: 1, flexBasis: 128, maxWidth: 200, padding: 10, borderRadius: tipo === 'controles' ? opcion.radioControl : 10, borderWidth: 2, borderColor: seleccionada ? T.accent : T.line, backgroundColor: seleccionada ? T.accent + '12' : 'transparent', gap: 8 }}>
          {tipo === 'tipografia' ? <Text style={{ color: T.text, fontFamily: opcion.familia, fontSize: 20, fontWeight: '700' }}>{tr('Ag')}</Text> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View dataSet={{ studyStyleSamplePanel: true }} style={{ flex: 1, height: 25, borderRadius: opcion.radioPanel, backgroundColor: T.panel, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.lineField, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: opcion.radioSombra, elevation: opcion.elevacion }} /><View dataSet={{ studyStyleSampleButton: true }} style={{ minWidth: 42, height: 24, borderRadius: opcion.radioControl, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.lineField, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: Math.min(opcion.radioSombra, 8), elevation: Math.min(opcion.elevacion, 4) }}><Text style={{ color: T.onAccent, fontSize: 11, fontWeight: '700' }}>{tr('Botón')}</Text></View></View>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{opcion.nombre}</Text>{seleccionada && <Check size={13} color={T.accent} />}</View>
          <Text numberOfLines={2} style={{ color: T.muted, fontSize: 11, lineHeight: 15 }}>{opcion.descripcion}</Text>
        </Pressable>;
      })}
    </View>
  </Seccion>;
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
  const flecha = (id, etiqueta, paso, Icono, texto, desactivada) => <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={desactivada} onPress={() => mover(id, paso)} accessibilityLabel={texto} style={{ padding: 7, borderRadius: curva(7), opacity: desactivada ? 0.35 : 1 }}><Icono size={14} color={T.muted} /></Pressable>;
  return <Seccion T={T} titulo={tr('Métricas de la portada')} detalle={tr('Activa, oculta o cambia el orden de las tarjetas superiores.')}>
    {orden.map((id, indice) => {
      const etiqueta = METRICAS.find(([clave]) => clave === id)?.[1];
      if (!etiqueta) return null;
      const visible = visibles.includes(id);
      return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row' }}>
          {flecha(id, etiqueta, -1, ArrowUp, tr('Subir {0}', etiqueta), indice === 0)}
          {flecha(id, etiqueta, 1, ArrowDown, tr('Bajar {0}', etiqueta), indice === orden.length - 1)}
        </View>
        <Pressable onPress={() => cambiarVisibilidad(id)} accessibilityRole="switch" accessibilityState={{ checked: visible }} aria-checked={visible} accessibilityLabel={etiqueta} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 }}>
          <Text style={{ flex: 1, color: visible ? T.text : T.muted, fontSize: 13 }}>{etiqueta}</Text>
          <Interruptor T={T} valor={visible} />
        </Pressable>
      </View>;
    })}
  </Seccion>;
}

function MetaSemanal({ T, metaMinutos, alCambiar }) {
  const [horas, setHoras] = useState(metaMinutos ? String(Math.round(metaMinutos / 6) / 10) : '');
  useEffect(() => setHoras(metaMinutos ? String(Math.round(metaMinutos / 6) / 10) : ''), [metaMinutos]);
  const guardar = () => {
    const numero = Number(horas.replace(',', '.'));
    alCambiar(Number.isFinite(numero) ? Math.max(0, Math.min(168, Math.round(numero * 60))) : 0);
  };
  return <Seccion T={T} titulo={tr('Meta semanal de estudio')}>
    <Fila T={T} titulo={tr('Horas por semana')} detalle={tr('Opcional. Se compara con el tiempo real registrado; usa 0 para desactivarla.')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={horas} onChangeText={setHoras} onBlur={guardar} onSubmitEditing={guardar} keyboardType="decimal-pad" accessibilityLabel={tr('Meta semanal en horas')} placeholder="0" placeholderTextColor={T.muted} style={{ width: 84, color: T.text, fontSize: 13, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: curva(8), paddingHorizontal: 10, paddingVertical: 8 }} />
        <Boton T={T} texto={tr('Desactivar')} alPulsar={() => { setHoras(''); alCambiar(0); }} />
      </View>
    </Fila>
  </Seccion>;
}

function Deslizador({ T, etiqueta, valor, alCambiar }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 260, maxWidth: '100%' }}>
    <input aria-label={etiqueta} type="range" min="0" max="100" value={valor} onChange={evento => alCambiar(Number(evento.target.value))} style={{ flex: 1, minWidth: 0, accentColor: T.accent }} />
    <Text style={{ color: T.accentText, fontSize: 13, fontWeight: '800', minWidth: 44, textAlign: 'right' }}>{valor}%</Text>
  </View>;
}

function AjustesSonidoTemporizador({ T, tono, volumen, alCambiarTono, alCambiarVolumen, alPrevisualizar }) {
  const tonos = [['silencio', tr('Sin sonido')], ['suave', tr('Suave')], ['campana', tr('Campana')], ['doble', tr('Doble aviso')]];
  return <>
    <Fila T={T} titulo={tr('Tono')} detalle={tr('Tonos sintetizados localmente; no se descargan ni se añaden al respaldo.')}>
      <Segmentado T={T} etiqueta={tr('Tono')} opciones={tonos} valor={tono} alCambiar={alCambiarTono} />
    </Fila>
    <Fila T={T} titulo={tr('Volumen')}>
      <Deslizador T={T} etiqueta={tr('Volumen')} valor={volumen} alCambiar={alCambiarVolumen} />
    </Fila>
    <View style={{ alignSelf: 'flex-start' }}><Boton T={T} texto={tr('Previsualizar tono')} Icono={Play} alPulsar={alPrevisualizar} desactivado={tono === 'silencio' || volumen === 0} /></View>
  </>;
}

function PanelGitHub({
  T, C, estado, token, mensaje, sincronizando, conflicto, automatico,
  alCambiarToken, alConectar, alCambiarAutomatico, alSubir, alRestaurar,
  alReemplazar, alDesconectar
}) {
  const conectarDisponible = estado?.disponible && !sincronizando;

  return <View style={{ marginTop: 20, gap: 9 }}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
        <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Sincronización con GitHub')}</Text>
        <Text style={{ color: T.orangeText, fontSize: 12, fontWeight: '800', backgroundColor: T.panel2, borderRadius: curva(5), paddingHorizontal: 6, paddingVertical: 3 }}>{tr('BETA · no probada de extremo a extremo')}</Text>
      </View>
      <Text style={{ color: T.muted, fontSize: 12, marginTop: 4 }}>{tr('Respaldo privado en DammerungEthan/study-on-data · respaldo.json · rama') + ' '}{estado?.branch || 'main'}
      </Text>
      <Text style={{ color: T.muted, fontSize: 12, marginTop: 3 }}>{tr('Incluye proyectos, calendario, tareas, sesiones, asignaturas y notas. Cada sincronización aceptada crea una versión en el historial del repositorio.')}</Text>
      <Text style={{ color: T.orangeText, fontSize: 12, marginTop: 3 }}>{tr('El JSON del respaldo no se cifra antes de subirlo. El repositorio debe seguir privado: quienes tengan acceso podrán leer esos datos. El token sí se guarda cifrado en este equipo.')}</Text>
    </View>

    {!estado?.disponible && <Text style={{ color: T.orangeText, fontSize: 12 }}>{tr('La conexión con GitHub solo funciona desde Study On para escritorio Linux.')}</Text>}
    {estado?.disponible && !estado.almacenamientoSeguro && <Text style={{ color: T.dangerText, fontSize: 12 }}>{tr('Activa GNOME Keyring, KWallet o Secret Service para guardar el token de forma segura.')}</Text>}

    <TextInput
      accessibilityLabel={tr('Token de GitHub')}
      value={token}
      onChangeText={alCambiarToken}
      secureTextEntry
      placeholder={estado?.conectado ? tr('Token guardado de forma segura (vacío)') : tr('Pega aquí el token fine-grained')}
      placeholderTextColor={T.muted}
      autoCapitalize="none"
      autoCorrect={false}
      style={{ color: T.text, fontSize: 12, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: curva(9), paddingHorizontal: 10, paddingVertical: 9 }}
    />
    <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Limita el token a este repositorio y al permiso Contents: Read and write. No necesita acceso a otros repositorios ni a Actions. El token no se incluye en el respaldo.')}</Text>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} disabled={!conectarDisponible} onPress={alConectar} style={[C.button, { paddingVertical: 8, opacity: conectarDisponible ? 1 : .55 }]}>
        <Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{estado?.conectado ? tr('Actualizar conexión') : tr('Conectar GitHub')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alCambiarAutomatico} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(8), backgroundColor: T.panel2 }}>
        <View style={{ width: 14, height: 14, borderRadius: curva(4), alignItems: 'center', justifyContent: 'center', backgroundColor: automatico ? T.accent : 'transparent', borderWidth: 1, borderColor: automatico ? T.accent : T.muted }}>
          {automatico && <Check size={10} color={T.onAccent} />}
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
        <Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '700' }}>{tr('Reemplazar copia remota…')}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" dataSet={{ studyPlainButton: true }} onPress={alDesconectar} style={{ paddingHorizontal: 9, paddingVertical: 7, borderRadius: curva(8), backgroundColor: T.panel2 }}>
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
  return <View>
    <Fila T={T} titulo="Idioma · Language">
      <select value={elegido} onChange={evento => elegir(evento.target.value)} aria-label="Idioma · Language" style={{ minWidth: 190, height: 36, padding: '0 10px', color: T.text, backgroundColor: T.panel2, border: `1px solid ${T.lineField}`, borderRadius: curva(8), font: 'inherit', fontSize: 13, cursor: 'pointer' }}>
        {IDIOMAS.map(([valor, nombre]) => <option key={valor} value={valor} style={{ color: T.text, backgroundColor: T.panel2 }}>{nombre}</option>)}
      </select>
    </Fila>
    {aviso ? <Text accessibilityLiveRegion="polite" style={{ color: T.accentText, fontSize: 12, paddingBottom: 6 }}>{aviso}</Text> : null}
  </View>;
}

// Los festivos salen del calendario: por defecto, los de la región del equipo.
function SelectorFestivos({ T, pais, region, alCambiarPais, alCambiarRegion }) {
  const [lista, setLista] = useState({ sistema: '', paises: [], regiones: [] });
  useEffect(() => {
    let vigente = true;
    window.electronAPI?.regiones?.({ pais, idioma })
      .then(siguiente => { if (vigente && siguiente) setLista(siguiente); })
      .catch(error => console.error('No se pudieron cargar las regiones.', error?.name || 'Error'));
    return () => { vigente = false; };
  }, [pais]);
  const paises = lista.paises.map(codigo => [codigo, nombreDePais(codigo)]).sort((a, b) => a[1].localeCompare(b[1], locale));
  const estilo = { width: 230, maxWidth: '100%', height: 36, padding: '0 10px', color: T.text, backgroundColor: T.panel2, border: `1px solid ${T.lineField}`, borderRadius: curva(8), fontFamily: 'inherit', fontSize: 13 };
  const opcion = (valor, texto) => <option key={valor} value={valor} style={{ color: T.text, backgroundColor: T.panel2 }}>{texto}</option>;
  return <>
    <Fila T={T} titulo={tr('País de los festivos')} detalle={tr('Se usa en los calendarios. «Automático» toma la región de este equipo.')}>
      <select value={pais} onChange={evento => alCambiarPais(evento.target.value)} aria-label={tr('País de los festivos')} style={estilo}>
        {opcion('auto', lista.sistema ? tr('Automático ({0})', nombreDePais(lista.sistema)) : tr('Automático (sin detectar)'))}
        {opcion('no', tr('Sin festivos'))}
        {paises.map(([valor, texto]) => opcion(valor, texto))}
      </select>
    </Fila>
    {lista.regiones.length > 0 && <Fila T={T} titulo={tr('Región o estado')} detalle={tr('Añade los festivos propios de la zona.')}>
      <select value={region} onChange={evento => alCambiarRegion(evento.target.value)} aria-label={tr('Región o estado')} style={estilo}>
        {opcion('', tr('Solo nacionales'))}
        {lista.regiones.map(item => opcion(item.codigo, item.nombre))}
      </select>
    </Fila>}
  </>;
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
  return <>
    <Seccion T={T} titulo={tr('Exportar')} detalle={tr('Exporta una copia portable o restaura un respaldo JSON de hasta 50 MB. La restauración reemplaza los datos locales.')}>
      <FilaInterruptor T={T} titulo={tr('Proteger el respaldo con contraseña')} valor={conClave} alCambiar={valor => { setConClave(valor); setClave(''); setRepetida(''); setError(''); }} />
      {conClave ? <View style={{ gap: 8, paddingBottom: 6 }}>{campo(clave, setClave, tr('Contraseña (mínimo 8 caracteres)'), exportar)}{campo(repetida, setRepetida, tr('Repite la contraseña'), exportar)}<Text style={{ color: T.orangeText, fontSize: 12, fontWeight: '700' }}>{tr('Si olvidas la contraseña, ese respaldo no se podrá recuperar.')}</Text></View>
        : <Text style={{ color: T.muted, fontSize: 12, lineHeight: 17, paddingBottom: 6 }}>{tr('Sin contraseña, cualquiera que tenga el archivo puede leer su contenido. Guárdalo en un lugar privado.')}</Text>}
      {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, paddingBottom: 6 }}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingTop: 6 }}>
        <Boton T={T} tono="principal" texto={tr('Exportar respaldo JSON')} Icono={Download} alPulsar={exportar} desactivado={ocupado} />
        <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Se crean hasta 8 versiones automáticas.')}</Text>
      </View>
    </Seccion>
    <Seccion T={T} titulo={tr('Importar')}>
      <Fila T={T} titulo={tr('Importar respaldo')} detalle={tr('Reemplaza los datos de este equipo. Se pide confirmación antes.')}>
        <Boton T={T} texto={tr('Importar respaldo')} Icono={Upload} alPulsar={alElegirArchivo} desactivado={ocupado} />
      </Fila>
      {protegido ? <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>{tr('Este respaldo está protegido. Escribe su contraseña.')}</Text>{campo(claveImportar, setClaveImportar, tr('Contraseña del respaldo'), abrir)}<View style={{ flexDirection: 'row', gap: 8 }}><Boton T={T} tono="principal" texto={tr('Abrir respaldo')} alPulsar={abrir} desactivado={ocupado} /><Boton T={T} texto={tr('Cancelar')} alPulsar={() => { setClaveImportar(''); alCancelar(); }} desactivado={ocupado} /></View></View> : null}
    </Seccion>
  </>;
}

// Categorías agrupadas como se muestran en la barra lateral: [id, icono, nombre, descripción].
const GRUPOS = [
  [tr('Preferencias'), [
    ['apariencia', Palette, tr('Apariencia y legibilidad'), tr('Ajusta el aspecto en todas las ventanas. Los cambios se guardan localmente.')],
    ['editor', Keyboard, tr('Editor de apuntes'), tr('Atajos para escribir texto, fórmulas, gráficas y código sin soltar el teclado.')],
    ['general', SlidersHorizontal, tr('General'), tr('Idioma, arranque y comportamiento del espacio de estudio.')],
    ['accesibilidad', Accessibility, tr('Accesibilidad'), tr('Movimiento, teclado y atajos.')]
  ]],
  [tr('Estudio'), [
    ['temporizador', Timer, tr('Temporizador'), tr('Qué ocurre cuando termina la cuenta atrás.')],
    ['musica', Music, tr('Música'), tr('La biblioteca y asignación de pistas siguen en el reproductor del encabezado. Estas opciones no eliminan archivos ni inician música automáticamente.')],
    ['metas', Target, tr('Metas y paneles'), tr('Las métricas describen actividad registrada; no son medidas de dominio.')]
  ]],
  [tr('Datos'), [
    ['datos', Database, tr('Datos y respaldos'), tr('Tus datos se guardan en este equipo.')],
    ['sincronizacion', Cloud, tr('Sincronización'), tr('Copia opcional en un repositorio privado.')]
  ]],
  [tr('Aplicación'), [
    ['acerca', Info, tr('Acerca de'), tr('Información de la aplicación, versión y licencia.')]
  ]]
];

export function PanelConfiguracion({
  T, C, paletas, tema, tipografia, estiloControles, escalaTexto = 100, paginaInicial = 'inicio', tamanoHoja = 'carta', alCambiarTamanoHoja, paisFestivos = 'auto', regionFestivos = '', alCambiarPaisFestivos, alCambiarRegionFestivos, tonoTemporizador = 'suave', volumenTemporizador = 45,
  playlistMusicaInicial = 'general', volumenMusicaInicial = 45, repetirMusica = false, aleatorioMusica = false, pausarMusicaAlTerminarTemporizador = false, mostrarAppAlVencerTemporizador = false, reducirMovimiento = false, arrastrarHabilitado = false,
  metaSemanalMinutos = 0, preferenciasMetricas, respaldoRef, alCambiarTema, alCambiarTipografia,
  alCambiarEstiloControles, alCambiarEscalaTexto, alCambiarPaginaInicial, alCambiarTonoTemporizador, alCambiarVolumenTemporizador, alPrevisualizarTono,
  alCambiarPlaylistMusica, alCambiarVolumenMusica, alCambiarRepetirMusica, alCambiarAleatorioMusica, alCambiarPausarMusica, alCambiarMostrarAppAlVencer, alCambiarReducirMovimiento, alCambiarArrastre, alCambiarMetaSemanal,
  alCambiarPreferenciasMetricas, alExportarRespaldo, alImportarRespaldo, respaldoProtegido = false, alAbrirProtegido, alCancelarProtegido, github, alVolver, alRestablecer, aviso
}) {
  const [categoria, setCategoria] = useState('apariencia');
  const [ancho, setAncho] = useState(1000);
  const compacta = ancho < 640;
  const sincronizacionVisible = github?.estado?.conectado || (typeof window !== 'undefined' && window.electronAPI?.githubSyncVisible);
  const grupos = GRUPOS.map(([grupo, lista]) => [grupo, lista.filter(([id]) => id !== 'sincronizacion' || sincronizacionVisible)]);
  const actual = grupos.flatMap(([, lista]) => lista).find(([id]) => id === categoria);
  const boton = (texto, Icono, alPulsar) => <Pressable onPress={alPulsar} accessibilityRole="button" dataSet={{ studySettingsBack: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 10, paddingVertical: 8 }}><Icono size={14} color={T.muted} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{texto}</Text></Pressable>;
  const entrada = ([id, Icono, titulo]) => {
    const elegida = categoria === id;
    return <Pressable key={id} onPress={() => setCategoria(id)} accessibilityRole="tab" accessibilityState={{ selected: elegida }} aria-selected={elegida} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 9, borderRadius: curva(8), backgroundColor: elegida ? T.accent + '26' : 'transparent' }}>
      <Icono size={15} color={elegida ? T.accent : T.muted} />
      <Text style={{ flexShrink: 1, color: elegida ? T.text : T.muted, fontSize: 13, fontWeight: elegida ? '800' : '600' }}>{titulo}</Text>
    </Pressable>;
  };

  // react-native-web solo activa con Espacio los botones; interruptores, opciones y pestañas también deben responder.
  const espacio = evento => {
    if (evento.key !== ' ' || !['switch', 'radio', 'tab'].includes(evento.target.getAttribute?.('role'))) return;
    evento.preventDefault();
    evento.target.click();
  };

  return <View onKeyDown={espacio} onLayout={evento => setAncho(evento.nativeEvent.layout.width)} style={{ flex: 1, minHeight: 0, flexDirection: compacta ? 'column' : 'row' }}>
    <View style={{ width: compacta ? '100%' : 232, backgroundColor: T.panel, borderRightWidth: compacta ? 0 : 1, borderBottomWidth: compacta ? 1 : 0, borderColor: T.line, padding: 10, gap: 6 }}>
      {compacta ? <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{boton(tr('Volver a Study On'), ArrowLeft, alVolver)}{boton(tr('Restaurar valores'), RotateCcw, alRestablecer)}</View> : boton(tr('Volver a Study On'), ArrowLeft, alVolver)}
      <ScrollView horizontal={compacta} style={compacta ? undefined : { flex: 1 }}>
        <View accessibilityRole="tablist" accessibilityLabel={tr('Configuración')} aria-orientation={compacta ? 'horizontal' : 'vertical'} style={{ flexDirection: compacta ? 'row' : 'column', gap: 2 }}>
          {grupos.map(([grupo, lista]) => <React.Fragment key={grupo}>
            {compacta ? null : <Text style={{ color: T.muted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase', paddingHorizontal: 10, paddingTop: 14, paddingBottom: 5 }}>{grupo}</Text>}
            {lista.map(entrada)}
          </React.Fragment>)}
        </View>
      </ScrollView>
      {compacta ? null : boton(tr('Restaurar valores'), RotateCcw, alRestablecer)}
    </View>
    <View style={{ flex: 1, minHeight: 0 }}>
      {aviso}
      <ScrollView key={categoria} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: compacta ? 18 : 34, paddingVertical: 26, paddingBottom: 48 }}>
        <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center' }}>
          <Text accessibilityRole="header" aria-level={2} style={{ color: T.text, fontSize: 22, fontWeight: '900' }}>{actual?.[2]}</Text>
          <Text style={{ color: T.muted, fontSize: 13, lineHeight: 19, marginTop: 5 }}>{actual?.[3]}</Text>

          {categoria === 'apariencia' && <>
            <Seccion T={T} titulo={tr('Tema')}>
              <SelectorTemas T={T} paletas={paletas} tema={tema} alCambiarTema={alCambiarTema} />
              <VistaPreviaTema T={T} />
            </Seccion>
            <Seccion T={T} titulo={tr('Lectura')}>
              <Fila T={T} titulo={tr('Tamaño de interfaz')}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 260, maxWidth: '100%' }}>
                  <input type="range" min="85" max="125" step="1" value={Math.max(85, Math.min(125, Number(escalaTexto) || 100))} onChange={evento => alCambiarEscalaTexto(Number(evento.target.value))} aria-label={tr('Tamaño de interfaz')} aria-valuemin={85} aria-valuemax={125} aria-valuenow={escalaTexto} style={{ flex: 1, minWidth: 0, height: 24, margin: 0, padding: 0, accentColor: T.accent, cursor: 'pointer', background: 'transparent' }} />
                  <Text style={{ color: T.accentText, fontSize: 13, fontWeight: '800', minWidth: 44, textAlign: 'right' }}>{escalaTexto}%</Text>
                </View>
              </Fila>
            </Seccion>
            <SelectorPresentacion T={T} titulo={tr('Tipografía')} opciones={TIPOGRAFIAS} valor={tipografia} alCambiar={alCambiarTipografia} tipo="tipografia" />
            <SelectorPresentacion T={T} titulo={tr('Bordes y botones')} opciones={ESTILOS_CONTROLES} valor={estiloControles} alCambiar={alCambiarEstiloControles} tipo="controles" />
          </>}

          {categoria === 'general' && <>
            <Seccion T={T} titulo={tr('Idioma y arranque')}>
              <SelectorIdioma T={T} />
              <Fila T={T} titulo={tr('Pestaña al abrir Study On')} detalle={tr('Esta preferencia se aplica al abrir la app. Cambiar de sección durante una sesión no la modifica.')}>
                <Segmentado T={T} etiqueta={tr('Pestaña al abrir Study On')} opciones={[['inicio', tr('Inicio')], ['calendario', tr('Calendario')], ['apuntes', tr('Apuntes')], ['mazos', tr('Mazos')], ['universidad', tr('Universidad')], ['proyectos', tr('Proyectos')]]} valor={paginaInicial} alCambiar={alCambiarPaginaInicial} />
              </Fila>
            </Seccion>
            <Seccion T={T} titulo={tr('Región y festivos')}>
              <SelectorFestivos T={T} pais={paisFestivos} region={regionFestivos} alCambiarPais={alCambiarPaisFestivos} alCambiarRegion={alCambiarRegionFestivos} />
            </Seccion>
            <Seccion T={T} titulo={tr('Espacio de trabajo')}>
              <FilaInterruptor T={T} titulo={tr('Permitir arrastrar elementos')} detalle={tr('Permite mover y alargar los bloques del timeline de proyectos. Los eventos del calendario siempre se pueden arrastrar.')} valor={arrastrarHabilitado} alCambiar={alCambiarArrastre} />
            </Seccion>
          </>}

          {categoria === 'accesibilidad' && <>
            <Seccion T={T} titulo={tr('Movimiento')}>
              <FilaInterruptor T={T} titulo={tr('Reducir animaciones')} detalle={tr('Desactiva transiciones visuales de la interfaz. También se respeta la preferencia de movimiento del sistema.')} valor={reducirMovimiento} alCambiar={alCambiarReducirMovimiento} />
            </Seccion>
            <Seccion T={T} titulo={tr('Atajos disponibles')} detalle={tr('Usa Tab y Mayús+Tab para recorrer los controles, y Espacio o Intro para activarlos. La escala y tipografía se ajustan en «Apariencia y legibilidad».')}>
              {[[tr('Ctrl + 1–6'), tr('Abrir cada sección, en el orden del menú lateral')], [tr('Ctrl + Tab'), tr('Pasar a la sección siguiente (con Mayús, a la anterior)')], [tr('Ctrl + ,'), tr('Abrir Configuración')], [tr('Esc'), tr('Cerrar el cuadro o panel activo')]].map(([atajo, descripcion]) => <View key={atajo} style={{ flexDirection: 'row', gap: 16, alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderColor: T.line }}>
                <Text style={{ flex: 1, color: T.text, fontSize: 13 }}>{descripcion}</Text>
                <Text style={{ color: T.text, fontSize: 12, fontWeight: '800', backgroundColor: T.panel2, borderRadius: curva(6), paddingHorizontal: 9, paddingVertical: 4 }}>{atajo}</Text>
              </View>)}
              <Text style={{ color: T.muted, fontSize: 12, marginTop: 10 }}>{tr('Estas indicaciones no sustituyen una revisión con lector de pantalla y teclado en Linux.')}</Text>
            </Seccion>
          </>}

          {categoria === 'temporizador' && <>
            <Seccion T={T} titulo={tr('Sonido de fin')}>
              <AjustesSonidoTemporizador T={T} tono={tonoTemporizador} volumen={volumenTemporizador} alCambiarTono={alCambiarTonoTemporizador} alCambiarVolumen={alCambiarVolumenTemporizador} alPrevisualizar={alPrevisualizarTono} />
            </Seccion>
            <Seccion T={T} titulo={tr('Al terminar')}>
              <FilaInterruptor T={T} titulo={tr('Mostrar Study On a pantalla completa al terminar')} detalle={tr('Al vencer, la app intentará restaurar y traer su ventana al frente. El escritorio puede limitar el cambio de foco.')} valor={mostrarAppAlVencerTemporizador} alCambiar={alCambiarMostrarAppAlVencer} />
            </Seccion>
          </>}

          {categoria === 'musica' && <Seccion T={T} titulo={tr('Preferencias de reproducción')}>
            <Fila T={T} titulo={tr('Playlist inicial')}>
              <Segmentado T={T} etiqueta={tr('Playlist inicial')} opciones={[['general', tr('General')], ['concentracion', tr('Concentración')]]} valor={playlistMusicaInicial} alCambiar={alCambiarPlaylistMusica} />
            </Fila>
            <Fila T={T} titulo={tr('Volumen inicial')}>
              <Deslizador T={T} etiqueta={tr('Volumen inicial de música')} valor={volumenMusicaInicial} alCambiar={alCambiarVolumenMusica} />
            </Fila>
            <FilaInterruptor T={T} titulo={tr('Repetir pista')} detalle={tr('Mantén la pista actual en repetición.')} valor={repetirMusica} alCambiar={alCambiarRepetirMusica} />
            <FilaInterruptor T={T} titulo={tr('Orden aleatorio')} detalle={tr('El siguiente control elige otra pista de la playlist activa.')} valor={aleatorioMusica} alCambiar={alCambiarAleatorioMusica} />
            <FilaInterruptor T={T} titulo={tr('Pausar música al terminar el temporizador')} detalle={tr('Desactivado por defecto; la sesión y el tono de fin funcionan igual.')} valor={pausarMusicaAlTerminarTemporizador} alCambiar={alCambiarPausarMusica} />
          </Seccion>}

          {categoria === 'metas' && <><PreferenciasMetricas T={T} preferencias={preferenciasMetricas} alCambiar={alCambiarPreferenciasMetricas} /><MetaSemanal T={T} metaMinutos={metaSemanalMinutos} alCambiar={alCambiarMetaSemanal} /></>}
          {categoria === 'datos' && <><RespaldoLocal T={T} C={C} alExportar={alExportarRespaldo} alElegirArchivo={() => respaldoRef.current?.click()} protegido={respaldoProtegido} alAbrir={alAbrirProtegido} alCancelar={alCancelarProtegido} /><input ref={respaldoRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={evento => { alImportarRespaldo(evento.target.files?.[0]); evento.target.value = ''; }} /></>}
          {categoria === 'sincronizacion' && <PanelGitHub T={T} C={C} {...github} />}
          {categoria === 'editor' && <>
            <Seccion T={T} titulo={tr('Hoja')}>
              <Fila T={T} titulo={tr('Tamaño de la hoja')} detalle={tr('Se usa en el editor de apuntes y al exportar a PDF.')}>
                <Segmentado T={T} etiqueta={tr('Tamaño de la hoja')} opciones={[['carta', tr('Carta')], ['a4', 'A4']]} valor={tamanoHoja} alCambiar={alCambiarTamanoHoja} />
              </Fila>
            </Seccion>
            <AyudaEditor T={T} />
          </>}
          {categoria === 'acerca' && <AcercaDe T={T} />}
        </View>
      </ScrollView>
    </View>
  </View>;
}
