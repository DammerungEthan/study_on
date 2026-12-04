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
      setMensaje('La sincronización con GitHub está disponible en la aplicación de escritorio Linux.');
      return;
    }
    if (enCursoRef.current) {
      if (!forzar) {
        clearTimeout(temporizadorRef.current);
        temporizadorRef.current = setTimeout(() => sincronizarRef.current?.(), 1500);
      }
      return;
    }
    enCursoRef.current = true;
    setSincronizando(true);
    setMensaje('Subiendo el respaldo privado…');
    try {
      const datosCompletos = await incluirContenidosNotas(datosActualesRef.current, CLAVE_ALMACENAMIENTO, contenidosPendientesRef.current, true);
      const contenido = exportarRespaldo(datosCompletos);
      const resultado = await api.githubSync(contenido, forzar);
      if (resultado?.conflicto) {
        conflictoRef.current = true;
        setConflicto(true);
        setMensaje('La copia de GitHub cambió desde la última sincronización. Descárgala o confirma que quieres reemplazarla.');
      } else if (resultado?.ok) {
        limpiarConflicto();
        setMensaje(resultado.sinCambios ? 'GitHub ya tiene la versión más reciente.' : `Respaldo sincronizado · ${new Date(resultado.ultimaSincronizacion).toLocaleString('es')}`);
        setEstado({
          ...(await api.githubStatus()),
          disponible: true
        });
      } else {
        throw new Error('GitHub no confirmó la sincronización.');
      }
    } catch (error) {
      setMensaje(`No se pudo sincronizar: ${error.message || error}`);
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
      setMensaje(`No se pudo consultar GitHub: ${error.message || error}`);
    }
  };
  const conectar = async tokenSuministrado => {
    const api = typeof window === 'undefined' ? null : window.electronAPI;
    if (!api?.githubConnect) {
      setMensaje('La sincronización requiere la aplicación de escritorio Linux.');
      return;
    }
    const tokenAConectar = typeof tokenSuministrado === 'string' ? tokenSuministrado : token;
    if (!tokenAConectar.trim()) {
      setMensaje('Pega el token personal de GitHub en el campo.');
      return;
    }
    setSincronizando(true);
    try {
      await api.githubConnect(tokenAConectar.trim());
      setToken('');
      limpiarConflicto();
      await refrescarEstado();
      setMensaje('Cuenta conectada. Comprobando si ya existe un respaldo remoto…');
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = setTimeout(() => sincronizarRef.current?.(), 800);
    } catch (error) {
      setMensaje(`No se pudo conectar: ${error.message || error}`);
    } finally {
      setSincronizando(false);
    }
  };
  const desconectar = async () => {
    try {
      if (typeof window === 'undefined') return;
      await window.electronAPI?.githubDisconnect?.();
      limpiarConflicto();
      setMensaje('GitHub desconectado. El archivo remoto permanece en el repositorio.');
      await refrescarEstado();
    } catch (error) {
      setMensaje(`No se pudo desconectar: ${error.message || error}`);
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
