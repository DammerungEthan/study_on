import { tr } from '../i18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { LIMITE_TEXTO_PREGUNTA, LIMITE_TEXTO_RESPUESTA } from '../datos/repasoEstudio';
import { BotonAccion } from './ElementosBase';
import { BookOpen, ImagePlus, Shapes, ListChecks, Pencil, Plus, RotateCcw, Save, Trash2, X, Sigma } from 'lucide-react-native';
import { obtenerPreguntasAprenderDisponibles, obtenerPreguntasNuevas, resumirMazoEstudio } from '../datos/repasoEstudio';
import { fechaCorta, fechaKey } from '../datos/constantes';
import { avanzarSesionRepaso, guardarMetaDiariaMazo, guardarSesionRepaso, leerMetaDiariaMazo, leerSesionRepaso, MAX_META_REPASOS_DIARIA, MIN_META_REPASOS_DIARIA, restaurarSesionRepaso, resumirCuotaNuevasDiaria } from '../datos/preferenciasEstudioActivo';
import { detectarSeparadorImportacion, LIMITE_ARCHIVO_IMPORTACION_TARJETAS, parsearTextoTabular, previsualizarImportacionTarjetas } from '../datos/importacionTarjetas';
import { DialogoFormula } from './DialogoFormula';
import { DialogoFormas } from './DialogoFormas';
import { archivoDeFigura } from '../datos/figura';
import { COLORES_HOJA } from '../datos/coloresNota';
import { renderizarContenidoTarjeta } from '../datos/formulasTarjetas';
import { MAX_BYTES_IMAGEN_TARJETA, MAX_IMAGENES_POR_LADO_TARJETA, validarImagenesTarjeta } from '../datos/mediosTarjetas';
import { ModalRepasoTarjetas } from './ModalRepasoTarjetas';
import { curva } from '../datos/curva';
import { BotonDialogo, Confirmacion, Dialogo, PieDialogo } from './Dialogo';

const etiquetas = { otra_vez: tr('No la recordé'), dificil: tr('Difícil'), bien: tr('Bien'), facil: tr('Fácil') };
const tiposEjercicio = { recordar: tr('Recordar'), explicar: tr('Explicar'), comparar: tr('Comparar'), resolver: tr('Resolver'), aplicar: tr('Aplicar') };
const tipoPendiente = tarjeta => tarjeta.aprendizajeHasta ? 'aprender' : Number(tarjeta.intentos) > 0 ? 'repaso' : 'nueva';

export function PanelEstudioActivo({ T, C, preguntas = [], asignaturas = [], historialRepasos = [], alCrear, alEditar, alEliminar, alCalificar, alPosponer, alDeshacer, alImportar, vista = 'completo', solicitudCrearTarjeta = 0, modoMigracion = false, ocultarAsignatura = false, onCambiarVista, alAbrirNota, borrador = null, alCerrarBorrador }) {
  // Con `borrador` solo se muestra el formulario de tarjeta: es el mismo que en Mazos.
  const imagenesDelLado = lado => borrador?.lado === lado ? borrador.imagenes || [] : [];
  const textoDelLado = (lado, limite) => borrador?.lado === lado ? String(borrador.texto || '').slice(0, limite) : '';
  const avisoBorrador = () => [
    String(borrador?.texto || '').length > (borrador?.lado === 'pregunta' ? LIMITE_TEXTO_PREGUNTA : LIMITE_TEXTO_RESPUESTA) ? tr('La selección era demasiado larga y se recortó.') : '',
    borrador?.omitidas ? tr('Imágenes que no se pudieron adjuntar: {0}', borrador.omitidas) : ''
  ].filter(Boolean).join(' ');
  const idsAsignaturas = useMemo(() => new Set(asignaturas.map(item => item.id)), [asignaturas]);
  const preguntasValidas = useMemo(() => preguntas.filter(item => idsAsignaturas.has(item.asignaturaId)), [preguntas, idsAsignaturas]);
  const pendientesMigracion = preguntas.filter(item => !idsAsignaturas.has(item.asignaturaId));
  const resumenMazo = useMemo(() => resumirMazoEstudio(preguntasValidas, asignaturas[0]?.id), [preguntasValidas, asignaturas]);
  const vencidas = [...resumenMazo.vencidas, ...obtenerPreguntasAprenderDisponibles(preguntasValidas)];
  const idMazoActual = asignaturas[0]?.id || '';
  const [imagenPorQuitar, setImagenPorQuitar] = useState(null);
  const [sesionRepaso, setSesionRepaso] = useState(() => {
    const guardada = typeof window !== 'undefined' ? leerSesionRepaso(idMazoActual, window.localStorage) : null;
    if (!guardada) return { cola: [], total: 0, completadas: 0, intentosPorId: {} };
    return restaurarSesionRepaso(guardada, preguntasValidas) || { cola: [], total: 0, completadas: 0, intentosPorId: {} };
  });
  const [modalEstudioVisible, setModalEstudioVisible] = useState(false);
  const [sesionCompletada, setSesionCompletada] = useState(false);
  const [totalSesionCompletada, setTotalSesionCompletada] = useState(0);
  const calificacionEnCursoRef = useRef(false);
  const repasando = sesionRepaso.cola.length > 0;
  const colaRepasoIds = sesionRepaso.cola;
  const [calificando, setCalificando] = useState(false);
  // Oculta la respuesta aunque vuelva a tocar la misma tarjeta.
  const [vuelta, setVuelta] = useState(0);
  const [asignaturaId, setAsignaturaId] = useState(asignaturas[0]?.id || '');
  const [notaId, setNotaId] = useState(borrador?.notaId || '');
  const [tema, setTema] = useState('');
  const [pista, setPista] = useState('');
  const [tipoEjercicio, setTipoEjercicio] = useState('recordar');
  const [pregunta, setPregunta] = useState(() => textoDelLado('pregunta', LIMITE_TEXTO_PREGUNTA));
  const [respuesta, setRespuesta] = useState(() => textoDelLado('respuesta', LIMITE_TEXTO_RESPUESTA));
  const [imagenesPregunta, setImagenesPregunta] = useState(() => imagenesDelLado('pregunta'));
  const [imagenesRespuesta, setImagenesRespuesta] = useState(() => imagenesDelLado('respuesta'));
  const [oclusionesPregunta, setOclusionesPregunta] = useState([]);
  const [editorFormula, setEditorFormula] = useState({ visible: false, lado: 'pregunta', valor: '' });
  const [errorImagen, setErrorImagen] = useState(avisoBorrador);
  const [error, setError] = useState('');
  const [bibliotecaAbierta, setBibliotecaAbierta] = useState(modoMigracion || vista === 'explorar');
  const [editandoId, setEditandoId] = useState(null);
  const [guardandoTarjeta, setGuardandoTarjeta] = useState(false);
  const [ladoForma, setLadoForma] = useState(null);
  const cursorRef = useRef({});
  const hojaTarjeta = COLORES_HOJA[0];
  const [modalTarjetaVisible, setModalTarjetaVisible] = useState(Boolean(borrador));
  const solicitudProcesadaRef = useRef(solicitudCrearTarjeta);
  const [porBorrar, setPorBorrar] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [limiteResultados, setLimiteResultados] = useState(50);
  const [fechaHoy, setFechaHoy] = useState(() => fechaKey(new Date()));
  const [, setAhora] = useState(() => Date.now());
  const [ordenSesion, setOrdenSesion] = useState('vencimiento');
  const [metaDiaria, setMetaDiaria] = useState(() => leerMetaDiariaMazo(idMazoActual, typeof window !== 'undefined' ? window.localStorage : null));
  const [metaDiariaEntrada, setMetaDiariaEntrada] = useState(() => String(leerMetaDiariaMazo(idMazoActual, typeof window !== 'undefined' ? window.localStorage : null)));
  const [errorMetaDiaria, setErrorMetaDiaria] = useState('');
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
  const cuotaDiaria = useMemo(() => resumirCuotaNuevasDiaria(historialRepasos, idMazoActual, fechaHoy, metaDiaria), [historialRepasos, idMazoActual, fechaHoy, metaDiaria]);
  useEffect(() => {
    if (solicitudCrearTarjeta === solicitudProcesadaRef.current) return;
    solicitudProcesadaRef.current = solicitudCrearTarjeta;
    setError('');
    setModalTarjetaVisible(true);
  }, [solicitudCrearTarjeta]);
  const nuevasHoy = useMemo(() => obtenerPreguntasNuevas(preguntasValidas).slice(0, cuotaDiaria.restantes), [preguntasValidas, cuotaDiaria.restantes]);
  // Primero lo que ya toca y después las nuevas que permite el límite de hoy.
  const paraEstudiar = [...vencidas, ...nuevasHoy];
  const guardarMetaDiaria = () => {
    const valor = Number(metaDiariaEntrada);
    if (!/^\d+$/.test(metaDiariaEntrada.trim()) || !Number.isInteger(valor) || valor < MIN_META_REPASOS_DIARIA || valor > MAX_META_REPASOS_DIARIA) {
      setErrorMetaDiaria(tr('Escribe un número entero entre {0} y {1}.', MIN_META_REPASOS_DIARIA, MAX_META_REPASOS_DIARIA));
      return;
    }
    if (!guardarMetaDiariaMazo(idMazoActual, valor, typeof window !== 'undefined' ? window.localStorage : null)) {
      setErrorMetaDiaria(tr('No se pudo guardar la meta en este dispositivo. Comprueba el almacenamiento y vuelve a intentarlo.'));
      return;
    }
    setMetaDiaria(valor);
    setMetaDiariaEntrada(String(valor));
    setErrorMetaDiaria('');
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('study-on:quota-update'));
  };
  useEffect(() => {
    // El reloj también redibuja cuando vence una tarjeta en aprendizaje.
    const revisarFecha = () => { setFechaHoy(fechaKey(new Date())); setAhora(Date.now()); };
    const id = setInterval(revisarFecha, 15_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (asignaturas.length === 1) setAsignaturaId(asignaturas[0].id);
  }, [asignaturas[0]?.id]);
  const actual = repasando ? preguntasValidas.find(item => item.id === colaRepasoIds[0]) : null;
  const actualizarSesionRepaso = siguiente => {
    const persistida = guardarSesionRepaso(idMazoActual, siguiente, typeof window !== 'undefined' ? window.localStorage : null);
    if (!persistida) setError(tr('La calificación se guarda, pero no se pudo guardar el punto para reanudar esta sesión en este dispositivo.'));
    setSesionRepaso(siguiente?.cola?.length ? siguiente : { cola: [], total: 0, completadas: 0, intentosPorId: {} });
  };
  useEffect(() => {
    if (!sesionRepaso.cola.length) guardarSesionRepaso(idMazoActual, null, typeof window !== 'undefined' ? window.localStorage : null);
  }, []);
  useEffect(() => {
    const disponibles = new Set(preguntasValidas.map(item => item.id));
    const cola = sesionRepaso.cola.filter(id => disponibles.has(id));
    if (cola.length !== sesionRepaso.cola.length) {
      const omitidas = sesionRepaso.cola.length - cola.length;
      const siguiente = cola.length ? { ...sesionRepaso, cola, completadas: Math.min(sesionRepaso.total - cola.length, sesionRepaso.completadas + omitidas), total: Math.max(sesionRepaso.total, sesionRepaso.completadas + cola.length + omitidas) } : null;
      actualizarSesionRepaso(siguiente);
      if (!cola.length) setModalEstudioVisible(false);
    }
  }, [preguntasValidas, sesionRepaso]);
  useEffect(() => {
    if (!repasando || sesionRepaso.modo === 'todo') return;
    let nuevasIncluidas = 0;
    const limiteNuevas = cuotaDiaria.restantes;
    const preguntasPorId = new Map(preguntasValidas.map(item => [item.id, item]));
    const cola = sesionRepaso.cola.filter(id => {
      const tarjeta = preguntasPorId.get(id);
      if (!tarjeta || tarjeta.intentos > 0) return Boolean(tarjeta);
      if (nuevasIncluidas >= limiteNuevas) return false;
      nuevasIncluidas += 1;
      return true;
    });
    if (cola.length === sesionRepaso.cola.length) return;
    const siguiente = cola.length ? { ...sesionRepaso, cola, total: sesionRepaso.completadas + cola.length } : null;
    actualizarSesionRepaso(siguiente);
    if (!cola.length) setModalEstudioVisible(false);
  }, [repasando, sesionRepaso, cuotaDiaria.restantes, preguntasValidas]);
  const notas = useMemo(() => (asignaturas.find(item => item.id === asignaturaId)?.notas || []).filter(nota => nota && nota.id), [asignaturas, asignaturaId]);
  const separadorActual = separadorImportacion === 'otro' ? separadorPersonalizado : separadorImportacion;
  const datosImportacion = useMemo(() => {
    if (!archivoImportacion) return { filas: [], error: '' };
    try { return { filas: parsearTextoTabular(archivoImportacion.contenido, separadorActual), error: '' }; }
    catch (e) { return { filas: [], error: e.message || tr('No se pudo leer el archivo.') }; }
  }, [archivoImportacion, separadorActual]);
  const cantidadColumnasImportacion = useMemo(() => Math.max(0, ...datosImportacion.filas.map(fila => fila.length)), [datosImportacion.filas]);
  const opcionesColumnas = Array.from({ length: cantidadColumnasImportacion }, (_, indice) => ({
    id: String(indice),
    nombre: encabezadoImportacion && datosImportacion.filas[0]?.[indice]?.trim()
      ? datosImportacion.filas[0][indice].trim().slice(0, 50)
      : tr('Columna ') + (indice + 1)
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
    } catch (e) { return { error: e.message || tr('No se pudo preparar la vista previa.') }; }
  }, [archivoImportacion, datosImportacion, encabezadoImportacion, columnaPregunta, columnaRespuesta, columnaTema, columnaNota, columnaPista, columnaTipoEjercicio, asignaturas, preguntasValidas, politicaDuplicados]);
  const preguntasCoincidentes = useMemo(() => {
    const texto = filtro.trim().toLocaleLowerCase();
    const origen = soloPendientesMigracion || modoMigracion ? pendientesMigracion : preguntasValidas;
    return [...origen].filter(item => !texto || `${item.pregunta} ${item.respuesta} ${item.tema} ${item.pista} ${item.tipoEjercicio} ${item.asignaturaNombre}`.toLocaleLowerCase().includes(texto));
  }, [preguntasValidas, pendientesMigracion, soloPendientesMigracion, modoMigracion, filtro]);
  const preguntasOrdenadas = useMemo(() => [...preguntasCoincidentes]
    .sort((a, b) => (Number(b.creadaEn) || 0) - (Number(a.creadaEn) || 0)), [preguntasCoincidentes]);
  const preguntasVisibles = preguntasOrdenadas.slice(0, limiteResultados);
  useEffect(() => { setLimiteResultados(50); }, [filtro]);
  const boton = (texto, accion, color = T.accent) => <Pressable key={texto} onPress={accion} accessibilityRole="button" style={{ flex: 1, minHeight: 34, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, borderRadius: curva(9), backgroundColor: color + '20', borderWidth: 1, borderColor: color }}><Text style={{ color: color === T.accent ? T.accentText : color === T.danger ? T.dangerText : color, fontSize: 12, fontWeight: '800', textAlign: 'center' }}>{texto}</Text></Pressable>;
  const campo = (valor, cambiar, etiqueta, multiline = false, maxLength = 200, plano = false, enfocar = false, alMoverCursor) => <TextInput autoFocus={enfocar} onSelectionChange={alMoverCursor} dataSet={etiqueta.startsWith('Buscar ') ? { studySearchInput: true } : undefined} value={valor} onChangeText={cambiar} placeholder={etiqueta} placeholderTextColor={T.muted} accessibilityLabel={etiqueta} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} maxLength={maxLength} style={[C.input, { minHeight: multiline ? 66 : 38, paddingHorizontal: 10, paddingVertical: 8, fontSize: 12, ...(multiline ? { minWidth: 0 } : {}), ...(plano ? { backgroundColor: 'transparent', borderWidth: 0, borderBottomWidth: 1, borderRadius: 0, borderColor: T.line } : {}) }]} />;
  const guardar = async () => {
    if (guardandoTarjeta) return;
    setError('');
    setGuardandoTarjeta(true);
    try {
      const asignatura = asignaturas.find(item => item.id === asignaturaId) || null;
      const nota = notas.find(item => item.id === notaId) || null;
      const valores = { asignatura, nota, tema, pista, tipoEjercicio, pregunta, respuesta, imagenesPregunta, imagenesRespuesta, oclusionesPregunta };
      if (editandoId) await alEditar(editandoId, valores);
      else await alCrear(valores);
      setTema(''); setPista(''); setTipoEjercicio('recordar'); setPregunta(''); setRespuesta(''); setImagenesPregunta([]); setImagenesRespuesta([]); setNotaId(''); setEditandoId(null);
      setModalTarjetaVisible(false);
      alCerrarBorrador?.(asignatura);
      if (modoMigracion) onCambiarVista?.('explorar');
    } catch { setError(tr('No se guardó la pregunta. Revisa que tenga asignatura, pregunta y respuesta, y vuelve a intentarlo. Tu borrador sigue disponible.')); }
    finally { setGuardandoTarjeta(false); }
  };
  const editar = item => {
    setEditandoId(item.id); setAsignaturaId(item.asignaturaId || ''); setNotaId(item.notaId || '');
    setTema(item.tema || ''); setPista(item.pista || ''); setTipoEjercicio(item.tipoEjercicio || 'recordar'); setPregunta(item.pregunta); setRespuesta(item.respuesta); setImagenesPregunta(item.imagenesPregunta || []); setImagenesRespuesta(item.imagenesRespuesta || []); setOclusionesPregunta(item.oclusionesPregunta || []);
    setError(''); setBibliotecaAbierta(false); setModalTarjetaVisible(true);
  };
  const agregarImagen = async (archivo, lado) => {
    setErrorImagen('');
    if (!archivo) return;
    if (!['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(archivo.type) || archivo.size > MAX_BYTES_IMAGEN_TARJETA) { setErrorImagen(tr('Usa PNG, JPEG, GIF o WebP de hasta 2 MB.')); return; }
    const actuales = lado === 'pregunta' ? imagenesPregunta : imagenesRespuesta;
    if (actuales.length >= MAX_IMAGENES_POR_LADO_TARJETA) { setErrorImagen(tr('Cada lado admite hasta 4 imágenes.')); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const siguiente = [...actuales, String(reader.result)];
        validarImagenesTarjeta(lado === 'pregunta' ? siguiente : imagenesPregunta, lado === 'respuesta' ? siguiente : imagenesRespuesta);
        (lado === 'pregunta' ? setImagenesPregunta : setImagenesRespuesta)(siguiente);
      } catch (e) { setErrorImagen(e.message || tr('No se pudo adjuntar la imagen.')); }
    };
    reader.onerror = () => setErrorImagen(tr('No se pudo leer la imagen.'));
    reader.readAsDataURL(archivo);
  };
  // Lo insertado entra donde estaba el cursor, no siempre al final.
  const insertarFormula = () => {
    const latex = editorFormula.valor.trim();
    if (!latex) return;
    const { lado, bloque = true } = editorFormula;
    const marca = bloque ? '$$' : '$';
    (lado === 'pregunta' ? setPregunta : setRespuesta)(valor => {
      const desde = Math.min(cursorRef.current[lado] ?? valor.length, valor.length);
      const antes = valor.slice(0, desde);
      const despues = valor.slice(desde);
      const separa = (texto, final) => !texto || (final ? /\s$/ : /^\s/).test(texto) ? '' : bloque ? '\n' : ' ';
      return `${antes}${separa(antes, true)}${marca}${latex}${marca}${separa(despues, false)}${despues}`;
    });
    setEditorFormula({ visible: false, lado: 'pregunta', valor: '' });
  };
  const insertarForma = async figura => {
    const lado = ladoForma;
    setLadoForma(null);
    // Con fondo blanco se ve igual en cualquier tema.
    try { await agregarImagen(await archivoDeFigura(figura, { fondo: hojaTarjeta.fondo }), lado); }
    catch { setErrorImagen(tr('No se pudo dibujar la forma. Vuelve a intentarlo.')); }
  };
  const pegarImagen = lado => evento => {
    const archivo = [...(evento.clipboardData?.items || [])].find(item => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
    if (!archivo || evento.clipboardData.getData('text/plain')) return;
    evento.preventDefault();
    void agregarImagen(archivo, lado);
  };
  const importarApkg = async () => {
    setErrorImportacion(''); setMensajeImportacion(''); setImportandoApkg(true);
    try {
      const resultado = await window.electronAPI.importApkg();
      if (resultado?.cancelado) return;
      if (!resultado?.tarjetas?.length) { setErrorImportacion(tr('El mazo no contiene tarjetas compatibles para importar.')); return; }
      const operaciones = resultado.tarjetas.slice(0, 5000).map(item => ({ tipo: 'crear', asignaturaId: asignaturas[0].id, notaId: null, tema: item.tema || resultado.nombreMazo || '', pista: '', tipoEjercicio: 'recordar', pregunta: item.pregunta, respuesta: item.respuesta, imagenesPregunta: item.imagenesPregunta || [], imagenesRespuesta: item.imagenesRespuesta || [], oclusionesPregunta: item.oclusionesPregunta || [] }));
      setPrevisualizacionApkg({ operaciones, nombre: resultado.nombreMazo || tr('Mazo Anki'), omitidas: (resultado.notasOmitidas || 0) + (resultado.mediosOmitidos || []).length + Math.max(0, resultado.tarjetas.length - operaciones.length) });
    } catch { setErrorImportacion(tr('No se pudo importar el mazo .apkg. Comprueba el archivo e inténtalo de nuevo.')); }
    finally { setImportandoApkg(false); }
  };
  const confirmarApkg = async () => {
    if (!previsualizacionApkg || !asignaturas[0]) return;
    setImportandoApkg(true);
    try {
      await alImportar(asignaturas[0].id, previsualizacionApkg.operaciones);
      setMensajeImportacion(tr('Importadas {0} tarjetas de «{1}»{2}.', previsualizacionApkg.operaciones.length, previsualizacionApkg.nombre, previsualizacionApkg.omitidas ? tr('; {0} notas o medios omitidos por formato/límites', previsualizacionApkg.omitidas) : ''));
      setPrevisualizacionApkg(null);
    } catch { setErrorImportacion(tr('No se guardó el mazo. Conservamos la vista previa para que puedas volver a intentarlo.')); }
    finally { setImportandoApkg(false); }
  };
  const bloqueTexto = (valor, lado) => <View style={{ flex: 1, flexBasis: 300, minWidth: 250, gap: 8 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{lado === 'pregunta' ? tr('Pregunta') : tr('Respuesta')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={() => setEditorFormula({ visible: true, lado, valor: '', bloque: true })} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }}><Sigma size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Fórmula')}</Text></Pressable>
        <Pressable onPress={() => setLadoForma(lado)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 }}><Shapes size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '700' }}>{tr('Forma')}</Text></Pressable>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, paddingVertical: 5, color: T.accentText, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}><ImagePlus size={13} />{' ' + tr('Imagen')}<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" hidden onChange={e => { agregarImagen(e.target.files?.[0], lado); e.target.value = ''; }} /></label>
      </View>
    </View>
    <div onPaste={pegarImagen(lado)} style={{ display: 'flex', flexDirection: 'column' }}>{campo(valor, lado === 'pregunta' ? setPregunta : setRespuesta, lado === 'pregunta' ? tr('Pregunta o concepto que debes recordar') : tr('Respuesta o explicación'), true, lado === 'pregunta' ? 10000 : 20000, true, Boolean(borrador) && (lado === 'pregunta' ? borrador.lado !== 'pregunta' : borrador.lado === 'pregunta'), evento => { cursorRef.current[lado] = evento.nativeEvent.selection.start; })}</div>
    {(lado === 'pregunta' ? imagenesPregunta : imagenesRespuesta).map((src, i) => <View dataSet={{ studyZona: true }} key={`${lado}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, borderBottomWidth: 1, borderColor: T.line }}><Image source={{ uri: src }} style={{ width: 56, height: 44, resizeMode: 'contain' }} /><Text style={{ flex: 1, color: T.muted, fontSize: 12 }}>{tr('Imagen') + ' '}{i + 1}</Text><View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Quitar imagen')} Icono={X} onPress={() => setImagenPorQuitar({ lado, indice: i })} peligro /></View></View>)}
    {valor.includes('$') || valor.includes('\\(') ? <div style={{ color: T.text, fontSize: 12, overflowX: 'auto', paddingTop: 4 }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(valor) }} /> : null}
  </View>;
  const vaciarFormulario = () => { setTema(''); setPista(''); setTipoEjercicio('recordar'); setPregunta(''); setRespuesta(''); setImagenesPregunta([]); setImagenesRespuesta([]); setOclusionesPregunta([]); setNotaId(''); setEditandoId(null); setError(''); };
  // «Cancelar» descarta. Al cancelar una edición no debe quedar abierta para la siguiente tarjeta.
  const cerrarFormularioTarjeta = () => {
    if (guardandoTarjeta) return;
    setModalTarjetaVisible(false);
    if (editandoId) vaciarFormulario();
    alCerrarBorrador?.();
  };
  // Pulsar fuera o Escape no debe perder lo escrito.
  const salirDelFormulario = () => {
    if (pregunta.trim() || respuesta.trim() || imagenesPregunta.length || imagenesRespuesta.length) setError(tr('Pulsa Cancelar para descartar la tarjeta.'));
    else cerrarFormularioTarjeta();
  };
  const formularioTarjeta = <View style={{ gap: 16, padding: 22 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottomWidth: 1, borderColor: T.line }}><View style={{ flex: 1, gap: 3 }}><Text style={{ color: T.text, fontSize: 18, fontWeight: '800' }}>{editandoId ? tr('Editar tarjeta') : tr('Crear tarjeta')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{asignaturas[0]?.nombre || tr('Mazo actual')}{borrador && notas.find(item => item.id === notaId) ? ` · ${tr('Nota: {0}', notas.find(item => item.id === notaId).titulo)}` : ''}</Text></View><Pressable onPress={cerrarFormularioTarjeta} accessibilityRole="button" accessibilityLabel={tr('Cerrar formulario de tarjeta')} style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}><X size={17} color={T.muted} /></Pressable></View>
    {(!ocultarAsignatura || (!borrador && notas.length > 0)) && <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: T.line }}>
      {!ocultarAsignatura && (asignaturas.length > 0 ? <View style={{ flex: 1, flexBasis: 280, minWidth: 230, gap: 4 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Mazo')}</Text><select aria-label={tr('Asignatura de la pregunta')} value={asignaturaId} onChange={e => { setAsignaturaId(e.target.value); setNotaId(''); }} style={{ minHeight: 38, width: '100%', padding: '4px 8px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, fontSize: 12 }}><option value="">{tr('Selecciona un mazo')}</option>{asignaturas.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></View> : <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Crea un mazo antes de guardar preguntas de estudio.')}</Text>)}
      {!borrador && notas.length > 0 && <View style={{ flex: 1, flexBasis: 240, minWidth: 210, gap: 4 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Nota relacionada')}</Text><select aria-label={tr('Nota relacionada')} value={notaId} onChange={e => setNotaId(e.target.value)} style={{ minHeight: 38, width: '100%', padding: '4px 8px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, fontSize: 12 }}><option value="">{tr('Sin nota relacionada')}</option>{notas.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}</select></View>}
    </View>}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 10 }}>
      <View style={{ flex: 1, flexBasis: 250, minWidth: 210, gap: 4 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Tema opcional')}</Text>{campo(tema, setTema, tr('Añade un tema'), false, 200, true)}</View>
      <View style={{ flex: 1, flexBasis: 210, minWidth: 180, gap: 4 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Tipo de ejercicio')}</Text><select aria-label={tr('Tipo de ejercicio')} value={tipoEjercicio} onChange={evento => setTipoEjercicio(evento.target.value)} style={{ minHeight: 38, width: '100%', padding: '4px 8px', border: `1px solid ${T.lineField}`, borderRadius: curva(9), background: T.input, color: T.text, fontSize: 12 }}>{Object.entries(tiposEjercicio).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}</select></View>
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 18, flexWrap: 'wrap', paddingTop: 2 }}>{bloqueTexto(pregunta, 'pregunta')}{bloqueTexto(respuesta, 'respuesta')}</View>
    <View style={{ gap: 4 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Pista opcional')}</Text>{campo(pista, setPista, tr('Añade una pista (máximo 1.000 caracteres)'), true, 1000, true)}</View>
    {errorImagen ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorImagen}</Text> : null}
    <DialogoFormula visible={editorFormula.visible} formula={editorFormula.valor} onChange={valor => setEditorFormula(actual => ({ ...actual, valor: typeof valor === 'function' ? valor(actual.valor) : valor }))} editando={false} bloque={editorFormula.bloque !== false} alCambiarModo={bloque => setEditorFormula(actual => ({ ...actual, bloque }))} alCerrar={() => setEditorFormula(actual => ({ ...actual, visible: false }))} alInsertar={insertarFormula} T={T} temaHoja={{ fondo: T.panel2, borde: T.line, tinta: T.text }} />
    {ladoForma && <DialogoFormas T={T} tinta={hojaTarjeta.tinta} fondo={hojaTarjeta.fondo} alElegir={insertarForma} alCerrar={() => setLadoForma(null)} />}
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{error}</Text> : null}
    <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingTop: 12, borderTopWidth: 1, borderColor: T.line }}><Pressable onPress={cerrarFormularioTarjeta} disabled={guardandoTarjeta} accessibilityRole="button" style={{ minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, opacity: guardandoTarjeta ? .5 : 1 }}><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Cancelar')}</Text></Pressable><Pressable onPress={guardar} disabled={!asignaturas.length || guardandoTarjeta} accessibilityRole="button" style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 16, borderRadius: curva(9), backgroundColor: T.accent, opacity: !asignaturas.length || guardandoTarjeta ? .5 : 1 }}>{editandoId ? <Save size={14} color={T.onAccent} /> : <Plus size={14} color={T.onAccent} />}<Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{guardandoTarjeta ? tr('Guardando…') : editandoId ? tr('Guardar cambios') : tr('Guardar tarjeta')}</Text></Pressable></View>
  </View>;
  const [deshacible, setDeshacible] = useState(null);
  const deshacer = async () => {
    if (!deshacible || calificacionEnCursoRef.current) return;
    calificacionEnCursoRef.current = true;
    setCalificando(true);
    try {
      setError('');
      await alDeshacer(deshacible.preguntaId);
      actualizarSesionRepaso(deshacible.sesion);
      setSesionCompletada(false);
      setModalEstudioVisible(true);
      setVuelta(valor => valor + 1);
      setDeshacible(null);
    } catch { setError(tr('No se pudo deshacer la calificación. Se conserva como estaba.')); }
    finally { calificacionEnCursoRef.current = false; setCalificando(false); }
  };
  const calificar = async resultado => {
    if (!actual || calificacionEnCursoRef.current) return;
    calificacionEnCursoRef.current = true;
    setCalificando(true);
    try {
      await alCalificar(actual.id, resultado);
      setDeshacible({ preguntaId: actual.id, sesion: sesionRepaso });
      const siguiente = avanzarSesionRepaso(sesionRepaso, actual.id, resultado, actual.intentos);
      if (siguiente) actualizarSesionRepaso(siguiente);
      else {
        setTotalSesionCompletada(sesionRepaso.total || sesionRepaso.completadas + 1);
        actualizarSesionRepaso(null);
        setSesionCompletada(true);
      }
      setVuelta(valor => valor + 1);
    } catch { setError(tr('No se guardó la calificación. Mantuvimos la tarjeta en la sesión para que puedas volver a intentarlo.')); }
    finally { calificacionEnCursoRef.current = false; setCalificando(false); }
  };
  const posponer = async () => {
    if (!actual || calificacionEnCursoRef.current) return;
    calificacionEnCursoRef.current = true;
    setCalificando(true);
    try {
      await alPosponer(actual.id);
      setDeshacible(null);
      const cola = sesionRepaso.cola.filter(item => item !== actual.id);
      if (cola.length) actualizarSesionRepaso({ ...sesionRepaso, cola, total: Math.max(cola.length, sesionRepaso.total - 1) });
      else {
        actualizarSesionRepaso(null);
        if (sesionRepaso.completadas) { setTotalSesionCompletada(sesionRepaso.completadas); setSesionCompletada(true); }
        else setModalEstudioVisible(false);
      }
      setVuelta(valor => valor + 1);
    } catch { setError(tr('No se pudo posponer la tarjeta. Sigue en la sesión.')); }
    finally { calificacionEnCursoRef.current = false; setCalificando(false); }
  };
  const iniciarRepaso = (lista, modo = 'repaso') => {
    const preguntas = [...new Map(lista.filter(item => preguntasValidas.some(valida => valida.id === item.id)).map(item => [item.id, item])).values()];
    const ordenadas = ordenSesion === 'aleatorio' ? [...preguntas].sort(() => Math.random() - 0.5) : preguntas;
    const ids = ordenadas.map(item => item.id);
    setError(''); setDeshacible(null); setSesionCompletada(false); setTotalSesionCompletada(0);
    actualizarSesionRepaso({ cola: ids, total: ids.length, completadas: 0, intentosPorId: Object.fromEntries(preguntas.map(item => [item.id, Number(item.intentos) || 0])), modo });
    setModalEstudioVisible(ids.length > 0);
  };
  const cerrarModalRepaso = () => {
    setModalEstudioVisible(false);
    if (sesionCompletada) { setSesionCompletada(false); setTotalSesionCompletada(0); }
  };
  const elegirArchivoImportacion = async archivo => {
    setErrorImportacion(''); setMensajeImportacion('');
    if (!archivo) return;
    if (!/\.(csv|txt)$/i.test(archivo.name || '')) { setErrorImportacion(tr('Selecciona un archivo .csv o .txt.')); return; }
    if (archivo.size > LIMITE_ARCHIVO_IMPORTACION_TARJETAS) {
      setArchivoImportacion(null); setErrorImportacion(tr('El archivo supera el límite de 2 MB.')); return;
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
      setArchivoImportacion(null); setErrorImportacion(tr('No se pudo leer el archivo. Comprueba que sea un CSV/TXT accesible y vuelve a seleccionarlo.'));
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
      setMensajeImportacion(tr('Importadas: ') + conteo.crear + ' nuevas, ' + conteo.actualizar + ' actualizadas, ' + conteo.ignorar + ' ignoradas; ' + conteo.errores + tr(' filas con error.'));
      setArchivoImportacion(null);
      if (inputImportacionRef.current) inputImportacionRef.current.value = '';
    } catch { setErrorImportacion(tr('No se guardó la importación. Conservamos el archivo y la vista previa para que puedas corregirla o volver a intentarlo.')); }
    finally { setImportando(false); }
  };
  const selectorColumna = (valor, cambiar, etiqueta, opcional = false) => <select data-study-line-field="true" aria-label={etiqueta} value={valor} onChange={evento => cambiar(evento.target.value)} style={{ minHeight: 34, minWidth: 112, padding: '4px 2px', border: 0, borderBottom: '1px solid ' + T.line, borderRadius: 0, background: 'transparent', color: T.text, fontSize: 12 }}>
    {opcional && <option value="">{tr('No importar')}</option>}
    {opcionesColumnas.map(opcion => <option key={opcion.id} value={opcion.id}>{opcion.nombre}</option>)}
  </select>;
  const modalTarjeta = <Modal transparent animationType="fade" visible={modalTarjetaVisible} onRequestClose={salirDelFormulario}>
      <Pressable accessible={false} tabIndex={-1} onPress={salirDelFormulario} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#0009' }}>
        <Pressable accessible={false} tabIndex={-1} onPress={evento => evento.stopPropagation()} accessibilityViewIsModal dataSet={{ studyDialog: true }} style={{ width: '100%', maxWidth: 940, maxHeight: '92%', borderRadius: curva(14), backgroundColor: T.panel, borderWidth: 1, borderColor: T.line, overflow: 'hidden' }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 0 }}>{formularioTarjeta}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>;
  if (borrador) return modalTarjeta;
  return <View style={[C.panel, { padding: 0, gap: 10, paddingBottom: 12 }, vista === 'importar' ? { backgroundColor: 'transparent', borderRadius: 0, borderWidth: 0 } : null]}>
    {pendientesMigracion.length > 0 && !modoMigracion && <View style={[C.subtle, { padding: 9, gap: 5 }]}><Text style={{ color: T.orangeText || T.accentText, fontSize: 12, fontWeight: '800' }}>{pendientesMigracion.length} {pendientesMigracion.length === 1 ? tr('pregunta necesita') : tr('preguntas necesitan')}{' ' + tr('asignatura')}</Text><Text style={{ color: T.muted, fontSize: 12 }}>{tr('No se borraron ni vincularon automáticamente. Asígnales una materia desde el banco para volver a incluirlas en el repaso.')}</Text><Pressable onPress={() => { setSoloPendientesMigracion(true); setBibliotecaAbierta(true); onCambiarVista?.('explorar'); }} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: curva(7), backgroundColor: T.panel2 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Asignar materias')}</Text></Pressable></View>}
    {['completo', 'repasar'].includes(vista) && <>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            { label: tr('Nuevas hoy'), count: nuevasHoy.length, color: T.accentText },
            { label: tr('Aprender'), count: resumenMazo.aprender.length, color: T.orangeText },
            { label: tr('Por repasar'), count: resumenMazo.vencidas.length, color: T.accent2Text }
          ].map(stat => <View key={stat.label} style={{ flex: 1, minWidth: 0, paddingHorizontal: 10, paddingBottom: 8, borderBottomWidth: 1, borderColor: T.line, gap: 4 }}><Text numberOfLines={1} style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{stat.label}</Text><Text style={{ color: stat.color, fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{stat.count}</Text></View>)}
        </View>
        {repasando && actual ? <Pressable onPress={() => { setSesionCompletada(false); setModalEstudioVisible(true); }} accessibilityRole="button" style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 13, borderRadius: curva(9), backgroundColor: T.accent }}><RotateCcw size={14} color={T.onAccent} /><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Continuar repaso ·') + ' '}{colaRepasoIds.length === 1 ? tr('1 pendiente') : tr('{0} pendientes', colaRepasoIds.length)}</Text></Pressable>
          : <>
            <select data-study-line-field="true" aria-label={tr('Orden de las tarjetas en la sesión')} value={ordenSesion} onChange={evento => setOrdenSesion(evento.target.value)} style={{ alignSelf: 'flex-start', minHeight: 34, minWidth: 190, padding: '4px 2px', border: 0, borderBottom: `1px solid ${T.line}`, borderRadius: 0, background: 'transparent', color: T.text, fontSize: 12 }}><option value="vencimiento">{tr('Orden: vencimiento')}</option><option value="aleatorio">{tr('Orden: aleatorio')}</option></select>
            <Pressable onPress={() => iniciarRepaso(paraEstudiar, 'diario')} disabled={!paraEstudiar.length} accessibilityRole="button" accessibilityState={{ disabled: !paraEstudiar.length }} aria-disabled={!paraEstudiar.length} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: curva(9), backgroundColor: paraEstudiar.length ? T.accent : T.panel2 }}><RotateCcw size={16} color={paraEstudiar.length ? T.onAccent : T.muted} /><Text style={{ color: paraEstudiar.length ? T.onAccent : T.muted, fontSize: 14, fontWeight: '800' }}>{tr('Estudiar ahora ·') + ' '}{paraEstudiar.length}</Text></Pressable>
            <Pressable onPress={() => iniciarRepaso(preguntasValidas, 'todo')} disabled={!preguntasValidas.length} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 10, borderRadius: curva(8), backgroundColor: 'transparent', opacity: preguntasValidas.length ? 1 : 0.5 }}><ListChecks size={13} color={T.muted} /><Text style={{ color: T.muted, fontSize: 12, fontWeight: '700' }}>{tr('Practicar todo el mazo ·') + ' '}{preguntasValidas.length}</Text></Pressable>
          </>}
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 }}>
          <Text style={{ color: T.muted, fontSize: 12 }}>{cuotaDiaria.alcanzada ? tr('Límite de nuevas alcanzado ({0}/{1}) ·', cuotaDiaria.realizados, cuotaDiaria.limite) : tr('Nuevas hoy {0}/{1} ·', cuotaDiaria.realizados, cuotaDiaria.limite)}{' ' + tr('límite diario del mazo')}</Text>
          <TextInput value={metaDiariaEntrada} onChangeText={valor => { setMetaDiariaEntrada(valor); setErrorMetaDiaria(''); }} onSubmitEditing={guardarMetaDiaria} accessibilityLabel={tr('Meta diaria de tarjetas de este mazo')} keyboardType="number-pad" selectTextOnFocus style={{ width: 58, minHeight: 30, paddingHorizontal: 7, paddingVertical: 4, borderWidth: 0, borderRadius: curva(7), backgroundColor: T.input, color: T.text, fontSize: 12, textAlign: 'center', outlineStyle: 'none' }} />
          <Pressable onPress={guardarMetaDiaria} accessibilityRole="button" style={{ minHeight: 30, justifyContent: 'center', paddingHorizontal: 9, borderRadius: curva(7), backgroundColor: T.panel2 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Guardar')}</Text></Pressable>
          <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Las repasadas vencidas y «Practicar todo» siguen disponibles.')}</Text>
          {errorMetaDiaria ? <Text accessibilityRole="alert" style={{ flexBasis: '100%', color: T.red || T.orangeText || T.accentText, fontSize: 12 }}>{errorMetaDiaria}</Text> : null}
        </View>
        {!paraEstudiar.length && !repasando && <Text style={{ width: '100%', color: T.muted, fontSize: 12 }}>{resumenMazo.total === 0 ? tr('Este mazo todavía no tiene tarjetas. Crea o importa algunas para empezar.') : resumenMazo.nuevas > 0 ? tr('Límite diario de nuevas alcanzado. Puedes practicar todo el mazo o continuar mañana.') : tr('Todo al día. Las siguientes tarjetas aparecerán aquí cuando llegue su momento.')}</Text>}
      </View>
      <ModalRepasoTarjetas alAbrirNota={alAbrirNota} restantes={colaRepasoIds.reduce((suma, id) => { const tarjeta = preguntasValidas.find(item => item.id === id); if (tarjeta) suma[tipoPendiente(tarjeta)] += 1; return suma; }, { nueva: 0, aprender: 0, repaso: 0 })} tipoActual={actual ? tipoPendiente(actual) : null} vuelta={vuelta} visible={modalEstudioVisible} tarjeta={actual} mazoNombre={asignaturas[0]?.nombre} posicion={sesionCompletada ? totalSesionCompletada : Math.min(sesionRepaso.completadas + 1, sesionRepaso.total)} total={sesionCompletada ? totalSesionCompletada : sesionRepaso.total} completadas={sesionRepaso.completadas} calificando={calificando} error={error} T={T} alCalificar={calificar} alPosponer={alPosponer ? posponer : null} alDeshacer={deshacible && alDeshacer ? deshacer : null} alCerrar={cerrarModalRepaso} completado={sesionCompletada} />
    </>}
    {modalTarjeta}
    {['completo', 'explorar', 'importar'].includes(vista) && <>
    {vista === 'completo' && <Pressable onPress={() => { setBibliotecaAbierta(abierta => !abierta); if (bibliotecaAbierta) setSoloPendientesMigracion(false); }} accessibilityRole="button" accessibilityState={{ expanded: bibliotecaAbierta }} aria-expanded={bibliotecaAbierta} style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, borderRadius: curva(8), backgroundColor: T.panel2 }}><ListChecks size={13} color={T.accent} /><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{bibliotecaAbierta ? tr('Ocultar banco de preguntas') : tr('Gestionar preguntas ({0})', preguntasValidas.length)}</Text></Pressable>}
    {(bibliotecaAbierta || vista === 'explorar' || vista === 'importar') && <View style={{ gap: 9 }}>
      {vista === 'importar' && !modoMigracion && asignaturas.length === 1 && <View style={{ paddingVertical: 4, gap: 10, borderBottomWidth: 1, borderColor: T.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingBottom: 8, borderBottomWidth: 1, borderColor: T.line }}><Text style={{ flex: 1, color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Importar tarjetas')}</Text><BotonDialogo T={T} texto={tr('CSV/TXT')} onPress={() => inputImportacionRef.current?.click()} /><BotonDialogo T={T} desactivado={importandoApkg} texto={importandoApkg ? tr('Leyendo…') : '.apkg Anki'} onPress={importarApkg} /></View>
        <Text style={{ color: T.muted, fontSize: 12 }}>{tr('UTF-8 · hasta 2 MB y 5.000 filas · pregunta y respuesta obligatorias · el archivo no cambia el resto de tus datos.')}</Text>
        <input ref={inputImportacionRef} type="file" accept=".csv,.txt,text/csv,text/plain" style={{ display: 'none' }} onChange={evento => elegirArchivoImportacion(evento.target.files?.[0])} />
        {errorImportacion ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{errorImportacion}</Text> : null}
        {mensajeImportacion ? <Text accessibilityLiveRegion="polite" style={{ color: T.accent2Text, fontSize: 12 }}>{mensajeImportacion}</Text> : null}
        {previsualizacionApkg && <View style={{ gap: 7, paddingVertical: 9, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T.line }}><Text style={{ color: T.text, fontSize: 12, fontWeight: '800' }}>{tr('Vista previa:') + ' '}{previsualizacionApkg.nombre} · {previsualizacionApkg.operaciones.length}{' ' + tr('tarjetas')}</Text>{previsualizacionApkg.omitidas > 0 && <Text style={{ color: T.orangeText || T.accentText, fontSize: 12 }}>{previsualizacionApkg.omitidas}{' ' + tr('notas/medios no compatibles u omitidos por límites. Se importan campos de pregunta, respuesta, etiquetas y hasta 4 imágenes por lado.')}</Text>}{previsualizacionApkg.operaciones.slice(0, 5).map((item, i) => <Text key={`apkg-${i}`} numberOfLines={2} style={{ color: T.muted, fontSize: 12, paddingVertical: 5, borderBottomWidth: i === Math.min(previsualizacionApkg.operaciones.length, 5) - 1 ? 0 : 1, borderColor: T.line }}>{item.pregunta} → {item.respuesta}</Text>)}<View style={{ flexDirection: 'row', gap: 12, paddingTop: 5 }}><Pressable onPress={confirmarApkg} disabled={importandoApkg} accessibilityRole="button" style={{ minHeight: 34, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, borderRadius: curva(8), backgroundColor: T.accent }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{tr('Confirmar .apkg')}</Text></Pressable><Pressable onPress={() => setPrevisualizacionApkg(null)} accessibilityRole="button" style={{ minHeight: 34, justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cancelar')}</Text></Pressable></View></View>}
        {archivoImportacion && <View style={{ gap: 7, paddingTop: 5 }}>
          <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Archivo:') + ' '}{archivoImportacion.nombre}</Text>
          {archivoImportacion.ambiguo && <Text style={{ color: T.orangeText || T.accentText, fontSize: 12 }}>{tr('No se pudo detectar un separador único; revisa o elige uno manualmente.')}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Separador')}</Text><select data-study-line-field="true" aria-label={tr('Separador del archivo')} value={separadorImportacion} onChange={e => setSeparadorImportacion(e.target.value)} style={{ minHeight: 34, minWidth: 112, padding: '4px 2px', border: 0, borderBottom: '1px solid ' + T.line, borderRadius: 0, background: 'transparent', color: T.text, fontSize: 12 }}><option value=",">{tr('Coma')}</option><option value=";">{tr('Punto y coma')}</option><option value="\t">{tr('Tabulación')}</option><option value="|">{tr('Barra vertical')}</option><option value="otro">{tr('Otro')}</option></select>
            {separadorImportacion === 'otro' && <TextInput value={separadorPersonalizado} onChangeText={setSeparadorPersonalizado} maxLength={1} accessibilityLabel={tr('Separador personalizado')} style={[C.input, { width: 42, minHeight: 30, padding: 5, fontSize: 12 }]} />}
            <Pressable onPress={() => setEncabezadoImportacion(valor => !valor)} accessibilityRole="checkbox" accessibilityState={{ checked: encabezadoImportacion }} aria-checked={encabezadoImportacion} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, padding: 5 }}><View style={{ width: 13, height: 13, borderRadius: curva(3), borderWidth: 1, borderColor: encabezadoImportacion ? T.accent : T.muted, backgroundColor: encabezadoImportacion ? T.accent : 'transparent' }} /> <Text style={{ color: T.text, fontSize: 12 }}>{tr('Primera fila son encabezados')}</Text></Pressable>
          </View>
          {datosImportacion.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{datosImportacion.error}</Text> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}>
            <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Pregunta')}</Text>{selectorColumna(columnaPregunta, setColumnaPregunta, tr('Columna de pregunta'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Respuesta')}</Text>{selectorColumna(columnaRespuesta, setColumnaRespuesta, tr('Columna de respuesta'))}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Tema')}</Text>{selectorColumna(columnaTema, setColumnaTema, tr('Columna de tema'), true)}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Nota')}</Text>{selectorColumna(columnaNota, setColumnaNota, tr('Columna de nota'), true)}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Pista')}</Text>{selectorColumna(columnaPista, setColumnaPista, tr('Columna de pista'), true)}<Text style={{ color: T.muted, fontSize: 12 }}>{tr('Tipo')}</Text>{selectorColumna(columnaTipoEjercicio, setColumnaTipoEjercicio, tr('Columna de tipo de ejercicio'), true)}
          </View>}
          {!datosImportacion.error && <><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Si hay duplicados:')}</Text><select data-study-line-field="true" aria-label={tr('Política de duplicados')} value={politicaDuplicados} onChange={e => setPoliticaDuplicados(e.target.value)} style={{ minHeight: 34, minWidth: 220, padding: '4px 2px', border: 0, borderBottom: '1px solid ' + T.line, borderRadius: 0, background: 'transparent', color: T.text, fontSize: 12 }}><option value="ignorar">{tr('Ignorar repetidas')}</option><option value="actualizar">{tr('Actualizar contenido, conservar progreso')}</option><option value="nueva">{tr('Importar como tarjeta nueva')}</option></select></View>
          {planImportacion?.error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12 }}>{planImportacion.error}</Text> : planImportacion && <><Text style={{ color: T.text, fontSize: 12, fontWeight: '800', paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}>{tr('Vista previa:') + ' '}{planImportacion.conteo.crear}{' ' + tr('nuevas ·') + ' '}{planImportacion.conteo.actualizar}{' ' + tr('actualizarán ·') + ' '}{planImportacion.conteo.ignorar}{' ' + tr('ignoradas ·') + ' '}{planImportacion.conteo.errores}{' ' + tr('con error')}</Text>{planImportacion.muestra.map((fila, indice) => <View key={fila.numeroFila} style={{ paddingVertical: 7, borderBottomWidth: indice === planImportacion.muestra.length - 1 ? 0 : 1, borderColor: T.line }}><Text numberOfLines={2} style={{ color: T.text, fontSize: 12 }}>{tr('Fila') + ' '}{fila.numeroFila}: {fila.pregunta || '—'} → {fila.respuesta || '—'}</Text>{fila.duplicado && <Text style={{ color: T.orangeText || T.accentText, fontSize: 12 }}>{tr('Duplicado:') + ' '}{fila.accionDuplicado}.</Text>}{fila.problema && <Text style={{ color: T.dangerText, fontSize: 12 }}>{fila.problema}{' ' + tr('Se omitirá.')}</Text>}</View>)}{planImportacion.errores.slice(0, 20).map(fila => <Text key={'error-' + fila.numeroFila} style={{ color: T.dangerText, fontSize: 12 }}>{tr('Fila') + ' '}{fila.numeroFila}: {fila.problema}{' ' + tr('Se omitirá.')}</Text>)}{planImportacion.errores.length > 20 && <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Se muestran 20 de') + ' '}{planImportacion.errores.length}{' ' + tr('filas con error; todas se omiten.')}</Text>}</>}
          <View style={{ flexDirection: 'row', gap: 10, paddingTop: 5 }}><Pressable disabled={!planImportacion?.operaciones?.length || importando} onPress={aplicarImportacion} accessibilityRole="button" style={{ minHeight: 34, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: curva(8), backgroundColor: T.accent, opacity: !planImportacion?.operaciones?.length || importando ? .5 : 1 }}><Text style={{ color: T.onAccent, fontSize: 12, fontWeight: '800' }}>{importando ? tr('Importando…') : tr('Confirmar importación')}</Text></Pressable><Pressable disabled={importando} onPress={cancelarImportacion} accessibilityRole="button" style={{ minHeight: 34, justifyContent: 'center', paddingHorizontal: 10 }}><Text style={{ color: T.muted, fontSize: 12 }}>{tr('Cancelar')}</Text></Pressable></View></>}
        </View>}
      </View>}
      {vista !== 'importar' && <>
      {soloPendientesMigracion && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: T.orangeText || T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Pendientes de asignar (')}{pendientesMigracion.length})</Text><Pressable onPress={() => setSoloPendientesMigracion(false)} accessibilityRole="button"><Text style={{ color: T.accentText, fontSize: 12 }}>{tr('Ver todas')}</Text></Pressable></View>}
      {campo(filtro, setFiltro, tr('Buscar pregunta, tema o asignatura'))}
      <Text style={{ color: T.muted, fontSize: 12 }}>{preguntasOrdenadas.length ? tr('Mostrando {0} de {1} {2}', preguntasVisibles.length, preguntasOrdenadas.length, preguntasOrdenadas.length === 1 ? tr('tarjeta') : tr('tarjetas')) : tr('No hay tarjetas que coincidan.')}</Text>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 560 }} contentContainerStyle={{ gap: 7, paddingBottom: 4 }}>
      {preguntasVisibles.map((item, indice) => <View key={item.id} dataSet={{ studyZona: true, studyListRow: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, minHeight: 60, borderBottomWidth: indice === preguntasVisibles.length - 1 ? 0 : 1, borderColor: T.line }}><View style={{ flex: 1, minWidth: 0, gap: 5 }}>{/\$|\\\(/.test(item.pregunta) ? <div style={{ color: T.text, fontSize: 12, fontWeight: 700, maxHeight: 60, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: renderizarContenidoTarjeta(item.pregunta) }} /> : <Text numberOfLines={2} style={{ color: T.text, fontSize: 12, fontWeight: '700' }}>{item.pregunta}</Text>}<Text numberOfLines={1} style={{ color: T.muted, fontSize: 12 }}>{tiposEjercicio[item.tipoEjercicio] || tr('Recordar')} · {item.tema || tr('Sin tema')} · {item.intentos === 1 ? tr('1 intento') : tr('{0} intentos', item.intentos || 0)}{item.proximaRevision ? ` · ${tr('próxima: {0}', fechaCorta(item.proximaRevision))}` : ''}</Text></View>{alAbrirNota && item.notaId ? <BotonAccion T={T} etiqueta={tr('Abrir apunte')} Icono={BookOpen} onPress={() => alAbrirNota(item.notaId)} /> : null}<View dataSet={{ studyAcciones: true }} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><BotonAccion T={T} etiqueta={tr('Editar pregunta')} Icono={Pencil} onPress={() => editar(item)} /><BotonAccion T={T} etiqueta={tr('Eliminar pregunta')} Icono={Trash2} onPress={() => setPorBorrar(item)} peligro /></View></View>)}
      {!preguntasVisibles.length && <Text style={{ color: T.muted, fontSize: 12 }}>{modoMigracion ? tr('No quedan tarjetas por asignar.') : tr('No hay coincidencias.')}</Text>}
      {preguntasOrdenadas.length > preguntasVisibles.length && <Pressable onPress={() => setLimiteResultados(valor => valor + 50)} accessibilityRole="button" style={{ minHeight: 34, alignItems: 'center', justifyContent: 'center', borderRadius: curva(9), borderWidth: 1, borderColor: T.line, backgroundColor: T.panel2 }}><Text style={{ color: T.accentText, fontSize: 12, fontWeight: '800' }}>{tr('Mostrar 50 más (')}{preguntasOrdenadas.length - preguntasVisibles.length}{' ' + tr('restantes)')}</Text></Pressable>}
      </ScrollView>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('La autoevaluación resume tus respuestas marcadas como recordadas; no es una medición objetiva del dominio.')}</Text>
      </>}
    </View>}
    </>}
    {porBorrar ? <Dialogo T={T} titulo={tr('Eliminar pregunta')} ancho={380} onCerrar={() => setPorBorrar(null)}>
      <Text numberOfLines={3} style={{ color: T.text, fontSize: 13 }}>{porBorrar.pregunta}</Text>
      <Text style={{ color: T.muted, fontSize: 12 }}>{tr('Esta acción no se puede deshacer.')}</Text>
      <PieDialogo>
        <BotonDialogo T={T} texto={tr('Cancelar')} onPress={() => setPorBorrar(null)} />
        <BotonDialogo T={T} texto={tr('Eliminar')} peligro onPress={() => { const { id } = porBorrar; setPorBorrar(null); alEliminar(id); }} />
      </PieDialogo>
    </Dialogo> : null}
    {imagenPorQuitar && <Confirmacion T={T} titulo={tr('Quitar imagen')} accion={tr('Quitar')} onCerrar={() => setImagenPorQuitar(null)} mensaje={tr('¿Quitar esta imagen de la tarjeta? Se aplicará al guardar los cambios.')}
      onAceptar={() => (imagenPorQuitar.lado === 'pregunta' ? setImagenesPregunta : setImagenesRespuesta)(lista => lista.filter((_, indice) => indice !== imagenPorQuitar.indice))} />}
  </View>;
}
