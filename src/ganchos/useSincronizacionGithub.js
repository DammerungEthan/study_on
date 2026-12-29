import { tr, locale } from '../i18n';
import { useEffect, useRef, useState } from 'react';
import { CLAVE_ALMACENAMIENTO } from '../datos/constantes';
import { exportarRespaldo, incluirContenidosNotas } from '../datos/almacenamiento';
export function useSincronizacionGithub({
  datos,
  contenidosNotas,
  contenidosPendientesRef,
  cargando,
  cargaSegura
}) {
  const [estado, setEstado] = useState(null);
  const [token, setToken] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [sincronizando, setSincronizando] = useState(false);
  const [conflicto, setConflicto] = useState(false);
  const datosActualesRef = useRef(datos);
  const temporizadorRef = useRef(null);
  const enCursoRef = useRef(false);
  const conflictoRef = useRef(false);
  const sincronizarRef = useRef(null);
  datosActualesRef.current = datos;
  const limpiarConflicto = () => {
    conflictoRef.current = false;
    setConflicto(false);
  };
  const sincronizarAhora = async (forzar = false) => {
    const api = typeof window === 'undefined' ? null : window.electronAPI;
    if (!api?.githubSync) {
      setMensaje(tr('La sincronización con GitHub está disponible en la aplicación de escritorio Linux.'));
      return false;
    }
    if (enCursoRef.current) {
      if (!forzar) {
        clearTimeout(temporizadorRef.current);
        temporizadorRef.current = setTimeout(() => sincronizarRef.current?.(), 1500);
      }
      return false;
    }
    enCursoRef.current = true;
    setSincronizando(true);
    setMensaje(tr('Subiendo el respaldo privado…'));
    try {
      const datosCompletos = await incluirContenidosNotas(datosActualesRef.current, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current, true);
      const contenido = exportarRespaldo(datosCompletos);
      const resultado = await api.githubSync(contenido, forzar);
      if (resultado?.conflicto) {
        conflictoRef.current = true;
        setConflicto(true);
        setMensaje(tr('La copia de GitHub cambió desde la última sincronización. Descárgala o confirma que quieres reemplazarla.'));
        return false;
      } else if (resultado?.ok) {
        limpiarConflicto();
        setMensaje(resultado.sinCambios ? tr('GitHub ya tiene la versión más reciente.') : tr('Respaldo sincronizado · {0}', new Date(resultado.ultimaSincronizacion).toLocaleString(locale)));
        try {
          setEstado({ ...(await api.githubStatus()), disponible: true });
        } catch (error) {
          console.error('No se pudo actualizar el estado después de sincronizar.', error?.name || 'Error');
          setMensaje(tr('El respaldo se sincronizó, pero no se pudo actualizar el estado de GitHub. Vuelve a consultar el estado.'));
        }
        return true;
      } else {
        throw new Error(tr('GitHub no confirmó la sincronización.'));
      }
    } catch (error) {
      console.error('No se pudo sincronizar el respaldo de GitHub.', error?.name || 'Error');
      setMensaje(tr('No se pudo sincronizar el respaldo. Revisa la conexión, los permisos y el estado del repositorio.'));
      return false;
    } finally {
      enCursoRef.current = false;
      setSincronizando(false);
    }
  };
  sincronizarRef.current = sincronizarAhora;
  const refrescarEstado = async () => {
    const api = typeof window === 'undefined' ? null : window.electronAPI;
    if (!api?.githubStatus) {
      setEstado({
        conectado: false,
        disponible: false
      });
      return;
    }
    try {
      setEstado({
        ...(await api.githubStatus()),
        disponible: true
      });
    } catch (error) {
      console.error('No se pudo consultar el estado de GitHub.', error?.name || 'Error');
      setMensaje(tr('No se pudo consultar GitHub. Revisa la conexión e inténtalo de nuevo.'));
      return false;
    }
  };
  const conectar = async tokenSuministrado => {
    const api = typeof window === 'undefined' ? null : window.electronAPI;
    if (!api?.githubConnect) {
      setMensaje(tr('La sincronización requiere la aplicación de escritorio Linux.'));
      return false;
    }
    const tokenAConectar = typeof tokenSuministrado === 'string' ? tokenSuministrado : token;
    if (!tokenAConectar.trim()) {
      setMensaje(tr('Pega el token personal de GitHub en el campo.'));
      return false;
    }
    setSincronizando(true);
    try {
      await api.githubConnect(tokenAConectar.trim());
      setToken('');
      limpiarConflicto();
      await refrescarEstado();
      setMensaje(tr('Cuenta conectada. Comprobando si ya existe un respaldo remoto…'));
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = setTimeout(() => sincronizarRef.current?.(), 800);
      return true;
    } catch (error) {
      console.error('No se pudo conectar la cuenta de GitHub.', error?.name || 'Error');
      setMensaje(tr('No se pudo conectar con GitHub. Revisa el token y los permisos del repositorio.'));
      return false;
    } finally {
      setSincronizando(false);
    }
  };
  const desconectar = async () => {
    try {
      if (typeof window === 'undefined') return;
      await window.electronAPI?.githubDisconnect?.();
      limpiarConflicto();
      setMensaje(tr('GitHub desconectado. El archivo remoto permanece en el repositorio.'));
      await refrescarEstado();
      return true;
    } catch (error) {
      console.error('No se pudo desconectar GitHub.', error?.name || 'Error');
      setMensaje(tr('No se pudo desconectar GitHub. El respaldo remoto no se modificó; vuelve a intentarlo.'));
      return false;
    }
  };
  useEffect(() => {
    refrescarEstado();
    return () => clearTimeout(temporizadorRef.current);
  }, []);
  useEffect(() => {
    if (cargando || !cargaSegura || !datos.sincronizacionGithub || !estado?.conectado || conflicto) {
      clearTimeout(temporizadorRef.current);
      return undefined;
    }
    clearTimeout(temporizadorRef.current);
    temporizadorRef.current = setTimeout(() => sincronizarRef.current?.(), 5000);
    return () => clearTimeout(temporizadorRef.current);
  }, [datos, contenidosNotas, cargando, cargaSegura, estado?.conectado, conflicto]);
  return {
    estado,
    token,
    setToken,
    mensaje,
    setMensaje,
    sincronizando,
    conflicto,
    limpiarConflicto,
    sincronizarAhora,
    refrescarEstado,
    conectar,
    desconectar
  };
}
