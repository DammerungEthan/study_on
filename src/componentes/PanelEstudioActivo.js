import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import { Activity, BookOpenCheck, Eye, ImagePlus, Layers3, ListChecks, Pencil, Plus, RotateCcw, Save, Tags, Trash2, X, Sigma } from 'lucide-react-native';
import { resumirMazoEstudio } from '../datos/repasoEstudio';
import { fechaKey } from '../datos/constantes';
import { detectarSeparadorImportacion, LIMITE_ARCHIVO_IMPORTACION_TARJETAS, parsearTextoTabular, previsualizarImportacionTarjetas } from '../datos/importacionTarjetas';
import { DialogoFormula } from './DialogoFormula';
import { renderizarContenidoTarjeta } from '../datos/formulasTarjetas';
import katex from 'katex';
import { MAX_BYTES_IMAGEN_TARJETA, MAX_IMAGENES_POR_LADO_TARJETA, validarImagenesTarjeta } from '../datos/mediosTarjetas';

const etiquetas = { otra_vez: 'No la recordé', dificil: 'Difícil', bien: 'Bien', facil: 'Fácil' };
const tiposEjercicio = { recordar: 'Recordar', explicar: 'Explicar', comparar: 'Comparar', resolver: 'Resolver', aplicar: 'Aplicar' };
const modosCategoria = { tema: { etiqueta: 'Temas', Icono: Tags }, tipo: { etiqueta: 'Tipo de práctica', Icono: Layers3 }, estado: { etiqueta: 'Repaso', Icono: Activity } };

export function PanelEstudioActivo({ T, C, preguntas = [], asignaturas = [], alCrear, alEditar, alEliminar, alCalificar, alImportar, vista = 'completo', modoMigracion = false, ocultarAsignatura = false, onCambiarVista }) {
  const idsAsignaturas = useMemo(() => new Set(asignaturas.map(item => item.id)), [asignaturas]);
  const preguntasValidas = useMemo(() => preguntas.filter(item => idsAsignaturas.has(item.asignaturaId)), [preguntas, idsAsignaturas]);
  const pendientesMigracion = preguntas.filter(item => !idsAsignaturas.has(item.asignaturaId));
  const resumenMazo = useMemo(() => resumirMazoEstudio(preguntasValidas, asignaturas[0]?.id), [preguntasValidas, asignaturas]);
  const vencidas = resumenMazo.vencidas;
  const [repasando, setRepasando] = useState(false);
  const [indice, setIndice] = useState(0);
  const [colaRepasoIds, setColaRepasoIds] = useState([]);
  const [calificando, setCalificando] = useState(false);
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [mostrarPista, setMostrarPista] = useState(false);
  const [asignaturaId, setAsignaturaId] = useState(asignaturas[0]?.id || '');
  const [notaId, setNotaId] = useState('');
  const [tema, setTema] = useState('');
  const [pista, setPista] = useState('');
  const [tipoEjercicio, setTipoEjercicio] = useState('recordar');
  const [pregunta, setPregunta] = useState('');
  const [respuesta, setRespuesta] = useState('');
  const [imagenesPregunta, setImagenesPregunta] = useState([]);
  const [imagenesRespuesta, setImagenesRespuesta] = useState([]);
  const [oclusionesPregunta, setOclusionesPregunta] = useState([]);
  const [editorFormula, setEditorFormula] = useState({ visible: false, lado: 'pregunta', valor: '' });
  const [errorImagen, setErrorImagen] = useState('');
  const [error, setError] = useState('');
  const [bibliotecaAbierta, setBibliotecaAbierta] = useState(modoMigracion || vista === 'explorar');
  const [editandoId, setEditandoId] = useState(null);
  const [confirmarBorradoId, setConfirmarBorradoId] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [modoCategoria, setModoCategoria] = useState('tema');
  const [categoriaActiva, setCategoriaActiva] = useState('todas');
  const [limiteResultados, setLimiteResultados] = useState(50);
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
  const [columnaPista, setColumnaPista] = useState('');
  const [columnaTipoEjercicio, setColumnaTipoEjercicio] = useState('');
  const [politicaDuplicados, setPoliticaDuplicados] = useState('ignorar');
  const [errorImportacion, setErrorImportacion] = useState('');
  const [mensajeImportacion, setMensajeImportacion] = useState('');
  const [importando, setImportando] = useState(false);
  const [importandoApkg, setImportandoApkg] = useState(false);
  const [previsualizacionApkg, setPrevisualizacionApkg] = useState(null);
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
        columnas: { pregunta: columnaPregunta, respuesta: columnaRespuesta, tema: columnaTema, nota: columnaNota, pista: columnaPista, tipoEjercicio: columnaTipoEjercicio },
        asignatura: asignaturas[0], notas: asignaturas[0].notas || [],
        preguntasExistentes: preguntasValidas, politica: politicaDuplicados
      });
    } catch (e) { return { error: e.message || 'No se pudo preparar la vista previa.' }; }
  }, [archivoImportacion, datosImportacion, encabezadoImportacion, columnaPregunta, columnaRespuesta, columnaTema, columnaNota, columnaPista, columnaTipoEjercicio, asignaturas, preguntasValidas, politicaDuplicados]);
  const totalIntentos = preguntas.reduce((total, item) => total + (Number(item.intentos) || 0), 0);
  const respuestasRecordadas = preguntas.reduce((total, item) => total + (Number(item.correctas) || 0), 0);
  const porcentajePositivo = totalIntentos ? Math.round(respuestasRecordadas / totalIntentos * 100) : null;
  const preguntasCoincidentes = useMemo(() => {
    const texto = filtro.trim().toLocaleLowerCase();
    const origen = soloPendientesMigracion || modoMigracion ? pendientesMigracion : preguntasValidas;
    return [...origen].filter(item => !texto || `${item.pregunta} ${item.respuesta} ${item.tema} ${item.pista} ${item.tipoEjercicio} ${item.asignaturaNombre}`.toLocaleLowerCase().includes(texto));
  }, [preguntasValidas, pendientesMigracion, soloPendientesMigracion, modoMigracion, filtro]);
  const categorias = useMemo(() => {
    const conteos = new Map();
    const hoy = fechaKey(new Date());
    for (const item of preguntasCoincidentes) {
      const clave = modoCategoria === 'tema' ? item.tema?.trim() || 'Sin tema'
        : modoCategoria === 'tipo' ? tiposEjercicio[item.tipoEjercicio] || 'Recordar'
          : !item.intentos ? 'Nuevas' : item.proximaRevision <= hoy ? 'Vencidas' : 'Programadas';
      conteos.set(clave, (conteos.get(clave) || 0) + 1);
    }
    const orden = modoCategoria === 'estado' ? ['Vencidas', 'Nuevas', 'Programadas']
      : modoCategoria === 'tipo' ? Object.values(tiposEjercicio)
        : [...conteos.keys()].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));
    return orden.filter(clave => conteos.has(clave)).map(clave => ({ clave, cantidad: conteos.get(clave) }));
  }, [preguntasCoincidentes, modoCategoria]);
  const preguntasDeCategoria = useMemo(() => {
    if (categoriaActiva === 'todas') return preguntasCoincidentes;
    const hoy = fechaKey(new Date());
    return preguntasCoincidentes.filter(item => {
      const clave = modoCategoria === 'tema' ? item.tema?.trim() || 'Sin tema'
        : modoCategoria === 'tipo' ? tiposEjercicio[item.tipoEjercicio] || 'Recordar'
          : !item.intentos ? 'Nuevas' : item.proximaRevision <= hoy ? 'Vencidas' : 'Programadas';
      return clave === categoriaActiva;
    });
  }, [preguntasCoincidentes, categoriaActiva, modoCategoria]);
  const preguntasOrdenadas = useMemo(() => [...preguntasDeCategoria]
    .sort((a, b) => (Number(b.creadaEn) || 0) - (Number(a.creadaEn) || 0)), [preguntasDeCategoria]);
  const preguntasVisibles = preguntasOrdenadas.slice(0, limiteResultados);
  useEffect(() => { setLimiteResultados(50); }, [filtro, modoCategoria, categoriaActiva]);
  const boton = (texto, accion, color = T.accent) => <Pressable key={texto} onPress={accion} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: color + '20', borderWidth: 1, borderColor: color }}><Text style={{ color, fontSize: 10, fontWeight: '800', textAlign: 'center' }}>{texto}</Text></Pressable>;
  const campo = (valor, cambiar, etiqueta, multiline = false, maxLength = 200) => <TextInput value={valor} onChangeText={cambiar} placeholder={etiqueta} placeholderTextColor={T.muted} accessibilityLabel={etiqueta} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} maxLength={maxLength} style={[C.input, { minHeight: multiline ? 66 : 36, paddingHorizontal: 10, paddingVertical: 8, fontSize: 10, ...(multiline ? { minWidth: 0 } : {}) }]} />;
  const guardar = async () => {
    setError('');
    try {
      const asignatura = asignaturas.find(item => item.id === asignaturaId) || null;
      const nota = notas.find(item => item.id === notaId) || null;
      const valores = { asignatura, nota, tema, pista, tipoEjercicio, pregunta, respuesta, imagenesPregunta, imagenesRespuesta, oclusionesPregunta };
      if (editandoId) await alEditar(editandoId, valores);
      else await alCrear(valores);
      setTema(''); setPista(''); setTipoEjercicio('recordar'); setPregunta(''); setRespuesta(''); setImagenesPregunta([]); setImagenesRespuesta([]); setNotaId(''); setEditandoId(null);
      if (modoMigracion) onCambiarVista?.('explorar');
    } catch { setError('No se guardó la pregunta. Revisa que tenga asignatura, pregunta y respuesta, y vuelve a intentarlo. Tu borrador sigue disponible.'); }
  };
  const editar = item => {
    setEditandoId(item.id); setAsignaturaId(item.asignaturaId || ''); setNotaId(item.notaId || '');
    setTema(item.tema || ''); setPista(item.pista || ''); setTipoEjercicio(item.tipoEjercicio || 'recordar'); setPregunta(item.pregunta); setRespuesta(item.respuesta); setImagenesPregunta(item.imagenesPregunta || []); setImagenesRespuesta(item.imagenesRespuesta || []); setOclusionesPregunta(item.oclusionesPregunta || []);
    setError(''); setBibliotecaAbierta(false); onCambiarVista?.('crear');
  };
  const agregarImagen = async (archivo, lado) => {
    setErrorImagen('');
    if (!archivo) return;
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(archivo.type) || archivo.size > MAX_BYTES_IMAGEN_TARJETA) { setErrorImagen('Usa PNG, JPEG, GIF o WebP de hasta 2 MB.'); return; }
    const actuales = lado === 'pregunta' ? imagenesPregunta : imagenesRespuesta;
    if (actuales.length >= MAX_IMAGENES_POR_LADO_TARJETA) { setErrorImagen('Cada lado admite hasta 4 imágenes.'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const siguiente = [...actuales, String(reader.result)];
        validarImagenesTarjeta(lado === 'pregunta' ? siguiente : imagenesPregunta, lado === 'respuesta' ? siguiente : imagenesRespuesta);
        (lado === 'pregunta' ? setImagenesPregunta : setImagenesRespuesta)(siguiente);
      } catch (e) { setErrorImagen(e.message || 'No se pudo adjuntar la imagen.'); }
    };
    reader.onerror = () => setErrorImagen('No se pudo leer la imagen.');
    reader.readAsDataURL(archivo);
  };
  const insertarFormula = () => {
    const latex = editorFormula.valor.trim();
    if (!latex) return;
    const textoFormula = `$$${latex}$$`;
    if (editorFormula.lado === 'pregunta') setPregunta(valor => valor ? `${valor}\n${textoFormula}` : textoFormula);
    else setRespuesta(valor => valor ? `${valor}\n${textoFormula}` : textoFormula);
    setEditorFormula({ visible: false, lado: 'pregunta', valor: '' });
  };
  const importarApkg = async () => {
    setErrorImportacion(''); setMensajeImportacion(''); setImportandoApkg(true);
    try {
      const resultado = await window.electronAPI.importApkg();
      if (resultado?.cancelado) return;
      if (!resultado?.tarjetas?.length) { setErrorImportacion('El mazo no contiene tarjetas compatibles para importar.'); return; }
      const operaciones = resultado.tarjetas.slice(0, 5000).map(item => ({ tipo: 'crear', asignaturaId: asignaturas[0].id, notaId: null, tema: item.tema || resultado.nombreMazo || '', pista: '', tipoEjercicio: 'recordar', pregunta: item.pregunta, respuesta: item.respuesta, imagenesPregunta: item.imagenesPregunta || [], imagenesRespuesta: item.imagenesRespuesta || [], oclusionesPregunta: item.oclusionesPregunta || [] }));
      setPrevisualizacionApkg({ operaciones, nombre: resultado.nombreMazo || 'Mazo Anki', omitidas: (resultado.notasOmitidas || 0) + (resultado.mediosOmitidos || []).length + Math.max(0, resultado.tarjetas.length - operaciones.length) });
    } catch { setErrorImportacion('No se pudo importar el mazo .apkg. Comprueba el archivo e inténtalo de nuevo.'); }
    finally { setImportandoApkg(false); }
  };
  const confirmarApkg = async () => {
    if (!previsualizacionApkg || !asignaturas[0]) return;
    setImportandoApkg(true);
    try {
      await alImportar(asignaturas[0].id, previsualizacionApkg.operaciones);
      setMensajeImportacion(`Importadas ${previsualizacionApkg.operaciones.length} tarjetas de «${previsualizacionApkg.nombre}»${previsualizacionApkg.omitidas ? `; ${previsualizacionApkg.omitidas} notas o medios omitidos por formato/límites` : ''}.`);
      setPrevisualizacionApkg(null);
    } catch { setErrorImportacion('No se guardó el mazo. Conservamos la vista previa para que puedas volver a intentarlo.'); }
    finally { setImportandoApkg(false); }
  };
  const bloqueTexto = (valor, lado) => <View style={{ gap: 6 }}><View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap' }}><Pressable onPress={() => setEditorFormula({ visible: true, lado, valor: '' })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6, borderRadius: 7, backgroundColor: T.panel2 }}><Sigma size={12} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10 }}>Insertar fórmula</Text></Pressable><label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: 6, borderRadius: 7, background: T.panel2, color: T.accent, fontSize: 10, cursor: 'pointer' }}><ImagePlus size={12} /> Imagen<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={e => { agregarImagen(e.target.files?.[0], lado); e.target.value = ''; }} /></label></View>{campo(valor, lado === 'pregunta' ? setPregunta : setRespuesta, lado === 'pregunta' ? 'Pregunta o concepto que debes recordar' : 'Respuesta o explicación', true, lado === 'pregunta' ? 10000 : 20000)}{(lado === 'pregunta' ? imagenesPregunta : imagenesRespuesta).map((src, i) => <View key={`${lado}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Image source={{ uri: src }} style={{ width: 56, height: 44, resizeMode: 'contain', backgroundColor: T.panel2 }} /><Pressable onPress={() => (lado === 'pregunta' ? setImagenesPregunta : setImagenesRespuesta)(lista => lista.filter((_, indice) => indice !== i))} accessibilityRole="button" accessibilityLabel="Quitar imagen"><X size={13} color={T.danger} /></Pressable></View>)}{valor.includes('$') || valor.includes('\\(') ? <div style={{ color: T.text, fontSize: 12, overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(valor) }} /> : null}</View>;
  const calificar = async resultado => {
    if (!actual) return;
    setCalificando(true);
    try {
      await alCalificar(actual.id, resultado);
      const restantes = colaRepasoIds.filter(idActual => idActual !== actual.id);
      setColaRepasoIds(restantes);
      setMostrarRespuesta(false);
      setMostrarPista(false);
      setIndice(0);
      if (!restantes.length) setRepasando(false);
    } catch { setError('No se guardó la calificación. Mantuvimos la tarjeta en la sesión para que puedas volver a intentarlo.'); }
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
      const indicePista = encabezados.findIndex(valor => ['pista', 'hint'].includes(valor));
      const indiceTipo = encabezados.findIndex(valor => ['tipo', 'tipoejercicio', 'tipo_ejercicio', 'exercise_type'].includes(valor));
      setArchivoImportacion({ nombre: archivo.name, contenido, ambiguo: deteccion.ambiguo });
      setSeparadorImportacion(deteccion.separador);
      setEncabezadoImportacion(encabezadoDetectado);
      setColumnaPregunta(String(indiceP >= 0 ? indiceP : 0));
      setColumnaRespuesta(String(indiceR >= 0 ? indiceR : 1));
      setColumnaTema(indiceT >= 0 ? String(indiceT) : '');
      setColumnaNota(indiceN >= 0 ? String(indiceN) : '');
      setColumnaPista(indicePista >= 0 ? String(indicePista) : '');
      setColumnaTipoEjercicio(indiceTipo >= 0 ? String(indiceTipo) : '');
    } catch {
      setArchivoImportacion(null); setErrorImportacion('No se pudo leer el archivo. Comprueba que sea un CSV/TXT accesible y vuelve a seleccionarlo.');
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
    } catch { setErrorImportacion('No se guardó la importación. Conservamos el archivo y la vista previa para que puedas corregirla o volver a intentarlo.'); }
    finally { setImportando(false); }
  };
  const selectorColumna = (valor, cambiar, etiqueta, opcional = false) => <select aria-label={etiqueta} value={valor} onChange={evento => cambiar(evento.target.value)} style={{ minHeight: 32, padding: 6, borderRadius: 8, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 10 }}>
    {opcional && <option value="">No importar</option>}
    {opcionesColumnas.map(opcion => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
  </select>;
  return <View style={[C.panel, { padding: 12, gap: 10 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><BookOpenCheck size={16} color={T.accent} /><View style={{ flex: 1 }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>Estudio activo</Text></View><View style={[C.subtle, { paddingHorizontal: 8, paddingVertical: 5 }]}><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{resumenMazo.nuevas} nuevas · {vencidas.length} vencidas</Text></View></View>
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {[[preguntasValidas.length, 'preguntas'], [totalIntentos, 'intentos'], [porcentajePositivo === null ? '—' : `${porcentajePositivo}%`, 'autoevaluación positiva']].map(([valor, titulo]) => <View key={titulo} style={[C.subtle, { flex: 1, minWidth: 0, padding: 7 }]}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{valor}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 10 }}>{titulo}</Text></View>)}
    </View>
    {pendientesMigracion.length > 0 && !modoMigracion && <View style={[C.subtle, { padding: 9, gap: 5 }]}><Text style={{ color: T.orange || T.accent, fontSize: 10, fontWeight: '800' }}>{pendientesMigracion.length} {pendientesMigracion.length === 1 ? 'pregunta necesita' : 'preguntas necesitan'} asignatura</Text><Text style={{ color: T.muted, fontSize: 10 }}>No se borraron ni vincularon automáticamente. Asígnales una materia desde el banco para volver a incluirlas en el repaso.</Text><Pressable onPress={() => { setSoloPendientesMigracion(true); setBibliotecaAbierta(true); onCambiarVista?.('explorar'); }} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>Asignar materias</Text></Pressable></View>}
    {['completo', 'repasar'].includes(vista) && (repasando && actual ? <View style={[C.subtle, { padding: 11, gap: 9 }]}>
      <Text style={{ color: T.muted, fontSize: 10 }}>{actual.asignaturaNombre || 'Sin asignatura'}{actual.tema ? ` · ${actual.tema}` : ''} · {tiposEjercicio[actual.tipoEjercicio] || 'Recordar'} · {indice + 1}/{colaRepasoIds.length}</Text>
      <div style={{ color: T.text, fontSize: 13, fontWeight: 700, lineHeight: 1.6, overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(actual.pregunta) }} />
      {(actual.imagenesPregunta || []).map((src, i) => <View key={`frente-${i}`} style={{ width: '100%', height: 180, position: 'relative' }}><Image source={{ uri: src }} accessibilityLabel={`Imagen ${i + 1} de la pregunta`} style={{ width: '100%', height: '100%', resizeMode: 'stretch' }} />{!mostrarRespuesta && i === 0 && (actual.oclusionesPregunta || []).filter(region => region.tipo !== 'text').map((region, j) => {
        const puntos = (region.points || []).map(p => `${Math.max(0, Math.min(100, ((p.x - region.left) / (region.width || 1)) * 100))}% ${Math.max(0, Math.min(100, ((p.y - region.top) / (region.height || 1)) * 100))}%`).join(', ');
        const estiloForma = region.tipo === 'polygon' && region.points?.length >= 3 ? { clipPath: `polygon(${puntos})` } : {};
        return <View key={`occlusion-${j}`} accessibilityLabel="Región oculta de tarjeta Anki" style={{ position: 'absolute', top: `${region.top * 100}%`, left: `${region.left * 100}%`, width: `${Math.max(region.width * 100, 2)}%`, height: `${Math.max(region.height * 100, 2)}%`, backgroundColor: T.panel, borderWidth: 1, borderColor: T.accent, borderRadius: region.tipo === 'ellipse' ? '50%' : 2, transform: region.angle ? [{ rotate: `${region.angle}deg` }] : [], ...estiloForma }} />;
      })}</View>)}
      {!mostrarRespuesta && (actual.oclusionesPregunta || []).filter(region => region.tipo === 'text' && region.texto).map((region, i) => <Text key={`occlusion-label-${i}`} style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>{region.texto}</Text>)}
      {actual.pista && !mostrarRespuesta && <><Pressable onPress={() => setMostrarPista(valor => !valor)} accessibilityRole="button" accessibilityState={{ expanded: mostrarPista }} style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line }}><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{mostrarPista ? 'Ocultar pista' : 'Mostrar pista'}</Text></Pressable>{mostrarPista && <Text style={{ color: T.muted, fontSize: 10 }}>{actual.pista}</Text>}</>}
      {mostrarRespuesta && <View style={{ borderTopWidth: 1, borderColor: T.line, paddingTop: 8, gap: 7 }}><div style={{ color: T.text, fontSize: 12, lineHeight: 1.6, overflowX: 'auto' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(actual.respuesta) }} />{(actual.imagenesRespuesta || []).map((src, i) => <Image key={`reverso-${i}`} source={{ uri: src }} accessibilityLabel={`Imagen ${i + 1} de la respuesta`} style={{ width: '100%', height: 180, resizeMode: 'contain' }} />)}</View>}
      {!mostrarRespuesta ? <Pressable onPress={() => setMostrarRespuesta(true)} accessibilityRole="button" style={{ minHeight: 35, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: T.accent, borderRadius: 9 }}><Eye size={14} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Mostrar respuesta</Text></Pressable>
        : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Object.entries(etiquetas).map(([clave, etiqueta]) => <Pressable key={clave} onPress={() => calificar(clave)} disabled={calificando} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: 9, backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, opacity: calificando ? 0.5 : 1 }}><Text style={{ color: clave === 'otra_vez' ? T.danger : clave === 'facil' ? T.accent2 : T.text, fontSize: 10, fontWeight: '800', textAlign: 'center' }}>{etiqueta}</Text></Pressable>)}</View>}
    </View> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Pressable onPress={() => { setIndice(0); setColaRepasoIds(vencidas.map(item => item.id)); setMostrarRespuesta(false); setMostrarPista(false); setRepasando(vencidas.length > 0); }} disabled={!vencidas.length} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 11, borderRadius: 9, backgroundColor: vencidas.length ? T.accent : T.panel2, opacity: vencidas.length ? 1 : 0.6 }}><RotateCcw size={13} color="#fff" /><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Empezar repaso</Text></Pressable>
      {!vencidas.length && <Text style={{ flex: 1, color: T.muted, fontSize: 10 }}>{resumenMazo.total === 0 ? 'Este mazo todavía no tiene tarjetas. Puedes crear o importar algunas.' : resumenMazo.nuevas > 0 ? `No hay repasos vencidos en este mazo. Tienes ${resumenMazo.nuevas} tarjetas nuevas para explorar.` : 'No hay repasos vencidos en este mazo. Las tarjetas programadas aún no necesitan repaso.'}</Text>}
    </View>)}
    {['completo', 'crear'].includes(vista) && <>
    <View style={{ height: 1, backgroundColor: T.line }} />
    <Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>{editandoId ? 'Editar pregunta de repaso' : 'Crear pregunta de repaso'}</Text>
    {!ocultarAsignatura && (asignaturas.length > 0 ? <select aria-label="Asignatura de la pregunta" value={asignaturaId} onChange={e => { setAsignaturaId(e.target.value); setNotaId(''); }} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Selecciona una asignatura</option>{asignaturas.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select> : <Text style={{ color: T.muted, fontSize: 10 }}>Crea una asignatura antes de guardar preguntas de estudio.</Text>)}
    {notas.length > 0 && <select aria-label="Nota relacionada" value={notaId} onChange={e => setNotaId(e.target.value)} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 11 }}><option value="">Sin nota relacionada</option>{notas.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}</select>}
    {campo(tema, setTema, 'Tema (opcional)')}<select aria-label="Tipo de ejercicio" value={tipoEjercicio} onChange={evento => setTipoEjercicio(evento.target.value)} style={{ minHeight: 34, padding: 7, borderRadius: 8, border: `1px solid ${T.line}`, background: T.input, color: T.text, fontSize: 10 }}>{Object.entries(tiposEjercicio).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}</select>
    {bloqueTexto(pregunta, 'pregunta')}{bloqueTexto(respuesta, 'respuesta')}{campo(pista, setPista, 'Pista opcional (hasta 1.000 caracteres)', true, 1000)}
    {errorImagen ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{errorImagen}</Text> : null}
    <DialogoFormula visible={editorFormula.visible} formula={editorFormula.valor} onChange={valor => setEditorFormula(actual => ({ ...actual, valor: typeof valor === 'function' ? valor(actual.valor) : valor }))} editando={false} alCerrar={() => setEditorFormula(actual => ({ ...actual, visible: false }))} alInsertar={insertarFormula} T={T} temaHoja={{ fondo: T.panel2, borde: T.line, tinta: T.text }} renderizarFormula={latex => katex.renderToString(latex, { displayMode: true, throwOnError: false, trust: false })} />
    {error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', gap: 6 }}><Pressable onPress={guardar} disabled={!asignaturas.length} accessibilityRole="button" style={{ flex: 1, minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 9, backgroundColor: T.panel2, borderWidth: 1, borderColor: T.line, opacity: asignaturas.length ? 1 : 0.5 }}>{editandoId ? <Save size={13} color={T.accent} /> : <Plus size={13} color={T.accent} />}<Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{editandoId ? 'Guardar cambios' : 'Guardar pregunta'}</Text></Pressable>{editandoId && <Pressable onPress={() => { setEditandoId(null); setTema(''); setPista(''); setTipoEjercicio('recordar'); setPregunta(''); setRespuesta(''); setImagenesPregunta([]); setImagenesRespuesta([]); setNotaId(''); setError(''); setSoloPendientesMigracion(false); }} accessibilityRole="button" accessibilityLabel="Cancelar edición" style={{ minWidth: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: T.panel2 }}><X size={14} color={T.muted} /></Pressable>}</View>
    </>}
    {['completo', 'explorar'].includes(vista) && <>
    {vista === 'completo' && <Pressable onPress={() => { setBibliotecaAbierta(abierta => !abierta); if (bibliotecaAbierta) setSoloPendientesMigracion(false); }} accessibilityRole="button" accessibilityState={{ expanded: bibliotecaAbierta }} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, borderRadius: 8, backgroundColor: T.panel2 }}><ListChecks size={13} color={T.accent} /><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>{bibliotecaAbierta ? 'Ocultar banco de preguntas' : `Gestionar preguntas (${preguntasValidas.length})`}</Text></Pressable>}
    {(bibliotecaAbierta || vista === 'explorar') && <View style={{ gap: 9 }}>
      {!modoMigracion && asignaturas.length === 1 && <View style={[C.subtle, { padding: 9, gap: 7 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}><Text style={{ flex: 1, color: T.text, fontSize: 10, fontWeight: '800' }}>Importar tarjetas</Text><Pressable onPress={() => inputImportacionRef.current?.click()} accessibilityRole="button" style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>CSV/TXT</Text></Pressable><Pressable onPress={importarApkg} disabled={importandoApkg} accessibilityRole="button" style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, backgroundColor: T.accent2 || T.accent, opacity: importandoApkg ? .5 : 1 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{importandoApkg ? 'Leyendo…' : '.apkg Anki'}</Text></Pressable></View>
        <Text style={{ color: T.muted, fontSize: 10 }}>UTF-8 · hasta 2 MB y 5.000 filas · pregunta y respuesta obligatorias · el archivo no cambia el resto de tus datos.</Text>
        <input ref={inputImportacionRef} type="file" accept=".csv,.txt,text/csv,text/plain" style={{ display: 'none' }} onChange={evento => elegirArchivoImportacion(evento.target.files?.[0])} />
        {errorImportacion ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{errorImportacion}</Text> : null}
        {mensajeImportacion ? <Text accessibilityLiveRegion="polite" style={{ color: T.accent2, fontSize: 10 }}>{mensajeImportacion}</Text> : null}
        {previsualizacionApkg && <View style={{ gap: 6, padding: 8, borderRadius: 8, backgroundColor: T.panel2 }}><Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>Vista previa: {previsualizacionApkg.nombre} · {previsualizacionApkg.operaciones.length} tarjetas</Text>{previsualizacionApkg.omitidas > 0 && <Text style={{ color: T.orange || T.accent, fontSize: 10 }}>{previsualizacionApkg.omitidas} notas/medios no compatibles u omitidos por límites. Se importan campos de pregunta, respuesta, etiquetas y hasta 4 imágenes por lado.</Text>}{previsualizacionApkg.operaciones.slice(0, 5).map((item, i) => <Text key={`apkg-${i}`} numberOfLines={2} style={{ color: T.muted, fontSize: 10 }}>{item.pregunta} → {item.respuesta}</Text>)}<View style={{ flexDirection: 'row', gap: 6 }}><Pressable onPress={confirmarApkg} disabled={importandoApkg} accessibilityRole="button" style={{ padding: 7, borderRadius: 7, backgroundColor: T.accent }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Confirmar .apkg</Text></Pressable><Pressable onPress={() => setPrevisualizacionApkg(null)} accessibilityRole="button" style={{ padding: 7 }}><Text style={{ color: T.muted, fontSize: 10 }}>Cancelar</Text></Pressable></View></View>}
        {archivoImportacion && <View style={{ gap: 7, paddingTop: 5 }}>
          <Text style={{ color: T.muted, fontSize: 10 }}>Archivo: {archivoImportacion.nombre}</Text>
          {archivoImportacion.ambiguo && <Text style={{ color: T.orange || T.accent, fontSize: 10 }}>No se pudo detectar un separador único; revisa o elige uno manualmente.</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: T.text, fontSize: 10 }}>Separador</Text><select aria-label="Separador del archivo" value={separadorImportacion} onChange={e => setSeparadorImportacion(e.target.value)} style={{ minHeight: 30, borderRadius: 7, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 10 }}><option value=",">Coma</option><option value=";">Punto y coma</option><option value="\t">Tabulación</option><option value="|">Barra vertical</option><option value="otro">Otro</option></select>
            {separadorImportacion === 'otro' && <TextInput value={separadorPersonalizado} onChangeText={setSeparadorPersonalizado} maxLength={1} accessibilityLabel="Separador personalizado" style={[C.input, { width: 42, minHeight: 30, padding: 5, fontSize: 10 }]} />}
            <Pressable onPress={() => setEncabezadoImportacion(valor => !valor)} accessibilityRole="checkbox" accessibilityState={{ checked: encabezadoImportacion }} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 5 }}><View style={{ width: 13, height: 13, borderRadius: 3, borderWidth: 1, borderColor: encabezadoImportacion ? T.accent : T.muted, backgroundColor: encabezadoImportacion ? T.accent : 'transparent' }} /> <Text style={{ color: T.text, fontSize: 10 }}>Primera fila son encabezados</Text></Pressable>
          </View>
          {datosImportacion.error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{datosImportacion.error}</Text> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <Text style={{ color: T.muted, fontSize: 10 }}>Pregunta</Text>{selectorColumna(columnaPregunta, setColumnaPregunta, 'Columna de pregunta')}<Text style={{ color: T.muted, fontSize: 10 }}>Respuesta</Text>{selectorColumna(columnaRespuesta, setColumnaRespuesta, 'Columna de respuesta')}<Text style={{ color: T.muted, fontSize: 10 }}>Tema</Text>{selectorColumna(columnaTema, setColumnaTema, 'Columna de tema', true)}<Text style={{ color: T.muted, fontSize: 10 }}>Nota</Text>{selectorColumna(columnaNota, setColumnaNota, 'Columna de nota', true)}<Text style={{ color: T.muted, fontSize: 10 }}>Pista</Text>{selectorColumna(columnaPista, setColumnaPista, 'Columna de pista', true)}<Text style={{ color: T.muted, fontSize: 10 }}>Tipo</Text>{selectorColumna(columnaTipoEjercicio, setColumnaTipoEjercicio, 'Columna de tipo de ejercicio', true)}
          </View>}
          {!datosImportacion.error && <><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}><Text style={{ color: T.muted, fontSize: 10 }}>Si hay duplicados:</Text><select aria-label="Política de duplicados" value={politicaDuplicados} onChange={e => setPoliticaDuplicados(e.target.value)} style={{ minHeight: 30, borderRadius: 7, border: '1px solid ' + T.line, background: T.input, color: T.text, fontSize: 10 }}><option value="ignorar">Ignorar repetidas</option><option value="actualizar">Actualizar contenido, conservar progreso</option><option value="nueva">Importar como tarjeta nueva</option></select></View>
          {planImportacion?.error ? <Text accessibilityRole="alert" style={{ color: T.danger, fontSize: 10 }}>{planImportacion.error}</Text> : planImportacion && <><Text style={{ color: T.text, fontSize: 10, fontWeight: '800' }}>Vista previa: {planImportacion.conteo.crear} nuevas · {planImportacion.conteo.actualizar} actualizarán · {planImportacion.conteo.ignorar} ignoradas · {planImportacion.conteo.errores} con error</Text>{planImportacion.muestra.map(fila => <View key={fila.numeroFila} style={{ padding: 6, borderRadius: 6, backgroundColor: T.panel2 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 10 }}>Fila {fila.numeroFila}: {fila.pregunta || '—'} → {fila.respuesta || '—'}</Text>{fila.duplicado && <Text style={{ color: T.orange || T.accent, fontSize: 10 }}>Duplicado: {fila.accionDuplicado}.</Text>}{fila.problema && <Text style={{ color: T.danger, fontSize: 10 }}>{fila.problema} Se omitirá.</Text>}</View>)}{planImportacion.errores.slice(0, 20).map(fila => <Text key={'error-' + fila.numeroFila} style={{ color: T.danger, fontSize: 10 }}>Fila {fila.numeroFila}: {fila.problema} Se omitirá.</Text>)}{planImportacion.errores.length > 20 && <Text style={{ color: T.muted, fontSize: 10 }}>Se muestran 20 de {planImportacion.errores.length} filas con error; todas se omiten.</Text>}</>}
          <View style={{ flexDirection: 'row', gap: 6 }}><Pressable disabled={!planImportacion?.operaciones?.length || importando} onPress={aplicarImportacion} accessibilityRole="button" style={{ minHeight: 31, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 7, backgroundColor: T.accent, opacity: !planImportacion?.operaciones?.length || importando ? .5 : 1 }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{importando ? 'Importando…' : 'Confirmar importación'}</Text></Pressable><Pressable disabled={importando} onPress={cancelarImportacion} accessibilityRole="button" style={{ paddingHorizontal: 9, justifyContent: 'center', borderRadius: 7, backgroundColor: T.panel2 }}><Text style={{ color: T.muted, fontSize: 10 }}>Cancelar</Text></Pressable></View></>}
        </View>}
      </View>}
      {soloPendientesMigracion && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.orange || T.accent, fontSize: 10, fontWeight: '800' }}>Pendientes de asignar ({pendientesMigracion.length})</Text><Pressable onPress={() => setSoloPendientesMigracion(false)} accessibilityRole="button"><Text style={{ color: T.accent, fontSize: 10 }}>Ver todas</Text></Pressable></View>}
      {campo(filtro, setFiltro, 'Buscar pregunta, tema o asignatura')}
      <View style={[C.subtle, { padding: 9, gap: 8 }]}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>{Object.entries(modosCategoria).map(([idModo, opcion]) => {
          const Icono = opcion.Icono;
          const activo = modoCategoria === idModo;
          return <Pressable key={idModo} onPress={() => { setModoCategoria(idModo); setCategoriaActiva('todas'); }} accessibilityRole="button" accessibilityState={{ selected: activo }} style={{ minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, borderRadius: 9, borderWidth: 1, borderColor: activo ? T.accent : T.line, backgroundColor: activo ? T.accent + '22' : T.panel2 }}><Icono size={12} color={activo ? T.accent : T.muted} /><Text style={{ color: activo ? T.accent : T.muted, fontSize: 10, fontWeight: '800' }}>{opcion.etiqueta}</Text></Pressable>;
        })}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {[{ clave: 'todas', cantidad: preguntasCoincidentes.length }, ...categorias].map(categoria => {
            const activo = categoriaActiva === categoria.clave;
            return <Pressable key={categoria.clave} onPress={() => setCategoriaActiva(categoria.clave)} accessibilityRole="button" accessibilityState={{ selected: activo }} style={{ minHeight: 27, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: activo ? T.accent : T.line, backgroundColor: activo ? T.accent : T.panel2 }}><Text style={{ color: activo ? '#fff' : T.text, fontSize: 10, fontWeight: '700' }}>{categoria.clave === 'todas' ? 'Todas' : categoria.clave}</Text><Text style={{ color: activo ? '#fff' : T.muted, fontSize: 10 }}>{categoria.cantidad}</Text></Pressable>;
          })}
        </View>
        <Text style={{ color: T.muted, fontSize: 10 }}>{preguntasOrdenadas.length ? `Mostrando ${preguntasVisibles.length} de ${preguntasOrdenadas.length} tarjetas · ${modoCategoria === 'tema' ? 'agrupadas por tema' : modoCategoria === 'tipo' ? 'por tipo de práctica' : 'por estado de repaso'}` : 'No hay tarjetas en esta categoría.'}</Text>
      </View>
      {preguntasVisibles.map(item => <View key={item.id} style={[C.subtle, { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 8 }]}><View style={{ flex: 1, minWidth: 0, gap: 3 }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 10, fontWeight: '700' }}>{item.pregunta}</Text><Text numberOfLines={1} style={{ color: T.muted, fontSize: 10 }}>{tiposEjercicio[item.tipoEjercicio] || 'Recordar'} · {item.asignaturaNombre || 'Sin asignatura'}{item.tema ? ` · ${item.tema}` : ''} · {item.intentos || 0} intentos · vence {item.proximaRevision}</Text></View><Pressable onPress={() => editar(item)} accessibilityRole="button" accessibilityLabel="Editar pregunta" style={{ padding: 6 }}><Pencil size={13} color={T.accent} /></Pressable><Pressable onPress={() => confirmarBorradoId === item.id ? (alEliminar(item.id), setConfirmarBorradoId(null)) : setConfirmarBorradoId(item.id)} accessibilityRole="button" accessibilityLabel={confirmarBorradoId === item.id ? 'Confirmar eliminación' : 'Eliminar pregunta'} style={{ padding: 6 }}><Trash2 size={13} color={confirmarBorradoId === item.id ? T.danger : T.muted} /></Pressable>{confirmarBorradoId === item.id && <Text style={{ position: 'absolute', right: 4, bottom: -15, color: T.danger, fontSize: 10 }}>Pulsa borrar de nuevo</Text>}</View>)}
      {!preguntasVisibles.length && <Text style={{ color: T.muted, fontSize: 10 }}>{modoMigracion ? 'No quedan tarjetas por asignar.' : 'No hay coincidencias.'}</Text>}
      {preguntasOrdenadas.length > preguntasVisibles.length && <Pressable onPress={() => setLimiteResultados(valor => valor + 50)} accessibilityRole="button" style={{ minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2 }}><Text style={{ color: T.accent, fontSize: 10, fontWeight: '800' }}>Mostrar 50 más ({preguntasOrdenadas.length - preguntasVisibles.length} restantes)</Text></Pressable>}
      <Text style={{ color: T.muted, fontSize: 10 }}>La autoevaluación resume tus respuestas marcadas como recordadas; no es una medición objetiva del dominio.</Text>
    </View>}
    </>}
  </View>;
}
