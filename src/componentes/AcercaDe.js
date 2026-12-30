// Ficha de la aplicación: versión, origen y licencia.
import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Download, ExternalLink, RefreshCw } from 'lucide-react-native';
import { tr, locale } from '../i18n';
import { version } from '../../package.json';
import { Boton, Fila, Seccion } from './ControlesAjustes';

export const REPOSITORIO = 'https://github.com/DammerungEthan/study_on';
const FECHA_CREACION = '2026-11-17';
// Se cambia junto con la versión.
const FECHA_ACTUALIZACION = '2026-12-30';
const fechaLarga = dia => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${dia}T00:00:00Z`));

export function AcercaDe({ T }) {
  const [error, setError] = useState('');
  const abrir = async url => {
    setError('');
    try {
      if (window.electronAPI?.openExternal) { if (!await window.electronAPI.openExternal(url)) setError(tr('No se pudo abrir el enlace.')); }
      else window.open(url, '_blank', 'noopener,noreferrer');
    } catch { setError(tr('No se pudo abrir el enlace.')); }
  };
  const [consulta, setConsulta] = useState({ estado: 'buscando' });
  // Se comprueba cada vez que se entra en este apartado.
  const comprobar = useCallback(async () => {
    if (!window.electronAPI?.buscarActualizacion) { setConsulta({ estado: 'sin-datos' }); return; }
    setConsulta({ estado: 'buscando' });
    try {
      const resultado = await window.electronAPI.buscarActualizacion();
      setConsulta(resultado?.ok ? { ...resultado, estado: resultado.hayNueva ? 'nueva' : 'al-dia' } : { estado: 'sin-datos' });
    } catch { setConsulta({ estado: 'sin-datos' }); }
  }, []);
  useEffect(() => { void comprobar(); }, [comprobar]);
  const titulos = {
    buscando: tr('Buscando actualizaciones…'),
    'al-dia': tr('Tiene la última versión'),
    nueva: tr('Hay una nueva versión: {0}', consulta.ultima),
    'sin-datos': tr('No se pudo comprobar si hay actualizaciones')
  };
  const detalles = {
    'al-dia': tr('Última publicada: {0}.', consulta.ultima),
    nueva: consulta.fecha ? tr('Publicada el {0}. «Actualizar» abre su descarga en GitHub.', fechaLarga(consulta.fecha)) : tr('«Actualizar» abre su descarga en GitHub.'),
    'sin-datos': tr('Revise la conexión a internet e inténtelo de nuevo.')
  };
  const dato = (titulo, valor) => <Fila T={T} titulo={titulo}><Text selectable style={{ color: T.muted, fontSize: 13 }}>{valor}</Text></Fila>;

  return <>
    <Seccion T={T} titulo={tr('Actualizaciones')} detalle={tr('Al abrir este apartado se consulta a GitHub cuál es la última versión. No se envían datos suyos.')}>
      <View accessibilityLiveRegion="polite">
        <Fila T={T} titulo={titulos[consulta.estado]} detalle={detalles[consulta.estado]}>
          {consulta.estado === 'nueva' ? <Boton T={T} tono="principal" texto={tr('Actualizar')} Icono={Download} alPulsar={() => abrir(consulta.url)} />
            : <Boton T={T} texto={tr('Buscar de nuevo')} Icono={RefreshCw} desactivado={consulta.estado === 'buscando'} alPulsar={comprobar} />}
        </Fila>
      </View>
    </Seccion>
    <Seccion T={T} titulo="Study On" detalle={tr('Organizador de estudio para escritorio: calendario, materias, proyectos, apuntes, tarjetas de repaso y temporizador. Sus datos se guardan en este equipo y no requiere cuenta.')}>
      {dato(tr('Versión'), version)}
      {dato(tr('Última actualización'), fechaLarga(FECHA_ACTUALIZACION))}
      {dato(tr('Fecha de creación'), fechaLarga(FECHA_CREACION))}
      {dato(tr('Desarrollo'), 'DammerungEthan')}
      {dato(tr('Plataforma'), 'Linux')}
    </Seccion>
    <Seccion T={T} titulo={tr('Código y licencia')} detalle={tr('Todos los derechos reservados. Puede descargar y usar las versiones oficiales y leer el código; modificarlo, redistribuirlo o venderlo requiere permiso por escrito. Se entrega sin garantía.')}>
      <Fila T={T} titulo={tr('Repositorio en GitHub')} detalle={REPOSITORIO}><Boton T={T} texto={tr('Abrir en GitHub')} Icono={ExternalLink} alPulsar={() => abrir(REPOSITORIO)} /></Fila>
      <Fila T={T} titulo={tr('Texto de la licencia')}><Boton T={T} texto={tr('Ver licencia')} Icono={ExternalLink} alPulsar={() => abrir(`${REPOSITORIO}/blob/main/LICENSE`)} /></Fila>
      <Fila T={T} titulo={tr('Datos de festivos')} detalle="date-holidays · ISC · CC BY-SA 4.0"><Boton T={T} texto={tr('Abrir en GitHub')} Icono={ExternalLink} alPulsar={() => abrir('https://github.com/commenthol/date-holidays')} /></Fila>
      <Fila T={T} titulo={tr('Informar de un problema')}><Boton T={T} texto={tr('Abrir incidencias')} Icono={ExternalLink} alPulsar={() => abrir(`${REPOSITORIO}/issues`)} /></Fila>
    </Seccion>
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginTop: 10 }}>{error}</Text> : null}
  </>;
}
