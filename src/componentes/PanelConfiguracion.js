// Ajustes persistentes de colores, respaldos locales y sincronización remota.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowDown, ArrowUp, Check, Download, Upload } from 'lucide-react-native';
import { TIPOGRAFIAS, ESTILOS_CONTROLES } from '../datos/presentacion';

const NOMBRES_TEMA = {
  'Violeta nocturno': 'Violeta profundo',
  'Lavanda': 'Lavanda suave',
  'Océano profundo': 'Azul petróleo',
  'Bosque': 'Verde pino',
  'Atardecer': 'Terracota',
  'Azul hielo': 'Azul ejecutivo',
  'Rosa cuarzo': 'Rosa empolvado',
  'Menta': 'Salvia',
  'Grafito': 'Grafito',
  'Citrus': 'Oliva suave',
  'Medianoche azul': 'Medianoche',
  'Arcilla': 'Arena cálida'
};
const TEMAS_CLAROS = ['Lavanda', 'Azul hielo', 'Rosa cuarzo', 'Menta', 'Citrus', 'Arcilla'];

function SelectorTemas({ T, paletas, tema, alCambiarTema }) {
  const lista = (titulo, oscuros) => {
    const temas = Object.entries(paletas).filter(([nombre]) => TEMAS_CLAROS.includes(nombre) !== oscuros);
    return <View style={{ marginTop: 11, gap: 7 }}>
      <Text style={{ color: T.muted, fontSize: 9, fontWeight: '800', letterSpacing: 0.8, textTransform: 'uppercase' }}>{titulo}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 2 }}>
          {temas.map(([nombre, paleta]) => <Pressable
            key={nombre}
            onPress={() => alCambiarTema(nombre)}
            accessibilityRole="button"
            accessibilityLabel={`Usar tema ${NOMBRES_TEMA[nombre] || nombre}`}
            title={NOMBRES_TEMA[nombre] || nombre}
            style={{ width: 118, padding: 9, borderRadius: 13, borderWidth: tema === nombre ? 2 : 1, borderColor: tema === nombre ? paleta.accent : T.line, backgroundColor: paleta.panel, gap: 7 }}
          >
            <View style={{ height: 32, borderRadius: 8, padding: 5, flexDirection: 'row', alignItems: 'flex-end', gap: 4, backgroundColor: paleta.bg, borderWidth: 1, borderColor: paleta.line }}>
              <View style={{ width: 38, height: 19, borderRadius: 5, backgroundColor: paleta.panel, borderWidth: 1, borderColor: paleta.line }} />
              <View style={{ width: 17, height: 14, borderRadius: 4, backgroundColor: paleta.panel2 }} />
              {[paleta.accent, paleta.accent2].map(color => <View key={color} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />)}
              {tema === nombre && <View style={{ marginLeft: 'auto', width: 16, height: 16, borderRadius: 8, backgroundColor: paleta.accent, alignItems: 'center', justifyContent: 'center' }}><Check size={10} color="#fff" /></View>}
            </View>
            <Text numberOfLines={1} style={{ color: paleta.text, fontSize: 10, fontWeight: '700' }}>{NOMBRES_TEMA[nombre] || nombre}</Text>
          </Pressable>)}
        </View>
      </ScrollView>
    </View>;
  };
  return <>{lista('Temas claros', false)}{lista('Temas oscuros', true)}</>;
}

function SelectorPresentacion({ T, titulo, opciones, valor, alCambiar, tipo }) {
  return <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line, gap: 7 }}>
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{titulo}</Text>
    <Text style={{ color: T.muted, fontSize: 9 }}>Elige una de las cinco opciones predeterminadas.</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {opciones.map(opcion => {
        const seleccionada = valor === opcion.id;
        return <Pressable key={opcion.id} className={tipo === 'controles' ? `study-style-preview-${opcion.id}` : undefined} onPress={() => alCambiar(opcion.id)} accessibilityRole="button" accessibilityState={{ selected: seleccionada }} accessibilityLabel={`${titulo}: ${opcion.nombre}`} style={{ flexGrow: 1, flexBasis: 105, minWidth: 100, padding: 9, borderRadius: tipo === 'controles' ? opcion.radioControl : 10, borderWidth: seleccionada ? 2 : 1, borderColor: seleccionada ? T.accent : T.line, backgroundColor: seleccionada ? T.accent + '12' : T.panel2, gap: 7 }}>
          {tipo === 'tipografia' ? <Text style={{ color: T.text, fontFamily: opcion.familia, fontSize: 17, fontWeight: '700' }}>Ag</Text> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View className="study-style-sample-panel" style={{ flex: 1, height: 25, borderRadius: opcion.radioPanel, backgroundColor: T.panel, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.line, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: opcion.radioSombra, elevation: opcion.elevacion }} /><View className="study-style-sample-button" style={{ minWidth: 42, height: 24, borderRadius: opcion.radioControl, borderWidth: opcion.anchoBorde, borderColor: opcion.bordeAcento ? T.accent : T.line, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, shadowColor: '#000', shadowOpacity: opcion.sombra, shadowRadius: Math.min(opcion.radioSombra, 8), elevation: Math.min(opcion.elevacion, 4) }}><Text style={{ color: '#fff', fontSize: 8, fontWeight: '700' }}>Botón</Text></View></View>}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}><View><Text style={{ color: T.text, fontSize: 9, fontWeight: '800' }}>{opcion.nombre}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 8, marginTop: 2 }}>{opcion.descripcion}</Text></View>{seleccionada && <Check size={13} color={T.accent} />}</View>
        </Pressable>;
      })}
    </View>
  </View>;
}

const METRICAS = [
  ['anio', 'Tiempo acumulado año'],
  ['mes', 'Tiempo acumulado mes'],
  ['semana', 'Tiempo acumulado semana'],
  ['dia', 'Tiempo acumulado día'],
  ['racha', 'Racha']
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
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Métricas de la portada</Text>
    <Text style={{ color: T.muted, fontSize: 9 }}>Activa, oculta o cambia el orden de las tarjetas superiores.</Text>
    {orden.map((id, indice) => {
      const etiqueta = METRICAS.find(([clave]) => clave === id)?.[1];
      if (!etiqueta) return null;
      const visible = visibles.includes(id);
      return <View key={id} style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => cambiarVisibilidad(id)} accessibilityRole="checkbox" accessibilityState={{ checked: visible }} accessibilityLabel={`${visible ? 'Ocultar' : 'Mostrar'} ${etiqueta}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 5 }}>
          <View style={{ width: 15, height: 15, borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: visible ? T.accent : T.muted, backgroundColor: visible ? T.accent : 'transparent' }}>{visible && <Check size={10} color="#fff" />}</View>
          <Text style={{ color: visible ? T.text : T.muted, fontSize: 10 }}>{etiqueta}</Text>
        </Pressable>
        <Pressable disabled={indice === 0} onPress={() => mover(id, -1)} accessibilityLabel={`Subir ${etiqueta}`} style={{ padding: 5, opacity: indice === 0 ? .35 : 1 }}><ArrowUp size={13} color={T.muted} /></Pressable>
        <Pressable disabled={indice === orden.length - 1} onPress={() => mover(id, 1)} accessibilityLabel={`Bajar ${etiqueta}`} style={{ padding: 5, opacity: indice === orden.length - 1 ? .35 : 1 }}><ArrowDown size={13} color={T.muted} /></Pressable>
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
    <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Meta semanal de estudio</Text>
    <Text style={{ color: T.muted, fontSize: 9 }}>Opcional. Se compara con el tiempo real registrado; usa 0 para desactivarla.</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <TextInput value={horas} onChangeText={setHoras} onBlur={guardar} onSubmitEditing={guardar} keyboardType="decimal-pad" accessibilityLabel="Meta semanal en horas" placeholder="0" placeholderTextColor={T.muted} style={{ width: 90, color: T.text, fontSize: 11, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7 }} />
      <Text style={{ color: T.muted, fontSize: 10 }}>horas por semana</Text>
      <Pressable onPress={() => { setHoras(''); alCambiar(0); }} style={{ marginLeft: 'auto', padding: 7 }}><Text style={{ color: T.accent, fontSize: 9, fontWeight: '700' }}>Desactivar</Text></Pressable>
    </View>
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
        <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Sincronización con GitHub</Text>
        <Text style={{ color: T.orange, fontSize: 8, fontWeight: '800', backgroundColor: T.panel2, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 3 }}>BETA · no probada de extremo a extremo</Text>
      </View>
      <Text style={{ color: T.muted, fontSize: 9, marginTop: 4 }}>
        Respaldo privado en DammerungEthan/study_on · study-on-data/respaldo.json · rama {estado?.branch || 'main'}
      </Text>
      <Text style={{ color: T.muted, fontSize: 9, marginTop: 3 }}>
        Incluye proyectos, calendario, tareas, sesiones, asignaturas y notas. Cada sincronización aceptada crea una versión en el historial del repositorio.
      </Text>
    </View>

    {!estado?.disponible && <Text style={{ color: T.orange, fontSize: 10 }}>
      La conexión con GitHub solo funciona desde Study On para escritorio Linux.
    </Text>}
    {estado?.disponible && !estado.almacenamientoSeguro && <Text style={{ color: T.danger, fontSize: 10 }}>
      Activa GNOME Keyring, KWallet o Secret Service para guardar el token de forma segura.
    </Text>}

    <TextInput
      value={token}
      onChangeText={alCambiarToken}
      secureTextEntry
      placeholder={estado?.conectado ? 'Token guardado de forma segura (vacío)' : 'Pega aquí el token fine-grained'}
      placeholderTextColor={T.muted}
      autoCapitalize="none"
      autoCorrect={false}
      style={{ color: T.text, fontSize: 10, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 9 }}
    />
    <Text style={{ color: T.muted, fontSize: 9 }}>
      Limita el token a este repositorio y al permiso Contents: Read and write. No necesita acceso a otros repositorios ni a Actions. El token no se incluye en el respaldo.
    </Text>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
      <Pressable disabled={!conectarDisponible} onPress={alConectar} style={[C.button, { paddingVertical: 8, opacity: conectarDisponible ? 1 : .55 }]}>
        <Text style={{ color: 'white', fontSize: 10, fontWeight: '700' }}>{estado?.conectado ? 'Actualizar conexión' : 'Conectar GitHub'}</Text>
      </Pressable>
      <Pressable onPress={alCambiarAutomatico} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.panel2 }}>
        <View style={{ width: 14, height: 14, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: automatico ? T.accent : 'transparent', borderWidth: 1, borderColor: automatico ? T.accent : T.muted }}>
          {automatico && <Check size={10} color="white" />}
        </View>
        <Text style={{ color: T.text, fontSize: 9 }}>Sincronizar automáticamente</Text>
      </Pressable>
      <Pressable disabled={sincronizando || !estado?.conectado} onPress={alSubir} style={[C.button, { paddingVertical: 8, backgroundColor: T.panel2, opacity: sincronizando || !estado?.conectado ? .55 : 1 }]}>
        <Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>{sincronizando ? 'Sincronizando…' : 'Subir ahora'}</Text>
      </Pressable>
    </View>

    {estado?.conectado && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      <Pressable onPress={alRestaurar} style={[C.button, { paddingVertical: 7, backgroundColor: T.panel2 }]}>
        <Text style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>Restaurar desde GitHub…</Text>
      </Pressable>
      {conflicto && <Pressable onPress={alReemplazar} style={[C.button, { paddingVertical: 7, backgroundColor: T.danger }]}>
        <Text style={{ color: 'white', fontSize: 9, fontWeight: '700' }}>Reemplazar copia remota…</Text>
      </Pressable>}
      <Pressable onPress={alDesconectar} style={{ paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: T.panel2 }}>
        <Text style={{ color: T.muted, fontSize: 9 }}>Desconectar</Text>
      </Pressable>
    </View>}

    <Text accessibilityLiveRegion="polite" style={{ color: conflicto ? T.orange : T.muted, fontSize: 9 }}>
      {mensaje || (estado?.conectado
        ? `Conectado${estado.ultimaSincronizacion ? ` · último respaldo ${new Date(estado.ultimaSincronizacion).toLocaleString('es')}` : ' · todavía no hay respaldo enviado'}`
        : 'Desconectado · tus datos siguen guardándose localmente')}
    </Text>
  </View>;
}

export function PanelConfiguracion({
  T, C, paletas, tema, tipografia, estiloControles, metaSemanalMinutos = 0, preferenciasMetricas, respaldoRef, alCambiarTema, alCambiarTipografia, alCambiarEstiloControles, alCambiarMetaSemanal, alCambiarPreferenciasMetricas, alExportarRespaldo,
  alImportarRespaldo, github
}) {
  return <View style={{ gap: 12 }}>
    <View style={[C.panel, { padding: 15 }]}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: T.text }}>Apariencia</Text>
      <SelectorTemas T={T} paletas={paletas} tema={tema} alCambiarTema={alCambiarTema} />
      <SelectorPresentacion T={T} titulo="Tipografía" opciones={TIPOGRAFIAS} valor={tipografia} alCambiar={alCambiarTipografia} tipo="tipografia" />
      <SelectorPresentacion T={T} titulo="Bordes y botones" opciones={ESTILOS_CONTROLES} valor={estiloControles} alCambiar={alCambiarEstiloControles} tipo="controles" />
      <PreferenciasMetricas T={T} preferencias={preferenciasMetricas} alCambiar={alCambiarPreferenciasMetricas} />
      <MetaSemanal T={T} metaMinutos={metaSemanalMinutos} alCambiar={alCambiarMetaSemanal} />
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <Pressable onPress={alExportarRespaldo} style={[C.button, { backgroundColor: T.panel2, paddingVertical: 8 }]}>
          <Download size={13} color={T.accent} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Exportar respaldo JSON</Text>
        </Pressable>
        <Pressable onPress={() => respaldoRef.current?.click()} style={[C.button, { backgroundColor: T.panel2, paddingVertical: 8 }]}>
          <Upload size={13} color={T.accent} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>Importar respaldo</Text>
        </Pressable>
        <Text style={{ alignSelf: 'center', color: T.muted, fontSize: 9 }}>Se crean hasta 8 versiones automáticas.</Text>
      </View>
      <input ref={respaldoRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={evento => { alImportarRespaldo(evento.target.files?.[0]); evento.target.value = ''; }} />
    </View>
    <PanelGitHub T={T} C={C} {...github} />
  </View>;
}
