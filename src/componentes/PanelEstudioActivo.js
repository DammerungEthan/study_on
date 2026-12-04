import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { BookOpenCheck, Eye, ListChecks, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react-native';
import { obtenerPreguntasVencidas } from '../datos/repasoEstudio';
import { detectarSeparadorImportacion, LIMITE_ARCHIVO_IMPORTACION_TARJETAS, parsearTextoTabular, previsualizarImportacionTarjetas } from '../datos/importacionTarjetas';

const etiquetas = { otra_vez: 'No la recordé', dificil: 'Difícil', bien: 'Bien', facil: 'Fácil' };

export function PanelEstudioActivo({ T, C, preguntas = [], asignaturas = [], alCrear, alEditar, alEliminar, alCalificar, alImportar, vista = 'completo', modoMigracion = false, ocultarAsignatura = false, onCambiarVista }) {
  const idsAsignaturas = useMemo(() => new Set(asignaturas.map(item => item.id)), [asignaturas]);
  const preguntasValidas = useMemo(() => preguntas.filter(item => idsAsignaturas.has(item.asignaturaId)), [preguntas, idsAsignaturas]);
  const pendientesMigracion = preguntas.filter(item => !idsAsignaturas.has(item.asignaturaId));
  const vencidas = useMemo(() => obtenerPreguntasVencidas(preguntasValidas), [preguntasValidas]);
  const [repasando, setRepasando] = useState(false);
  const [indice, setIndice] = useState(0);
  const [colaRepasoIds, setColaRepasoIds] = useState([]);
  const [calificando, setCalificando] = useState(false);
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [asignaturaId, setAsignaturaId] = useState(asignaturas[0]?.id || '');
  const [notaId, setNotaId] = useState('');
  const [tema, setTema] = useState('');
  const [pregunta, setPregunta] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [error, setError] = useState('');
  const [bibliotecaAbierta, setBibliotecaAbierta] = useState(modoMigracion || vista === 'explorar');
  const [editandoId, setEditandoId] = useState(null);
  const [confirmarBorradoId, setConfirmarBorradoId] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [soloPendientesMigracion, setSoloPendientesMigracion] = useState(modoMigracion);
  const inputImportacionRef = useRef(null);
  const [archivoImportacion, setArchivoImportacion] = useState(null);
  const [separadorImportacion, setSeparadorImportacion] = useState(',');
  const [separadorPersonalizado, setSeparadorPersonalizado] = useState('|');
  const [encabezadoImportacion, setEncabezadoImportacion] = useState(false);
  const [columnaPregunta, setColumnaPregunta] = useState('0');
  const [columnaRespuesta, setColumnaRespuesta] = useState('1');
  const [columnaTema, setColumnaTema] = useState('');
  const [columnaNota, setColumnaNota] = useState('');
  const [politicaDuplicados, setPoliticaDuplicados] = useState('ignorar');
  const [errorImportacion, setErrorImportacion] = useState('');
  const [mensajeImportacion, setMensajeImportacion] = useState('');
  const [importando, setImportando] = useState(false);
  useEffect(() => {
    if (asignaturas.length === 1) setAsignaturaId(asignaturas[0].id);
  }, [asignaturas[0]?.id]);
  const actual = repasando ? preguntasValidas.find(item => item.id === colaRepasoIds[indice]) : null;
  const notas = useMemo(() => (asignaturas.find(item => item.id === asignaturaId)?.notas || []).filter(nota => nota && nota.id), [asignaturas, asignaturaId]);
  const separadorActual = separadorImportacion === 'otro' ? separadorPersonalizado : separadorImportacion;
  const datosImportacion = useMemo(() => {
    if (!archivoImportacion) return { filas: [], error: '' };
    try { return { filas: parsearTextoTabular(archivoImportacion.contenido, separadorActual), error: '' }; }
    catch (e) { return { filas: [], error: e.message || 'No se pudo leer el archivo.' }; }
  }, [archivoImportacion, separadorActual]);
  const cantidadColumnasImportacion = useMemo(() => Math.max(0, ...datosImportacion.filas.map(fila => fila.length)), [datosImportacion.filas]);
  const opcionesColumnas = Array.from({ length: cantidadColumnasImportacion }, (_, indice) => ({
    id: String(indice),
    nombre: encabezadoImportacion && datosImportacion.filas[0]?.[indice]?.trim()
      ? datosImportacion.filas[0][indice].trim().slice(0, 50)
      : 'Columna ' + (indice + 1)
  }));
  const planImportacion = useMemo(() => {
    if (!archivoImportacion || datosImportacion.error || !asignaturas[0]) return null;
    try {
      return previsualizarImportacionTarjetas({
        filas: datosImportacion.filas, encabezado: encabezadoImportacion,
        columnas: { pregunta: columnaPregunta, respuesta: columnaRespuesta, tema: columnaTema, nota: columnaNota },
        asignatura: asignaturas[0], notas: asignaturas[0].notas || [],
        preguntasExistentes: preguntasValidas, politica: politicaDuplicados
      });
    } catch (e) { return { error: e.message || 'No se pudo preparar la vista previa.' }; }
  }, [archivoImportacion, datosImportacion, encabezadoImportacion, columnaPregunta, columnaRespuesta, columnaTema, columnaNota, asignaturas, preguntasValidas, politicaDuplicados]);
  const totalIntentos = preguntas.reduce((total, item) => total + (Number(item.intentos) || 0), 0);
  const respuestasRecordadas = preguntas.reduce((total, item) => total + (Number(item.correctas) || 0), 0);
  const porcentajePositivo = totalIntentos ? Math.round(respuestasRecordadas / totalIntentos * 100) : null;
  const preguntasVisibles = useMemo(() => {
    const texto = filtro.trim().toLocaleLowerCase();
    const origen = soloPendientesMigracion || modoMigracion ? pendientesMigracion : preguntasValidas;
    return [...origen].filter(item => !texto || `${item.pregunta} ${item.tema} ${item.asignaturaNombre}`.toLocaleLowerCase().includes(texto))
      .sort((a, b) => (Number(b.creadaEn) || 0) - (Number(a.creadaEn) || 0)).slice(0, 50);
  }, [preguntasValidas, pendientesMigracion, soloPendientesMigracion, modoMigracion, filtro]);
  const boton = (texto, accion, color = T.accent) => <Pressable key={texto} onPress={accion} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: color + '20', borderWidth: 1, borderColor: color }}><Text style={{ color, fontSize: 9, fontWeight: '800', textAlign: 'center' }}>{texto}</Text></Pressable>;
  const campo = (valor, cambiar, etiqueta, multiline = false, maxLength = 200) => <TextInput value={valor} onChangeText={cambiar} placeholder={etiqueta} placeholderTextColor={T.muted} accessibilityLabel={etiqueta} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} maxLength={maxLength} style={[C.input, { minHeight: multiline ? 66 : 36, paddingHorizontal: 10, paddingVertical: 8, fontSize: 10, ...(multiline ? { minWidth: 0 } : {}) }]} />;
  const guardar = async () => {
    setError('');
    try {
      const asignatura = asignaturas.find(item => item.id === asignaturaId) || null;
      const nota = notas.find(item => item.id === notaId) || null;
      const valores = { asignatura, nota, tema, pregunta, respuesta };
      if (editandoId) await alEditar(editandoId, valores);
      else await alCrear(valores);
      setTema(''); setPregunta(''); setRespuesta(''); setNotaId(''); setEditandoId(null);
      if (modoMigracion) onCambiarVista?.('explorar');
    } catch (e) { setError(e.message || 'No se pudo guardar la pregunta.'); }
  };
  const editar = item => {
    setEditandoId(item.id); setAsignaturaId(item.asignaturaId || ''); setNotaId(item.notaId || '');
    setTema(item.tema || ''); setPregunta(item.pregunta); setRespuesta(item.respuesta);
    setError(''); setBibliotecaAbierta(false); onCambiarVista?.('crear');
  };
  const calificar = async resultado => {
    if (!actual) return;
    setCalificando(true);
    try {
      await alCalificar(actual.id, resultado);
      const restantes = colaRepasoIds.filter(idActual => idActual !== actual.id);
      setColaRepasoIds(restantes);
      setMostrarRespuesta(false);
      setIndice(0);
      if (!restantes.length) setRepasando(false);
    } catch (e) { setError(e.message || 'No se pudo guardar la calificación.'); }
    finally { setCalificando(false); }
  };
  const elegirArchivoImportacion = async archivo => {
    setErrorImportacion(''); setMensajeImportacion('');
    if (!archivo) return;
    if (!/\.(csv|txt)$/i.test(archivo.name || '')) { setErrorImportacion('Selecciona un archivo .csv o .txt.'); return; }
    if (archivo.size > LIMITE_ARCHIVO_IMPORTACION_TARJETAS) {
      setArchivoImportacion(null); setErrorImportacion('El archivo supera el límite de 2 MB.'); return;
    }
    try {
      const bytes = await archivo.arrayBuffer();
      const contenido = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      const deteccion = detectarSeparadorImportacion(contenido);
      const primerasFilas = parsearTextoTabular(contenido, deteccion.separador).slice(0, 1);
      const encabezados = (primerasFilas[0] || []).map(valor => valor.normalize('NFKC').trim().toLocaleLowerCase());
      const encabezadoDetectado = encabezados.some(valor => ['pregunta', 'question', 'front', 'respuesta', 'answer', 'back'].includes(valor));
      const indiceP = encabezados.findIndex(valor => ['pregunta', 'question', 'front'].includes(valor));
      const indiceR = encabezados.findIndex(valor => ['respuesta', 'answer', 'back'].includes(valor));
      const indiceT = encabezados.findIndex(valor => ['tema', 'topic'].includes(valor));
      const indiceN = encabezados.findIndex(valor => ['nota', 'note'].includes(valor));
      setArchivoImportacion({ nombre: archivo.name, contenido, ambiguo: deteccion.ambiguo });
      setSeparadorImportacion(deteccion.separador);
      setEncabezadoImportacion(encabezadoDetectado);
      setColumnaPregunta(String(indiceP >= 0 ? indiceP : 0));
      setColumnaRespuesta(String(indiceR >= 0 ? indiceR : 1));
      setColumnaTema(indiceT >= 0 ? String(indiceT) : '');
      setColumnaNota(indiceN >= 0 ? String(indiceN) : '');
    } catch (e) {
      setArchivoImportacion(null); setErrorImportacion(e.message || 'No se pudo leer el archivo.');
    } finally {
      if (inputImportacionRef.current) inputImportacionRef.current.value = '';
    }
  };
  const cancelarImportacion = () => { setArchivoImportacion(null); setErrorImportacion(''); setMensajeImportacion(''); };
  const aplicarImportacion = async () => {
    if (!planImportacion?.operaciones?.length || typeof alImportar !== 'function') return;
    setImportando(true); setErrorImportacion(''); setMensajeImportacion('');
    try {
      await alImportar(asignaturas[0].id, planImportacion.operaciones);
      const conteo = planImportacion.conteo;
      setMensajeImportacion('Importadas: ' + conteo.crear + ' nuevas, ' + conteo.actualizar + ' actualizadas, ' + conteo.ignorar + ' ignoradas; ' + conteo.errores + ' filas con error.');
      setArchivoImportacion(null);
      if (inputImportacionRef.current) inputImportacionRef.current.value = '';
    } catch (e) { setErrorImportacion(e.message || 'No se pudo guardar la importación.'); }
    finally { setImportando(false); }
  };
  const selectorColumna = (valor, cambiar, etiqueta, opcional = false) => <select aria-label={etiqueta} value={valor} onChange={evento => cambiar(evento.target.value)} style={{ minHeight: 32, padding: 6, borderRadius: 8, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 9 }}>
    {opcional && <option value="">No importar</option>}
    {opcionesColumnas.map(opcion => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
  </select>;
  return <View style={[C.panel, { padding: 12, gap: 10 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><BookOpenCheck size={16} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Estudio activo</Text><Text style={{ color: T.muted, fontSize: 9, marginTop: 2 }}>Recuerda primero; consulta la respuesta después.</Text></View><View style={[C.subtle, { paddingHorizontal: 8, paddingVertical: 5 }]}><Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{vencidas.length} para repasar</Text></View></View>
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[[preguntasValidas.length, 'preguntas'], [totalIntentos, 'intentos'], [porcentajePositivo === null ? '—' : `${porcentajePositivo}%`, 'autoevaluación positiva']].map(([valor, titulo]) => <View key={titulo} style={[C.subtle, { flex: 1, minWidth: 0, padding: 7 }]}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{valor}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 8 }}>{titulo}</Text></View>)}
    </View>
    {pendientesMigracion.length > 0 && !modoMigracion && <View style={[C.subtle, { padding: 9, gap: 5 }]}><Text style={{ color: T.orange || T.accent, fontSize: 9, fontWeight: '800' }}>{pendientesMigracion.length} {pendientesMigracion.length === 1 ? 'pregunta necesita' : 'preguntas necesitan'} asignatura</Text><Text style={{ color: T.muted, fontSize: 8 }}>No se borraron ni vincularon automáticamente. Asígnales una materia desde el banco para volver a incluirlas en el repaso.</Text><Pressable onPress={() => { setSoloPendientesMigracion(true); setBibliotecaAbierta(true); onCambiarVista?.('explorar'); }} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.accent, fontSize: 8, fontWeight: '800' }}>Asignar materias</Text></Pressable></View>}
    {['completo', 'repasar'].includes(vista) && (repasando && actual ? <View style={[C.subtle, { padding: 11, gap: 9 }]}>
      <Text style={{ color: T.muted, fontSize: 8 }}>{actual.asignaturaNombre || 'Sin asignatura'}{actual.tema ? ` · ${actual.tema}` : ''} · {indice + 1}/{colaRepasoIds.length}</Text>
      <Text selectable style={{ color: T.text, fontSize: 12, lineHeight: 19, fontWeight: '700' }}>{actual.pregunta}</Text>
      {mostrarRespuesta && <View style={{ borderTopWidth: 1, borderColor: T.line, paddingTop: 8 }}><Text selectable style={{ color: T.text, fontSize: 11, lineHeight: 17 }}>{actual.respuesta}</Text></View>}
      {!mostrarRespuesta ? <Pressable onPress={() => setMostrarRespuesta(true)} accessibilityRole="button" style={{ minHeight: 35, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, borderRadius: 9 }}><Eye size={14} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Mostrar respuesta</Text></Pressable>
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Object.entries(etiquetas).map(([clave, etiqueta]) => <Pressable key={clave} onPress={() => calificar(clave)} disabled={calificando} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: (clave === 'otra_vez' ? T.danger : clave === 'facil' ? T.accent2 : T.accent) + '20', borderWidth: 1, borderColor: clave === 'otra_vez' ? T.danger : clave === 'facil' ? T.accent2 : T.accent, opacity: calificando ? 0.5 : 1 }}><Text style={{ color: clave === 'otra_vez' ? T.danger : clave === 'facil' ? T.accent2 : T.accent, fontSize: 9, fontWeight: '800', textAlign: 'center' }}>{etiqueta}</Text></Pressable>)}</View>}
    </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Pressable onPress={() => { setIndice(0); setColaRepasoIds(vencidas.map(item => item.id)); setMostrarRespuesta(false); setRepasando(vencidas.length > 0); }} disabled={!vencidas.length} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 9, backgroundColor: vencidas.length ? T.accent : T.panel2, opacity: vencidas.length ? 1 : 0.6 }}><RotateCcw size={13} color="#fff" /><Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>Empezar repaso</Text></Pressable>
      {!vencidas.length && <Text style={{ flex: 1, color: T.muted, fontSize: 9 }}>No hay preguntas vencidas. Añade algunas para empezar.</Text>}
    </View>)}
    {['completo', 'crear'].includes(vista) && <>
    <View style={{ height: 1, backgroundColor: T.line }} />
    <Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{editandoId ? 'Editar pregunta de repaso' : 'Crear pregunta de repaso'}</Text>
    {!ocultarAsignatura && (asignaturas.length > 0 ? <select aria-label="Asignatura de la pregunta" value={asignaturaId} onChange={e => { setAsignaturaId(e.target.value); setNotaId(''); }} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Selecciona una asignatura</option>{asignaturas.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select> : <Text style={{ color: T.muted, fontSize: 9 }}>Crea una asignatura antes de guardar preguntas de estudio.</Text>)}
    {notas.length > 0 && <select aria-label="Nota relacionada" value={notaId} onChange={e => setNotaId(e.target.value)} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Sin nota relacionada</option>{notas.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}</select>}
    {campo(tema, setTema, 'Tema (opcional)')}{campo(pregunta, setPregunta, 'Pregunta o concepto que debes recordar', true, 10000)}{campo(respuesta, setRespuesta, 'Respuesta o explicación', true, 20000)}
    {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', gap: 6 }}><Pressable onPress={guardar} disabled={!asignaturas.length} accessibilityRole="button" style={{ flex: 1, minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 9, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, opacity: asignaturas.length ? 1 : 0.5 }}>{editandoId ? <Save size={13} color={T.accent} /> : <Plus size={13} color={T.accent} />}<Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{editandoId ? 'Guardar cambios' : 'Guardar pregunta'}</Text></Pressable>{editandoId && <Pressable onPress={() => { setEditandoId(null); setTema(''); setPregunta(''); setRespuesta(''); setNotaId(''); setError(''); setSoloPendientesMigracion(false); }} accessibilityRole="button" accessibilityLabel="Cancelar edición" style={{ minWidth: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><X size={14} color={T.muted} /></Pressable>}</View>
    </>}
    {['completo', 'explorar'].includes(vista) && <>
    {vista === 'completo' && <Pressable onPress={() => { setBibliotecaAbierta(abierta => !abierta); if (bibliotecaAbierta) setSoloPendientesMigracion(false); }} accessibilityRole="button" accessibilityState={{ expanded: bibliotecaAbierta }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, borderRadius: 8, backgroundColor: T.panel2 }}><ListChecks size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 9, fontWeight: '800' }}>{bibliotecaAbierta ? 'Ocultar banco de preguntas' : `Gestionar preguntas (${preguntasValidas.length})`}</Text></Pressable>}
    {(bibliotecaAbierta || vista === 'explorar') && <View style={{ gap: 9 }}>
      {!modoMigracion && asignaturas.length === 1 && <View style={[C.subtle, { padding: 9, gap: 7 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text style={{ flex: 1, color: T.text, fontSize: 10, fontWeight: '800' }}>Importar tarjetas CSV/TXT</Text><Pressable onPress={() => inputImportacionRef.current?.click()} accessibilityRole="button" style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 8, fontWeight: '800' }}>Elegir archivo</Text></Pressable></View>
        <Text style={{ color: T.muted, fontSize: 8 }}>UTF-8 · hasta 2 MB y 5.000 filas · pregunta y respuesta obligatorias · el archivo no cambia el resto de tus datos.</Text>
        <input ref={inputImportacionRef} type="file" accept=".csv,.txt,text/csv,text/plain" style={{ display: 'none' }} onChange={evento => elegirArchivoImportacion(evento.target.files?.[0])} />
        {errorImportacion ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{errorImportacion}</Text> : null}
        {mensajeImportacion ? <Text accessibilityLiveRegion="polite" style={{ color: T.accent2, fontSize: 9 }}>{mensajeImportacion}</Text> : null}
        {archivoImportacion && <View style={{ gap: 7, paddingTop: 5 }}>
          <Text style={{ color: T.muted, fontSize: 8 }}>Archivo: {archivoImportacion.nombre}</Text>
          {archivoImportacion.ambiguo && <Text style={{ color: T.orange || T.accent, fontSize: 8 }}>No se pudo detectar un separador único; revisa o elige uno manualmente.</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: T.text, fontSize: 8 }}>Separador</Text><select aria-label="Separador del archivo" value={separadorImportacion} onChange={e => setSeparadorImportacion(e.target.value)} style={{ minHeight: 30, borderRadius: 7, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 9 }}><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulación</option><option value="|">Barra vertical</option><option value="otro">Otro</option></select>
            {separadorImportacion === 'otro' && <TextInput value={separadorPersonalizado} onChangeText={setSeparadorPersonalizado} maxLength={1} accessibilityLabel="Separador personalizado" style={[C.input, { width: 42, minHeight: 30, padding: 5, fontSize: 10 }]} />}
            <Pressable onPress={() => setEncabezadoImportacion(valor => !valor)} accessibilityRole="checkbox" accessibilityState={{ checked: encabezadoImportacion }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 5 }}><View style={{ width: 13, height: 13, borderRadius: 3, borderWidth: 1, borderColor: encabezadoImportacion ? T.accent : T.muted, backgroundColor: encabezadoImportacion ? T.accent : 'transparent' }} /> <Text style={{ color: T.text, fontSize: 8 }}>Primera fila son encabezados</Text></Pressable>
          </View>
          {datosImportacion.error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{datosImportacion.error}</Text> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <Text style={{ color: T.muted, fontSize: 8 }}>Pregunta</Text>{selectorColumna(columnaPregunta, setColumnaPregunta, 'Columna de pregunta')}<Text style={{ color: T.muted, fontSize: 8 }}>Respuesta</Text>{selectorColumna(columnaRespuesta, setColumnaRespuesta, 'Columna de respuesta')}<Text style={{ color: T.muted, fontSize: 8 }}>Tema</Text>{selectorColumna(columnaTema, setColumnaTema, 'Columna de tema', true)}<Text style={{ color: T.muted, fontSize: 8 }}>Nota</Text>{selectorColumna(columnaNota, setColumnaNota, 'Columna de nota', true)}
          </View>}
          {!datosImportacion.error && <><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}><Text style={{ color: T.muted, fontSize: 8 }}>Si hay duplicados:</Text><select aria-label="Política de duplicados" value={politicaDuplicados} onChange={e => setPoliticaDuplicados(e.target.value)} style={{ minHeight: 30, borderRadius: 7, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 9 }}><option value="ignorar">Ignorar repetidas</option><option value="actualizar">Actualizar contenido, conservar progreso</option><option value="nueva">Importar como tarjeta nueva</option></select></View>
          {planImportacion?.error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 9 }}>{planImportacion.error}</Text> : planImportacion && <><Text style={{ color: T.text, fontSize: 9, fontWeight: '800' }}>Vista previa: {planImportacion.conteo.crear} nuevas · {planImportacion.conteo.actualizar} actualizarán · {planImportacion.conteo.ignorar} ignoradas · {planImportacion.conteo.errores} con error</Text>{planImportacion.muestra.map(fila => <View key={fila.numeroFila} style={{ padding: 6, borderRadius: 6, backgroundColor: T.panel2 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 8 }}>Fila {fila.numeroFila}: {fila.pregunta || '—'} → {fila.respuesta || '—'}</Text>{fila.duplicado && <Text style={{ color: T.orange || T.accent, fontSize: 8 }}>Duplicado: {fila.accionDuplicado}.</Text>}{fila.problema && <Text style={{ color: T.danger, fontSize: 8 }}>{fila.problema} Se omitirá.</Text>}</View>)}{planImportacion.errores.slice(0, 20).map(fila => <Text key={'error-' + fila.numeroFila} style={{ color: T.danger, fontSize: 8 }}>Fila {fila.numeroFila}: {fila.problema} Se omitirá.</Text>)}{planImportacion.errores.length > 20 && <Text style={{ color: T.muted, fontSize: 8 }}>Se muestran 20 de {planImportacion.errores.length} filas con error; todas se omiten.</Text>}</>}
          <View style={{ flexDirection: 'row', gap: 6 }}><Pressable disabled={!planImportacion?.operaciones?.length || importando} onPress={aplicarImportacion} accessibilityRole="button" style={{ minHeight: 31, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: T.accent, opacity: !planImportacion?.operaciones?.length || importando ? .5 : 1 }}><Text style={{ color: '#fff', fontSize: 8, fontWeight: '800' }}>{importando ? 'Importando…' : 'Confirmar importación'}</Text></Pressable><Pressable disabled={importando} onPress={cancelarImportacion} accessibilityRole="button" style={{ paddingHorizontal: 9, justifyContent: 'center', borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 8 }}>Cancelar</Text></Pressable></View></>}
        </View>}
      </View>}
      {soloPendientesMigracion && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.orange || T.accent, fontSize: 8, fontWeight: '800' }}>Pendientes de asignar ({pendientesMigracion.length})</Text><Pressable onPress={() => setSoloPendientesMigracion(false)} accessibilityRole="button"><Text style={{ color: T.accent, fontSize: 8 }}>Ver todas</Text></Pressable></View>}
      {campo(filtro, setFiltro, 'Buscar pregunta, tema o asignatura')}
      {preguntasVisibles.map(item => <View key={item.id} style={[C.subtle, { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 8 }]}><View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 9, fontWeight: '700' }}>{item.pregunta}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 8 }}>{item.asignaturaNombre || 'Sin asignatura'}{item.tema ? ` · ${item.tema}` : ''} · {item.intentos || 0} intentos · vence {item.proximaRevision}</Text></View><Pressable onPress={() => editar(item)} accessibilityRole="button" accessibilityLabel="Editar pregunta" style={{ padding: 6 }}><Pencil size={13} color={T.accent} /></Pressable><Pressable onPress={() => confirmarBorradoId === item.id ? (alEliminar(item.id), setConfirmarBorradoId(null)) : setConfirmarBorradoId(item.id)} accessibilityRole="button" accessibilityLabel={confirmarBorradoId === item.id ? 'Confirmar eliminación' : 'Eliminar pregunta'} style={{ padding: 6 }}><Trash2 size={13} color={confirmarBorradoId === item.id ? T.danger : T.muted} /></Pressable>{confirmarBorradoId === item.id && <Text style={{ position: 'absolute', right: 4, bottom: -15, color: T.danger, fontSize: 7 }}>Pulsa borrar de nuevo</Text>}</View>)}
      {!preguntasVisibles.length && <Text style={{ color: T.muted, fontSize: 9 }}>{modoMigracion ? 'No quedan tarjetas por asignar.' : 'No hay coincidencias.'}</Text>}
      {preguntasVisibles.length === 50 && preguntas.length > 50 && <Text style={{ color: T.muted, fontSize: 8 }}>Se muestran hasta 50 resultados; usa la búsqueda para localizar los demás.</Text>}
      <Text style={{ color: T.muted, fontSize: 8 }}>La autoevaluación resume tus respuestas marcadas como recordadas; no es una medición objetiva del dominio.</Text>
    </View>}
    </>}
  </View>;
}
