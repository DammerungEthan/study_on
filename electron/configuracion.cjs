const { tr } = require('./i18n.cjs');
const MAX_BYTES_RESPALDO = 50 * 1024 * 1024;
const METRICAS = ['anio', 'mes', 'semana', 'dia', 'racha'];
const PAGINAS_INICIALES = ['inicio', 'calendario', 'apuntes', 'mazos', 'universidad', 'proyectos'];
const TONOS_TEMPORIZADOR = ['silencio', 'suave', 'campana', 'doble'];
const CAMPOS_PREFERENCIAS = ['tema', 'tipografia', 'estiloControles', 'escalaTexto', 'paginaInicial', 'tamanoHoja', 'paisFestivos', 'regionFestivos', 'tonoTemporizador', 'volumenTemporizador', 'playlistMusicaInicial', 'volumenMusicaInicial', 'repetirMusica', 'aleatorioMusica', 'pausarMusicaAlTerminarTemporizador', 'mostrarAppAlVencerTemporizador', 'reducirMovimiento', 'arrastrarHabilitado', 'metaSemanalMinutos', 'preferenciasMetricas', 'sincronizacionGithub'];

function normalizarContextoConfiguracion(entrada = {}) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error(tr('El estado de Configuración no es válido.'));
  const datos = entrada.datos;
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error(tr('Faltan las preferencias de Configuración.'));
  const preferenciasMetricas = datos.preferenciasMetricas || {};
  const lista = valor => Array.isArray(valor) ? [...new Set(valor.filter(item => METRICAS.includes(item)))].slice(0, METRICAS.length) : [];
  const estadoEntrada = entrada.github?.estado || {};
  const github = {
    estado: {
      disponible: estadoEntrada.disponible === true,
      conectado: estadoEntrada.conectado === true,
      almacenamientoSeguro: estadoEntrada.almacenamientoSeguro === true,
      branch: typeof estadoEntrada.branch === 'string' ? estadoEntrada.branch.slice(0, 100) : 'main',
      ultimaSincronizacion: typeof estadoEntrada.ultimaSincronizacion === 'string' ? estadoEntrada.ultimaSincronizacion.slice(0, 40) : null
    },
    mensaje: typeof entrada.github?.mensaje === 'string' ? entrada.github.mensaje.slice(0, 1000) : '',
    sincronizando: entrada.github?.sincronizando === true,
    conflicto: entrada.github?.conflicto === true,
    automatico: datos.sincronizacionGithub !== false
  };
  return {
    datos: {
      tema: typeof datos.tema === 'string' ? datos.tema.slice(0, 80) : 'Violeta nocturno',
      tipografia: typeof datos.tipografia === 'string' ? datos.tipografia.slice(0, 80) : 'lato',
      estiloControles: typeof datos.estiloControles === 'string' ? datos.estiloControles.slice(0, 80) : 'clasico',
      escalaTexto: Math.max(85, Math.min(125, Math.round(Number(datos.escalaTexto) || 100))),
      paginaInicial: PAGINAS_INICIALES.includes(datos.paginaInicial) ? datos.paginaInicial : 'inicio',
      tamanoHoja: datos.tamanoHoja === 'a4' ? 'a4' : 'carta',
      paisFestivos: /^(auto|no|[A-Z]{2})$/.test(datos.paisFestivos) ? datos.paisFestivos : 'auto',
      regionFestivos: /^[A-Za-z0-9-]{0,12}$/.test(datos.regionFestivos ?? '') ? datos.regionFestivos || '' : '',
      tonoTemporizador: TONOS_TEMPORIZADOR.includes(datos.tonoTemporizador) ? datos.tonoTemporizador : 'suave',
      volumenTemporizador: Number.isFinite(Number(datos.volumenTemporizador)) ? Math.max(0, Math.min(100, Math.round(Number(datos.volumenTemporizador)))) : 45,
      playlistMusicaInicial: ['general', 'concentracion'].includes(datos.playlistMusicaInicial) ? datos.playlistMusicaInicial : 'general',
      volumenMusicaInicial: Number.isFinite(Number(datos.volumenMusicaInicial)) ? Math.max(0, Math.min(100, Math.round(Number(datos.volumenMusicaInicial)))) : 45,
      repetirMusica: datos.repetirMusica === true,
      aleatorioMusica: datos.aleatorioMusica === true,
      pausarMusicaAlTerminarTemporizador: datos.pausarMusicaAlTerminarTemporizador === true,
      mostrarAppAlVencerTemporizador: datos.mostrarAppAlVencerTemporizador === true,
      reducirMovimiento: datos.reducirMovimiento === true,
      arrastrarHabilitado: datos.arrastrarHabilitado === true,
      metaSemanalMinutos: Math.max(0, Math.min(10080, Math.round(Number(datos.metaSemanalMinutos) || 0))),
      preferenciasMetricas: { orden: lista(preferenciasMetricas.orden), visibles: lista(preferenciasMetricas.visibles) },
      sincronizacionGithub: datos.sincronizacionGithub !== false
    },
    resumen: Object.fromEntries(CAMPOS_RESUMEN.map(campo => [campo, Math.max(0, Math.round(Number(entrada?.resumen?.[campo]) || 0))])),
    github
  };
}

const CAMPOS_RESUMEN = ['materias', 'apuntes', 'mazos', 'tarjetas', 'proyectos', 'tareas', 'evaluaciones', 'sesiones'];

function normalizarAccionConfiguracion(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) throw new Error(tr('La acción de Configuración no es válida.'));
  if (entrada.tipo === 'preferencia') {
    const campo = entrada.campo;
    if (!CAMPOS_PREFERENCIAS.includes(campo)) throw new Error(tr('Esta preferencia no se puede modificar desde Configuración.'));
    let valor = entrada.valor;
    if (campo === 'escalaTexto') {
      if (!Number.isFinite(Number(valor))) throw new Error(tr('La escala de interfaz debe ser un número.'));
      valor = Math.max(85, Math.min(125, Math.round(Number(valor))));
    } else if (campo === 'paginaInicial') {
      if (!PAGINAS_INICIALES.includes(valor)) throw new Error(tr('La pestaña inicial no es válida.'));
    } else if (campo === 'tamanoHoja') {
      if (!['carta', 'a4'].includes(valor)) throw new Error(tr('El valor de esta preferencia no es válido.'));
    } else if (campo === 'paisFestivos') {
      if (!/^(auto|no|[A-Z]{2})$/.test(valor)) throw new Error(tr('El valor de esta preferencia no es válido.'));
    } else if (campo === 'regionFestivos') {
      if (typeof valor !== 'string' || !/^[A-Za-z0-9-]{0,12}$/.test(valor)) throw new Error(tr('El valor de esta preferencia no es válido.'));
    } else if (campo === 'tonoTemporizador') {
      if (!TONOS_TEMPORIZADOR.includes(valor)) throw new Error(tr('El tono del temporizador no es válido.'));
    } else if (campo === 'volumenTemporizador') {
      if (!Number.isFinite(Number(valor))) throw new Error(tr('El volumen del tono no es válido.'));
      valor = Math.max(0, Math.min(100, Math.round(Number(valor))));
    } else if (campo === 'volumenMusicaInicial') {
      if (!Number.isFinite(Number(valor))) throw new Error(tr('El volumen de música no es válido.'));
      valor = Math.max(0, Math.min(100, Math.round(Number(valor))));
    } else if (campo === 'playlistMusicaInicial') {
      if (!['general', 'concentracion'].includes(valor)) throw new Error(tr('La playlist inicial no es válida.'));
    } else if (['repetirMusica', 'aleatorioMusica', 'pausarMusicaAlTerminarTemporizador', 'mostrarAppAlVencerTemporizador', 'reducirMovimiento'].includes(campo)) {
      if (typeof valor !== 'boolean') throw new Error(tr('La preferencia debe ser booleana.'));
    } else if (campo === 'arrastrarHabilitado') {
      if (typeof valor !== 'boolean') throw new Error(tr('La preferencia de arrastre no es válida.'));
    } else if (campo === 'metaSemanalMinutos') {
      if (!Number.isFinite(Number(valor))) throw new Error(tr('La meta semanal debe ser un número.'));
      valor = Math.max(0, Math.min(10080, Math.round(Number(valor))));
    } else if (campo === 'sincronizacionGithub') {
      if (typeof valor !== 'boolean') throw new Error(tr('El estado de sincronización no es válido.'));
    } else if (campo === 'preferenciasMetricas') {
      if (!valor || typeof valor !== 'object' || Array.isArray(valor)) throw new Error(tr('Las métricas no son válidas.'));
      const normalizar = lista => Array.isArray(lista) ? [...new Set(lista.filter(item => METRICAS.includes(item)))].slice(0, METRICAS.length) : [];
      valor = { orden: normalizar(valor.orden), visibles: normalizar(valor.visibles) };
      if (!valor.visibles.length) throw new Error(tr('Deja al menos una métrica visible.'));
    } else {
      if (typeof valor !== 'string' || valor.length > 80 || !valor) throw new Error(tr('El valor de esta preferencia no es válido.'));
    }
    return { tipo: 'preferencia', campo, valor };
  }
  if (entrada.tipo === 'token') {
    if (typeof entrada.valor !== 'string' || entrada.valor.length > 500) throw new Error(tr('El token supera el límite permitido.'));
    return { tipo: 'token', valor: entrada.valor };
  }
  if (entrada.tipo === 'conectar') {
    if (typeof entrada.token !== 'string' || entrada.token.length > 500) throw new Error(tr('El token supera el límite permitido.'));
    return { tipo: 'conectar', token: entrada.token };
  }
  const acciones = ['desconectar', 'subir', 'restaurar', 'reemplazar', 'exportar', 'restablecer'];
  if (entrada.tipo === 'exportar' && entrada.clave !== undefined) {
    if (typeof entrada.clave !== 'string' || entrada.clave.length < 8 || entrada.clave.length > 200) throw new Error(tr('La contraseña debe tener entre 8 y 200 caracteres.'));
    return { tipo: 'exportar', clave: entrada.clave };
  }
  if (acciones.includes(entrada.tipo)) return { tipo: entrada.tipo };
  if (entrada.tipo === 'importar') {
    if (typeof entrada.contenido !== 'string' || !entrada.contenido) throw new Error(tr('El archivo de respaldo está vacío.'));
    if (Buffer.byteLength(entrada.contenido, 'utf8') > MAX_BYTES_RESPALDO) throw new Error(tr('El respaldo supera el límite de 50 MB.'));
    return { tipo: 'importar', contenido: entrada.contenido };
  }
  throw new Error(tr('Esta acción de Configuración no está permitida.'));
}

module.exports = { normalizarContextoConfiguracion, normalizarAccionConfiguracion };
