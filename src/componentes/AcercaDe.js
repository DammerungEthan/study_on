// Ficha de la aplicación: versión, origen y licencia.
import React, { useState } from 'react';
import { Text } from 'react-native';
import { ExternalLink } from 'lucide-react-native';
import { tr, locale } from '../i18n';
import { version } from '../../package.json';
import { Boton, Fila, Seccion } from './ControlesAjustes';

export const REPOSITORIO = 'https://github.com/DammerungEthan/study_on';
const FECHA_CREACION = '2026-11-17';

export function AcercaDe({ T }) {
  const [error, setError] = useState('');
  const abrir = async url => {
    setError('');
    try {
      if (window.electronAPI?.openExternal) { if (!await window.electronAPI.openExternal(url)) setError(tr('No se pudo abrir el enlace.')); }
      else window.open(url, '_blank', 'noopener,noreferrer');
    } catch { setError(tr('No se pudo abrir el enlace.')); }
  };
  const creada = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${FECHA_CREACION}T00:00:00Z`));
  const dato = (titulo, valor) => <Fila T={T} titulo={titulo}><Text selectable style={{ color: T.muted, fontSize: 13 }}>{valor}</Text></Fila>;

  return <>
    <Seccion T={T} titulo="Study On" detalle={tr('Organizador de estudio para escritorio: calendario, materias, proyectos, apuntes, tarjetas de repaso y temporizador. Sus datos se guardan en este equipo y no requiere cuenta.')}>
      {dato(tr('Versión'), version)}
      {dato(tr('Fecha de creación'), creada)}
      {dato(tr('Desarrollo'), 'DammerungEthan')}
      {dato(tr('Plataforma'), 'Linux')}
    </Seccion>
    <Seccion T={T} titulo={tr('Código y licencia')} detalle={tr('Software libre bajo la licencia GNU GPL, versión 3 o posterior. Puede usarlo, estudiarlo, modificarlo y compartirlo; las versiones que distribuya deben conservar la misma licencia y ofrecer su código fuente. Se entrega sin garantía.')}>
      <Fila T={T} titulo={tr('Repositorio en GitHub')} detalle={REPOSITORIO}><Boton T={T} texto={tr('Abrir en GitHub')} Icono={ExternalLink} alPulsar={() => abrir(REPOSITORIO)} /></Fila>
      <Fila T={T} titulo={tr('Texto de la licencia')}><Boton T={T} texto={tr('Ver licencia')} Icono={ExternalLink} alPulsar={() => abrir(`${REPOSITORIO}/blob/main/LICENSE`)} /></Fila>
      <Fila T={T} titulo={tr('Informar de un problema')}><Boton T={T} texto={tr('Abrir incidencias')} Icono={ExternalLink} alPulsar={() => abrir(`${REPOSITORIO}/issues`)} /></Fila>
    </Seccion>
    {error ? <Text accessibilityRole="alert" style={{ color: T.dangerText, fontSize: 12, marginTop: 10 }}>{error}</Text> : null}
  </>;
}
