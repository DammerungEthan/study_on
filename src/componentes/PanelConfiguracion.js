// Ajustes persistentes de colores, respaldos locales y sincronización remota.
import React from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Check, Columns2, Download, LayoutDashboard, Rows3, Upload } from 'lucide-react-native';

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

const DISTRIBUCIONES = [
  { id: 'clasica', nombre: 'Clásica', descripcion: 'Timeline amplio y panel lateral', Icono: Columns2, preview: ['62%', '38%'] },
  { id: 'agenda', nombre: 'Agenda', descripcion: 'Timeline arriba y tres columnas', Icono: Rows3, preview: ['100%', '32%', '32%', '32%'] },
  { id: 'enfoque', nombre: 'Enfoque', descripcion: 'Temporizador junto a tareas', Icono: LayoutDashboard, preview: ['40%', '60%'] }
];

function SelectorDistribucion({ T, distribucion, alCambiarDistribucion }) {
  return <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderColor: T.line, gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><LayoutDashboard size={14} color={T.accent} /><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Distribución del tablero</Text></View>
    <Text style={{ color: T.muted, fontSize: 9 }}>Elige cómo organizar los bloques principales de estudio.</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {DISTRIBUCIONES.map(opcion => {
        const activa = distribucion === opcion.id;
        return <Pressable key={opcion.id} onPress={() => alCambiarDistribucion(opcion.id)} accessibilityRole="button" accessibilityLabel={`Usar distribución ${opcion.nombre}`} style={{ width: 184, maxWidth: '100%', padding: 10, borderRadius: 12, borderWidth: activa ? 2 : 1, borderColor: activa ? T.accent : T.line, backgroundColor: activa ? T.accent + '12' : T.panel2, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><opcion.Icono size={13} color={activa ? T.accent : T.muted} /><Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{opcion.nombre}</Text></View>{activa && <Check size={13} color={T.accent} />}</View>
          <View style={{ height: 34, flexDirection: opcion.id === 'agenda' ? 'column' : 'row', gap: 3 }}>
            {opcion.preview.map((ancho, indice) => <View key={`${ancho}-${indice}`} style={{ width: opcion.id === 'agenda' ? '100%' : ancho, height: opcion.id === 'agenda' ? (indice === 0 ? 11 : 6) : '100%', borderRadius: 3, backgroundColor: indice === 0 ? T.accent + '70' : T.line }} />)}
          </View>
          <Text style={{ color: T.muted, fontSize: 9 }}>{opcion.descripcion}</Text>
        </Pressable>;
      })}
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
      <Text style={{ color: T.text, fontSize: 13, fontWeight: '800' }}>Sincronización con GitHub</Text>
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
  T, C, paletas, tema, distribucion, respaldoRef, alCambiarTema, alCambiarDistribucion, alExportarRespaldo,
  alImportarRespaldo, github
}) {
  return <View style={{ gap: 12 }}>
    <View style={[C.panel, { padding: 15 }]}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: T.text }}>Apariencia</Text>
      <SelectorTemas T={T} paletas={paletas} tema={tema} alCambiarTema={alCambiarTema} />
      <SelectorDistribucion T={T} distribucion={distribucion || 'clasica'} alCambiarDistribucion={alCambiarDistribucion} />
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
